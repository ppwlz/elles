/**
 * Rate Limiting Module
 * Ограничение 3 фото/день на пользователя
 */

const db = require('./db');

const RATE_LIMIT_WINDOW = parseInt(process.env.RATE_LIMIT_WINDOW_MS) || (24 * 60 * 60 * 1000); // 24 часа
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 3; // 3 фото в день

/**
 * Проверка лимита для пользователя
 */
async function checkRateLimit(userId) {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  // Получаем сегодняшний счётчик
  const record = await db.get(
    'SELECT count FROM rate_limits WHERE user_id = ? AND date = ?',
    [userId, today]
  );

  const currentCount = record ? record.count : 0;

  if (currentCount >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      used: currentCount,
      limit: RATE_LIMIT_MAX,
      remaining: 0,
      resetAt: new Date(new Date().getTime() + 24 * 60 * 60 * 1000).toISOString()
    };
  }

  return {
    allowed: true,
    used: currentCount,
    limit: RATE_LIMIT_MAX,
    remaining: RATE_LIMIT_MAX - currentCount - 1
  };
}

/**
 * Инкрементирование счётчика после анализа
 */
async function incrementRateLimit(userId) {
  const today = new Date().toISOString().split('T')[0];

  // Проверяем есть ли уже запись на сегодня
  const existing = await db.get(
    'SELECT * FROM rate_limits WHERE user_id = ? AND date = ?',
    [userId, today]
  );

  if (existing) {
    // Обновляем счётчик
    await db.run(
      'UPDATE rate_limits SET count = count + 1 WHERE user_id = ? AND date = ?',
      [userId, today]
    );
  } else {
    // Создаём новую запись
    await db.run(
      'INSERT INTO rate_limits (user_id, date, count) VALUES (?, ?, 1)',
      [userId, today]
    );
  }
}

/**
 * Middleware для проверки rate limit
 */
async function rateLimitMiddleware(req, res, next) {
  if (!req.userId) {
    req.userId = 'anonymous-' + (req.ip || 'dev');
  }

  const rateLimit = await checkRateLimit(req.userId);

  // Добавляем информацию в response header
  res.set('X-RateLimit-Limit', rateLimit.limit);
  res.set('X-RateLimit-Used', rateLimit.used);
  res.set('X-RateLimit-Remaining', rateLimit.remaining);

  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      message: 'You have reached your daily limit of 3 photo analyses',
      limit: rateLimit.limit,
      used: rateLimit.used,
      remaining: 0,
      resetAt: rateLimit.resetAt
    });
  }

  // Сохраняем информацию лимита в req
  req.rateLimit = rateLimit;
  next();
}

module.exports = {
  checkRateLimit,
  incrementRateLimit,
  rateLimitMiddleware,
  RATE_LIMIT_MAX
};
