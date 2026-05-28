/**
 * Authentication Module
 * JWT токены, регистрация, вход
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('./db');
const mailer = require('./mailer');

const JWT_SECRET = process.env.JWT_SECRET || 'change_me_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'change_me_refresh';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

/**
 * Создание JWT токена
 */
function createToken(userId, expiresIn = JWT_EXPIRES_IN) {
  return jwt.sign(
    { userId, iat: Math.floor(Date.now() / 1000) },
    JWT_SECRET,
    { expiresIn }
  );
}

/**
 * Создание refresh токена
 */
async function createRefreshToken(userId) {
  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES_IN }
  );

  // Хешируем для хранения в БД (безопасность)
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 дней

  await db.run(
    'INSERT INTO tokens (id, user_id, type, token_hash, expires_at) VALUES (?, ?, ?, ?, ?)',
    [crypto.randomUUID(), userId, 'refresh', tokenHash, expiresAt.toISOString()]
  );

  return refreshToken;
}

/**
 * Проверка JWT токена
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

/**
 * Проверка refresh токена
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET);
  } catch (err) {
    return null;
  }
}

/**
 * Хеширование пароля
 */
async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/**
 * Проверка пароля
 */
async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Регистрация пользователя
 */
async function registerUser(email, password, name = '') {
  // Проверка что пользователь ещё не существует
  const existing = await db.get(
    'SELECT id FROM users WHERE email = ?',
    [email]
  );

  if (existing) {
    throw new Error('Email already registered');
  }

  // Хешируем пароль
  const passwordHash = await hashPassword(password);

  // Создаём пользователя
  const userId = crypto.randomUUID();
  await db.run(
    'INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)',
    [userId, email, passwordHash, name]
  );

  // Создаём пустой профиль
  await db.run(
    'INSERT INTO user_profiles (user_id) VALUES (?)',
    [userId]
  );

  // Создаём токены
  const accessToken = createToken(userId);
  const refreshToken = await createRefreshToken(userId);

  return {
    user: { id: userId, email, name, emailVerified: false },
    accessToken,
    refreshToken
  };
}

/**
 * Вход пользователя
 */
async function loginUser(email, password) {
  // Получаем пользователя
  const user = await db.get(
    'SELECT id, email, password_hash, name, email_verified FROM users WHERE email = ?',
    [email]
  );

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Проверяем пароль
  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

    // Создаём токены
    const accessToken = createToken(user.id);
    const refreshToken = await createRefreshToken(user.id);

    return {
      user: { id: user.id, email: user.email, name: user.name, emailVerified: !!user.email_verified },
      accessToken,
      refreshToken
    };
}

/**
 * Обновление access токена через refresh токен
 */
async function refreshAccessToken(refreshToken) {
  // Проверяем refresh токен
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    throw new Error('Invalid refresh token');
  }

  // Проверяем что токен в БД
  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const tokenRecord = await db.get(
    'SELECT id FROM tokens WHERE token_hash = ? AND type = ?',
    [tokenHash, 'refresh']
  );

  if (!tokenRecord) {
    throw new Error('Refresh token not found');
  }

  // Создаём новый access токен
  const newAccessToken = createToken(decoded.userId);

  return {
    accessToken: newAccessToken
  };
}

/**
 * Middleware для проверки JWT токена
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.substring(7);
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.userId = decoded.userId;
  next();
}

/**
 * Middleware — проверка подтверждения email
 */
function requireVerified(req, res, next) {
  db.get('SELECT email_verified FROM users WHERE id = ?', [req.userId]).then(user => {
    if (!user || !user.email_verified) {
      return res.status(403).json({ error: 'Требуется подтверждение email', emailVerified: false });
    }
    next();
  }).catch(err => {
    return res.status(500).json({ error: 'Server error' });
  });
}

/**
 * Регистрация или вход через Google OAuth
 */
