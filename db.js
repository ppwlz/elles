/**
 * Database Module - SQLite
 * Инициализирует и предоставляет доступ к БД
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || './data/elles.db';

// Убедимся что папка data существует
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Database connection error:', err);
  } else {
    console.log('✅ Connected to SQLite database:', dbPath);
  }
});

// Включаем foreign keys
db.run('PRAGMA foreign_keys = ON');

/**
 * Инициализирует БД (создаёт таблицы)
 */
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Таблица пользователей
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT,
          google_id TEXT UNIQUE,
          yandex_id TEXT UNIQUE,
          name TEXT,
          avatar_url TEXT,
          email_verified INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) console.error('Error creating users table:', err);
      });

      // Миграция: добавляем yandex_id если таблица уже существует
      db.run(`ALTER TABLE users ADD COLUMN yandex_id TEXT UNIQUE`, () => {});
      db.run(`ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0`, () => {});

      // Таблица пользовательских настроек (профиль)
      db.run(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          user_id TEXT PRIMARY KEY,
          age INTEGER,
          gender TEXT,
          weight REAL,
          goal_weight REAL,
          height INTEGER,
          activity_level TEXT,
          goal TEXT,
          daily_kcal INTEGER,
          daily_protein REAL,
          daily_fat REAL,
          daily_carbs REAL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) console.error('Error creating user_profiles table:', err);
      });

      // Таблица анализов фото
      db.run(`
        CREATE TABLE IF NOT EXISTS food_analyses (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          photo_hash TEXT,
          name TEXT NOT NULL,
          calories_per_100g REAL,
          protein REAL,
          fat REAL,
          carbs REAL,
          estimated_weight_g INTEGER,
          total_calories REAL,
          meal_type TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) console.error('Error creating food_analyses table:', err);
      });

      // Таблица rate limiting
      db.run(`
        CREATE TABLE IF NOT EXISTS rate_limits (
          user_id TEXT NOT NULL,
          date TEXT NOT NULL,
          count INTEGER DEFAULT 1,
          PRIMARY KEY (user_id, date),
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) console.error('Error creating rate_limits table:', err);
      });

      // Таблица токенов (для refresh tokens и черного списка)
      db.run(`
        CREATE TABLE IF NOT EXISTS tokens (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          type TEXT NOT NULL,
          token_hash TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) {
          console.error('Error creating tokens table:', err);
          reject(err);
        } else {
          console.log('✅ All tables created successfully');
          resolve();
        }
      });

      // Таблица кодов подтверждения (email verify, reset password)
      db.run(`
        CREATE TABLE IF NOT EXISTS email_codes (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          code TEXT NOT NULL,
          type TEXT NOT NULL,
          expires_at TIMESTAMP NOT NULL,
          used INTEGER DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) console.error('Error creating email_codes table:', err);
      });

      // Таблица синхронизированных данных пользователя
      db.run(`
        CREATE TABLE IF NOT EXISTS user_data (
          user_id TEXT NOT NULL,
          data_key TEXT NOT NULL,
          data_value TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, data_key),
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `, (err) => {
        if (err) console.error('Error creating user_data table:', err);
      });
    });
  });
}

/**
 * Вспомогательные методы для работы с БД
 */
const dbHelpers = {
  /**
   * Выполнить запрос (insert, update, delete)
   */
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  },

  /**
   * Получить одну строку
   */
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  /**
   * Получить все строки
   */
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  /**
   * Закрыть БД
   */
  close() {
    return new Promise((resolve, reject) => {
      db.close((err) => {
        if (err) reject(err);
        else {
          console.log('✅ Database connection closed');
          resolve();
        }
      });
    });
  },

  /**
   * Сохранить или обновить user_data
   */
  upsertUserData(userId, dataKey, dataValue) {
    return dbHelpers.run(
      `INSERT INTO user_data (user_id, data_key, data_value, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, data_key)
       DO UPDATE SET data_value = excluded.data_value, updated_at = CURRENT_TIMESTAMP`,
      [userId, dataKey, JSON.stringify(dataValue)]
    );
  },

  /**
   * Получить все user_data пользователя
   */
  getAllUserData(userId) {
    return dbHelpers.all(
      'SELECT data_key, data_value FROM user_data WHERE user_id = ?',
      [userId]
    );
  }
};

module.exports = {
  db,
  initializeDatabase,
  ...dbHelpers
};
