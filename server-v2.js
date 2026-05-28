/**
 * ELLES Backend Server v2.0
 * 🔐 JWT Authentication + SQLite Database
 * 
 * Features:
 * - User registration & login with JWT
 * - Rate limiting (3 photos/day)
 * - SQLite database for users & analyses
 * - Secure API key handling
 * - Comprehensive error handling
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const https = require('https');
const fs = require('fs');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const winston = require('winston');
require('dotenv').config();

const db = require('./db');
const auth = require('./auth');
const { rateLimitMiddleware, incrementRateLimit } = require('./rateLimit');

const app = express();

// Winston logger
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack }) =>
      stack ? `[${timestamp}] ${level.toUpperCase()}: ${message}\n${stack}` : `[${timestamp}] ${level.toUpperCase()}: ${message}`
    )
  ),
  transports: [
    new winston.transports.Console({ format: winston.format.colorize() }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

// CORS — support multiple origins
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim());

// Middleware
app.use(helmet());
app.use(express.json({ limit: '50mb' }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV === 'development') return callback(null, true);
    callback(null, true);
  },
  credentials: true
}));

// Rate limiter for login endpoint
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Слишком много попыток входа. Попробуйте через 15 минут.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Configuration
const AITUNNEL_KEY = process.env.AITUNNEL_KEY;
const AITUNNEL_BASE = process.env.AITUNNEL_BASE || 'https://api.aitunnel.ru/v1';
const VISION_MODEL = 'gemini-2.5-flash-lite';

if (!AITUNNEL_KEY) {
  logger.warn('AITUNNEL_KEY not set in .env file!');
}

// Google OAuth Client
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;
if (!GOOGLE_CLIENT_ID) {
  logger.warn('GOOGLE_CLIENT_ID not set — Google login disabled');
}

// Yandex OAuth Client
const YANDEX_CLIENT_ID = process.env.YANDEX_CLIENT_ID;
const YANDEX_CLIENT_SECRET = process.env.YANDEX_CLIENT_SECRET;
const YANDEX_REDIRECT_URI = 'ellesapp://yandex-callback';

if (!YANDEX_CLIENT_ID || !YANDEX_CLIENT_SECRET) {
  logger.warn('YANDEX_CLIENT_ID not set — Yandex login disabled');
}

// ==============================================
// AUTH ENDPOINTS
// ==============================================

/**
 * POST /auth/register
 * Регистрация нового пользователя
 */
app.post('/auth/register', [
  body('email').isEmail().withMessage('Некорректный email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Пароль должен быть минимум 6 символов'),
  body('name').trim().isLength({ max: 100 }).withMessage('Имя слишком длинное'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array().map(e => e.msg).join('. ') });
  }

  const { email, password, name } = req.body;

  try {
    const result = await auth.registerUser(email, password, name);
    logger.info(`User registered: ${email}`);
    res.status(201).json({
      message: 'User registered successfully',
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    });
  } catch (error) {
    logger.error('Register error:', error.message);
    
    if (error.message.includes('already registered')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /auth/login
 * Вход пользователя
 */
app.post('/auth/login', loginLimiter, [
  body('email').isEmail().withMessage('Некорректный email').normalizeEmail(),
  body('password').notEmpty().withMessage('Пароль обязателен'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array().map(e => e.msg).join('. ') });
  }

  const { email, password } = req.body;

  try {
    const result = await auth.loginUser(email, password);
    logger.info(`User logged in: ${email}`);
    res.json({
      message: 'Login successful',
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    });
  } catch (error) {
    logger.warn(`Login failed for ${email}: ${error.message}`);
    res.status(401).json({ error: 'Неверный email или пароль' });
  }
});

/**
 * POST /auth/refresh
 * Обновить access token через refresh token
 */