async function registerOrLoginWithGoogle(googleProfile) {
  const googleId = googleProfile.id;
  const email = googleProfile.emails?.[0]?.value;
  const name = googleProfile.displayName || googleProfile.name?.givenName || '';
  const avatarUrl = googleProfile.photos?.[0]?.value || null;

  if (!email) {
    throw new Error('Google account must have an email');
  }

  // Ищем по google_id
  let user = await db.get('SELECT * FROM users WHERE google_id = ?', [googleId]);
  if (user) {
    // Обновляем данные при каждом входе
    await db.run(
      'UPDATE users SET name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, avatarUrl, user.id]
    );
  } else {
    // Ищем по email (возможно уже зарегистрирован через email+пароль)
    user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (user) {
      // Привязываем Google к существующему аккаунту
      await db.run(
        'UPDATE users SET google_id = ?, name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [googleId, name, avatarUrl, user.id]
      );
    } else {
      // Создаём нового пользователя
      const userId = crypto.randomUUID();
      await db.run(
        'INSERT INTO users (id, email, google_id, name, avatar_url, email_verified) VALUES (?, ?, ?, ?, ?, 1)',
        [userId, email, googleId, name, avatarUrl]
      );
      await db.run(
        'INSERT INTO user_profiles (user_id) VALUES (?)',
        [userId]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    }
  }

  const accessToken = createToken(user.id);
  const refreshToken = await createRefreshToken(user.id);

  return {
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatar_url },
    accessToken,
    refreshToken
  };
}

/**
 * Миграция данных из localStorage в БД
 */
async function migrateUserData(userId, data) {
  const allowedKeys = [
    'elles_profile', 'elles_foodlog', 'elles_water', 'elles_weightlog',
    'elles_streak', 'elles_premium', 'elles_favorites', 'elles_fast_count',
    'elles_water_days', 'elles_badges', 'elles_reminders', 'elles_theme'
  ];

  const results = [];
  for (const [key, value] of Object.entries(data)) {
    if (allowedKeys.includes(key)) {
      await db.upsertUserData(userId, key, value);
      results.push(key);
    }
  }
  return { migrated: results.length, keys: results };
}

/**
 * Получить все данные пользователя с сервера
 */
async function getAllUserData(userId) {
  const rows = await db.getAllUserData(userId);
  const data = {};
  for (const row of rows) {
    try { data[row.data_key] = JSON.parse(row.data_value); }
    catch { data[row.data_key] = row.data_value; }
  }
  return data;
}

/**
 * Удалить аккаунт пользователя и все данные
 */
async function deleteAccount(userId) {
  await db.run('DELETE FROM user_data WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM tokens WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM rate_limits WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM food_analyses WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM user_profiles WHERE user_id = ?', [userId]);
  await db.run('DELETE FROM users WHERE id = ?', [userId]);
}

/**
 * Регистрация или вход через Yandex OAuth
 */
async function registerOrLoginWithYandex(yandexProfile) {
  const yandexId = String(yandexProfile.id);
  const email = yandexProfile.default_email || yandexProfile.emails?.[0] || null;
  const name = yandexProfile.display_name || yandexProfile.real_name || yandexProfile.login || '';
  const avatarUrl = yandexProfile.avatar_id ? `https://avatars.yandex.net/get-yapic/${yandexProfile.avatar_id}/islands-200` : null;

  if (!email) {
    throw new Error('Yandex account must have an email');
  }

  // Ищем по yandex_id
  let user = await db.get('SELECT * FROM users WHERE yandex_id = ?', [yandexId]);
  if (user) {
    await db.run(
      'UPDATE users SET name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, avatarUrl, user.id]
    );
  } else {
    // Ищем по email (возможно уже зарегистрирован)
    user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (user) {
      await db.run(
        'UPDATE users SET yandex_id = ?, name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [yandexId, name, avatarUrl, user.id]
      );
    } else {
      // Создаём нового пользователя
      const userId = crypto.randomUUID();
      await db.run(
        'INSERT INTO users (id, email, yandex_id, name, avatar_url, email_verified) VALUES (?, ?, ?, ?, ?, 1)',
        [userId, email, yandexId, name, avatarUrl]
      );
      await db.run(
        'INSERT INTO user_profiles (user_id) VALUES (?)',
        [userId]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    }
  }

  const accessToken = createToken(user.id);
  const refreshToken = await createRefreshToken(user.id);

  return {
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatar_url },
    accessToken,
    refreshToken
  };
}

/**
 * Сгенерировать 6-значный код
 */
function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Отправить код подтверждения email
 */
async function sendVerificationCode(userId) {
  const user = await db.get('SELECT id, email, name, email_verified FROM users WHERE id = ?', [userId]);
  if (!user) throw new Error('User not found');
  if (user.email_verified) return { alreadyVerified: true };

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await db.run(
    'INSERT INTO email_codes (id, user_id, code, type, expires_at) VALUES (?, ?, ?, ?, ?)',
    [crypto.randomUUID(), userId, code, 'verify', expiresAt]
  );

  try { await mailer.sendVerificationCode(user.email, code); } catch (e) { /* SMTP may fail in dev */ }
  return { sent: true, devCode: process.env.NODE_ENV === 'development' ? code : undefined };
}

/**
 * Подтвердить email по коду
 */
async function verifyEmail(userId, code) {
  const record = await db.get(
    'SELECT * FROM email_codes WHERE user_id = ? AND code = ? AND type = ? AND used = 0 AND expires_at > datetime("now") ORDER BY created_at DESC LIMIT 1',
    [userId, code, 'verify']
  );

  if (!record) throw new Error('Неверный или просроченный код');

  await db.run('UPDATE email_codes SET used = 1 WHERE id = ?', [record.id]);
  await db.run('UPDATE users SET email_verified = 1 WHERE id = ?', [userId]);

  const user = await db.get('SELECT id, email, name FROM users WHERE id = ?', [userId]);
  try { await mailer.sendWelcome(user.email, user.name || ''); } catch (e) { /* non-critical */ }

  return { verified: true };
}

/**
 * Отправить код восстановления пароля
 */
async function sendPasswordResetCode(email) {
  const user = await db.get('SELECT id, email FROM users WHERE email = ?', [email]);
  if (!user) throw new Error('Пользователь с таким email не найден');

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await db.run(
    'INSERT INTO email_codes (id, user_id, code, type, expires_at) VALUES (?, ?, ?, ?, ?)',
    [crypto.randomUUID(), user.id, code, 'reset', expiresAt]
  );

  try { await mailer.sendResetCode(user.email, code); } catch (e) { /* SMTP may fail in dev */ }
  return { sent: true, devCode: process.env.NODE_ENV === 'development' ? code : undefined };
}

/**
 * Сбросить пароль по коду
 */
async function resetPassword(email, code, newPassword) {
  const user = await db.get('SELECT id, email FROM users WHERE email = ?', [email]);
  if (!user) throw new Error('Пользователь с таким email не найден');

  const record = await db.get(
    'SELECT * FROM email_codes WHERE user_id = ? AND code = ? AND type = ? AND used = 0 AND expires_at > datetime("now") ORDER BY created_at DESC LIMIT 1',
    [user.id, code, 'reset']
  );

  if (!record) throw new Error('Неверный или просроченный код');

  const passwordHash = await hashPassword(newPassword);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id]);
  await db.run('UPDATE email_codes SET used = 1 WHERE id = ?', [record.id]);

  return { reset: true };
}

module.exports = {
  createToken,
  createRefreshToken,
  verifyToken,
  verifyRefreshToken,
  hashPassword,
  comparePassword,
  registerUser,
  loginUser,
  refreshAccessToken,
  authMiddleware,
  requireVerified,
  registerOrLoginWithGoogle,
  registerOrLoginWithYandex,
  migrateUserData,
  getAllUserData,
  deleteAccount,
  sendVerificationCode,
  verifyEmail,
  sendPasswordResetCode,
  resetPassword,
};