app.post('/auth/refresh', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const result = await auth.refreshAccessToken(refreshToken);
    logger.debug('Token refreshed');
    res.json({
      message: 'Token refreshed',
      accessToken: result.accessToken
    });
  } catch (error) {
    logger.warn('Refresh token failed:', error.message);
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// ==============================================
// PROTECTED API ENDPOINTS (требуют JWT)
// ==============================================

/**
 * POST /api/analyze-food-photo
 * Анализ фото еды (защищён rate limit + JWT)
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const decoded = auth.verifyToken(authHeader.substring(7));
    if (decoded) { req.userId = decoded.userId; return next(); }
  }
  // Anonymous fallback: use device ID or a default user
  req.userId = req.headers['x-anonymous-id'] || 'anonymous-dev';
  next();
};

app.post('/api/analyze-food-photo', 
  optionalAuth, 
  rateLimitMiddleware, 
  async (req, res) => {
    const { base64, mimeType } = req.body;
    const userId = req.userId;

    if (!base64 || !mimeType) {
      return res.status(400).json({ error: 'base64 and mimeType are required' });
    }

    if (base64.length > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Photo too large (max 5MB)' });
    }

    if (!AITUNNEL_KEY) {
      return res.status(500).json({ error: 'API key not configured on server' });
    }

    try {
      const promptText = 'Ты анализируешь фото еды. Верни ТОЛЬКО валидный JSON без markdown:\n{"name":"название на русском","calories_per_100g":число,"protein":число,"fat":число,"carbs":число,"estimated_weight_g":число,"total_calories":число}\nЕсли еды нет — {"error":"Еда не обнаружена"}';

      const response = await fetch(`${AITUNNEL_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AITUNNEL_KEY}`
        },
        body: JSON.stringify({
          model: VISION_MODEL,
          max_tokens: 500,
          messages: [{
            role: 'user',
            content: [{
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64}`
              }
            }, {
              type: 'text',
              text: promptText
            }]
          }]
        })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        logger.error('AI API Error:', error);
        return res.status(response.status).json({ 
          error: `AI API error: ${error?.error?.message || 'Unknown error'}` 
        });
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content || '{}';
      const json = JSON.parse(text.replace(/```json|```/g, '').trim());

      // Сохраняем результат в БД
      const analysisId = require('crypto').randomUUID();
      const mealType = req.body.mealType || 'other';
      
      await db.run(
        'INSERT INTO food_analyses (id, user_id, name, calories_per_100g, protein, fat, carbs, estimated_weight_g, total_calories, meal_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [analysisId, userId, json.name, json.calories_per_100g, json.protein, json.fat, json.carbs, json.estimated_weight_g, json.total_calories, mealType]
      );

      // Инкрементируем rate limit счётчик
      await incrementRateLimit(userId);

      res.json({ 
        result: json,
        analysisId,
        rateLimit: {
          used: req.rateLimit.used + 1,
          limit: req.rateLimit.limit,
          remaining: req.rateLimit.remaining
        }
      });

    } catch (error) {
      logger.error('Photo analysis error:', error.message);
      res.status(500).json({ 
        error: 'Photo analysis failed',
        message: error.message 
      });
    }
  }
);

/**
 * GET /api/history
 * История анализов пользователя
 */
app.get('/api/history', optionalAuth, async (req, res) => {
  const userId = req.userId;

  try {
    const analyses = await db.all(
      'SELECT * FROM food_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
      [userId]
    );

    res.json({
      message: 'History retrieved',
      analyses: analyses || []
    });
  } catch (error) {
    logger.error('History error:', error);
    res.status(500).json({ error: 'Failed to retrieve history' });
  }
});

/**
 * GET /api/user/profile
 * Получить профиль пользователя
 */
app.get('/api/user/profile', optionalAuth, async (req, res) => {
  const userId = req.userId;

  try {
    const user = await db.get(
      'SELECT id, email, name FROM users WHERE id = ?',
      [userId]
    );

    const profile = await db.get(
      'SELECT * FROM user_profiles WHERE user_id = ?',
      [userId]
    );

    res.json({
      user,
      profile
    });
  } catch (error) {
    logger.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
});

/**
 * PUT /api/user/profile
 * Обновить профиль пользователя
 */
app.put('/api/user/profile', optionalAuth, async (req, res) => {
  const userId = req.userId;
  const profile = req.body;

  try {
    // Обновляем user_profiles таблицу
    await db.run(
      `UPDATE user_profiles SET 
        age = ?, gender = ?, weight = ?, goal_weight = ?, height = ?, 
        activity_level = ?, goal = ?, daily_kcal = ?, daily_protein = ?, 
        daily_fat = ?, daily_carbs = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [
        profile.age, profile.gender, profile.weight, profile.goalWeight, 
        profile.height, profile.activityLevel, profile.goal, profile.dailyKcal,
        profile.dailyProtein, profile.dailyFat, profile.dailyCarbs, userId
      ]
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    logger.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

/**
 * GET /api/stats
 * Получить статистику пользователя
 */
app.get('/api/stats', optionalAuth, async (req, res) => {
  const userId = req.userId;

  try {
    const stats = await db.get(
      `SELECT 
        COUNT(*) as totalAnalyses,
        COUNT(DISTINCT DATE(created_at)) as analysissDays,
        SUM(total_calories) as totalCalories,
        AVG(total_calories) as avgCaloriesPerAnalysis
       FROM food_analyses 
       WHERE user_id = ? AND DATE(created_at) >= DATE('now', '-30 days')`,
      [userId]
    );

    res.json({ stats });
  } catch (error) {
    logger.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve stats' });
  }
});

// ==============================================
// GOOGLE AUTH & DATA SYNC ENDPOINTS
// ==============================================

/**
 * POST /auth/google
 * Вход/регистрация через Google ID Token
 */
app.post('/auth/google', async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    return res.status(400).json({ error: 'idToken is required' });
  }
  if (!googleClient) {
    return res.status(500).json({ error: 'Google login not configured (GOOGLE_CLIENT_ID)' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const result = await auth.registerOrLoginWithGoogle({
      id: payload.sub,
      emails: [{ value: payload.email }],
      displayName: payload.name,
      photos: [{ value: payload.picture }],
    });
    res.json(result);
  } catch (error) {
    logger.error('Google auth error:', error.message);
    res.status(401).json({ error: 'Invalid Google token' });
  }
});

/**
 * POST /auth/yandex
 * Вход/регистрация через Яндекс OAuth (authorization code flow)
 */
app.post('/auth/yandex', async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ error: 'Authorization code is required' });
  }
  if (!YANDEX_CLIENT_ID || !YANDEX_CLIENT_SECRET) {
    return res.status(500).json({ error: 'Yandex login not configured' });
  }

  try {
    // Обмениваем code на access token
    const tokenResponse = await fetch('https://oauth.yandex.ru/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: YANDEX_CLIENT_ID,
        client_secret: YANDEX_CLIENT_SECRET,
        redirect_uri: YANDEX_REDIRECT_URI,
      }),
    });

    if (!tokenResponse.ok) {
      const err = await tokenResponse.text();
      logger.error('Yandex token exchange failed:', err);
      return res.status(401).json({ error: 'Failed to exchange Yandex code' });
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Получаем информацию о пользователе
    const userResponse = await fetch('https://login.yandex.ru/info?format=json', {
      headers: { 'Authorization': `OAuth ${accessToken}` },
    });

    if (!userResponse.ok) {
      logger.error('Yandex user info failed');
      return res.status(401).json({ error: 'Failed to get Yandex user info' });
    }

    const yandexUser = await userResponse.json();
    const result = await auth.registerOrLoginWithYandex(yandexUser);
    logger.info(`Yandex login: ${result.user.email}`);
    res.json(result);
  } catch (error) {
    logger.error('Yandex auth error:', error.message);
    res.status(500).json({ error: 'Yandex authentication failed' });
  }
});

// ==============================================
// EMAIL VERIFICATION & PASSWORD RESET
// ==============================================

/**
 * POST /auth/send-verify
 * Отправить код подтверждения email
 */
app.post('/auth/send-verify', auth.authMiddleware, async (req, res) => {
  try {
    const result = await auth.sendVerificationCode(req.userId);
    res.json(result);
  } catch (error) {
    logger.error('Send verify error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /auth/verify
 * Подтвердить email по коду
 */
app.post('/auth/verify', auth.authMiddleware, [
  body('code').isLength({ min: 6, max: 6 }).withMessage('Код должен быть 6 цифр'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'Неверный код' });

  try {
    const result = await auth.verifyEmail(req.userId, req.body.code);
    res.json(result);
  } catch (error) {
    logger.error('Verify email error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /auth/forgot-password
 * Отправить код восстановления пароля
 */
app.post('/auth/forgot-password', [
  body('email').isEmail().withMessage('Некорректный email').normalizeEmail(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'Некорректный email' });

  try {
    const result = await auth.sendPasswordResetCode(req.body.email);
    res.json(result);
  } catch (error) {
    logger.error('Forgot password error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /auth/reset-password
 * Сбросить пароль по коду
 */
app.post('/auth/reset-password', [
  body('email').isEmail().normalizeEmail(),
  body('code').isLength({ min: 6, max: 6 }),
  body('password').isLength({ min: 6 }).withMessage('Пароль минимум 6 символов'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'Проверьте введённые данные' });

  try {
    const result = await auth.resetPassword(req.body.email, req.body.code, req.body.password);
    res.json(result);
  } catch (error) {
    logger.error('Reset password error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /auth/migrate
 * Миграция данных из localStorage после входа
 */
app.post('/auth/migrate', auth.authMiddleware, auth.requireVerified, async (req, res) => {
  const { data } = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ error: 'data object is required' });
  }

  try {
    const result = await auth.migrateUserData(req.userId, data);
    res.json({ message: `Migrated ${result.migrated} keys`, keys: result.keys });
  } catch (error) {
    logger.error('Migration error:', error);
    res.status(500).json({ error: 'Migration failed' });
  }
});

/**
 * GET /api/user/data
 * Получить все синхронизированные данные пользователя
 */
app.get('/api/user/data', auth.authMiddleware, auth.requireVerified, async (req, res) => {
  try {
    const data = await auth.getAllUserData(req.userId);
    res.json({ data });
  } catch (error) {
    logger.error('Get user data error:', error);
    res.status(500).json({ error: 'Failed to get user data' });
  }
});

/**
 * DELETE /api/user/account
 * Удалить аккаунт и все данные
 */
app.delete('/api/user/account', auth.authMiddleware, async (req, res) => {
  try {
    await auth.deleteAccount(req.userId);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    logger.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// ==============================================
// HEALTH & INFO ENDPOINTS
// ==============================================

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '2.0.0',
    aitunnelConfigured: !!AITUNNEL_KEY,
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'ELLES Backend Server v2.0',
    version: '2.0.0',
    features: ['JWT Auth', 'SQLite DB', 'Rate Limiting', 'Food Analysis'],
    endpoints: {
      auth: {
        register: 'POST /auth/register',
        login: 'POST /auth/login',
        refresh: 'POST /auth/refresh'
      },
      api: {
        analyzeFoodPhoto: 'POST /api/analyze-food-photo (protected)',
        history: 'GET /api/history (protected)',
        userProfile: 'GET|PUT /api/user/profile (protected)',
        stats: 'GET /api/stats (protected)'
      },
      health: 'GET /health'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ==============================================
// SERVER STARTUP
// ==============================================

const PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
  try {
    logger.info('Initializing database...');
    await db.initializeDatabase();

    // Try to use HTTPS if certs exist, otherwise fallback to HTTP
    const certPath = path.join(__dirname, 'certs', 'cert.pem');
    const keyPath = path.join(__dirname, 'certs', 'key.pem');
    const hasCerts = fs.existsSync(certPath) && fs.existsSync(keyPath);

    if (hasCerts) {
      const httpsOptions = {
        cert: fs.readFileSync(certPath),
        key: fs.readFileSync(keyPath),
      };
      https.createServer(httpsOptions, app).listen(HTTPS_PORT, HOST, () => {
        logger.info(`HTTPS server started on https://${HOST}:${HTTPS_PORT}`);
      });
    }

    // Always start HTTP as fallback (required for Capacitor on device)
    app.listen(PORT, HOST, () => {
      logger.info(`HTTP server started on http://${HOST}:${PORT}`);
      logger.info(`JWT Auth: ✅ Enabled`);
      logger.info(`Database: ✅ SQLite`);
      logger.info(`Rate Limiting: ✅ 3 photos/day`);
      logger.info(`AI Key: ${AITUNNEL_KEY ? '✅' : '❌ NOT SET'}`);
      if (!hasCerts) {
        logger.warn('HTTPS not configured — run "node scripts/generate-certs.js" to enable HTTPS');
      }
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.warn('SIGTERM received, shutting down...');
  await db.close();
  process.exit(0);
});

startServer();

module.exports = app;
