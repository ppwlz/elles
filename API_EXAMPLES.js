/**
 * API Examples - ELLES Backend
 * Примеры использования backend API из ELLES приложения
 */

// ==============================================
// 1. АНАЛИЗ ФОТО ЕДЫ
// ==============================================

/**
 * POST /api/analyze-food-photo
 * Анализирует фото еды через AI (Gemini)
 */

// Пример запроса из браузера (JavaScript)
async function analyzeFood(imageFile) {
  // Конвертируем файл в base64
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(imageFile);
  });

  // Отправляем на backend
  const response = await fetch("http://localhost:3000/api/analyze-food-photo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      base64: base64,
      mimeType: imageFile.type || "image/jpeg"
    })
  });

  const data = await response.json();

  if (data.error) {
    console.error("Ошибка:", data.error);
    return null;
  }

  // Результат анализа
  console.log("Анализ фото:");
  console.log("  Название:", data.result.name);
  console.log("  Калории (всего):", data.result.total_calories);
  console.log("  Белки:", data.result.protein, "г");
  console.log("  Жиры:", data.result.fat, "г");
  console.log("  Углеводы:", data.result.carbs, "г");

  return data.result;
}

// Использование:
// const fileInput = document.getElementById("photoInput");
// const result = await analyzeFood(fileInput.files[0]);

// ==============================================
// 2. ПРИМЕРЫ cURL (для тестирования)
// ==============================================

/*
# Протестировать backend с реальным фото:

# Сначала кодируйте фото в base64:
# Linux/Mac:
base64 -i photo.jpg | tr -d '\n' > photo.base64

# Windows:
certutil -encode photo.jpg photo.base64

# Затем отправьте запрос:
curl -X POST http://localhost:3000/api/analyze-food-photo \
  -H "Content-Type: application/json" \
  -d '{
    "base64": "'$(cat photo.base64)'",
    "mimeType": "image/jpeg"
  }'

# Результат будет примерно таким:
{
  "result": {
    "name": "Паста болоньезе",
    "calories_per_100g": 150,
    "protein": 12,
    "fat": 8,
    "carbs": 15,
    "estimated_weight_g": 350,
    "total_calories": 525
  }
}
*/

// ==============================================
// 3. ПРОВЕРКА ЗДОРОВЬЯ СЕРВЕРА
// ==============================================

/**
 * GET /health
 * Проверка статуса backend сервера
 */

async function checkServerHealth() {
  try {
    const response = await fetch("http://localhost:3000/health");
    const data = await response.json();

    console.log("Server Status:", data.status);
    console.log("API Key Configured:", data.aitunnelConfigured ? "✅ YES" : "❌ NO");
    console.log("Timestamp:", data.timestamp);

    return data;
  } catch (error) {
    console.error("Backend не отвечает:", error);
    return null;
  }
}

// Использование:
// const health = await checkServerHealth();

// ==============================================
// 4. ПОЛНЫЙ ПРИМЕР - ИНТЕГРАЦИЯ С ELLES APP
// ==============================================

class EllesAPI {
  constructor(apiBase = "http://localhost:3000/api") {
    this.apiBase = apiBase;
  }

  /**
   * Анализирует фото еды
   * @param {File} photoFile - Файл фото из input
   * @returns {Promise<Object>} Результат анализа или ошибка
   */
  async analyzeFoodPhoto(photoFile) {
    try {
      if (!photoFile) {
        throw new Error("Файл не выбран");
      }

      if (photoFile.size > 5 * 1024 * 1024) {
        throw new Error("Фото слишком большое (максимум 5MB)");
      }

      // Конвертируем в base64
      const base64 = await this._fileToBase64(photoFile);

      // Отправляем на backend
      const response = await fetch(`${this.apiBase}/analyze-food-photo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base64: base64,
          mimeType: photoFile.type || "image/jpeg"
        })
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Ошибка анализа");
      }

      return data.result;
    } catch (error) {
      console.error("EllesAPI Error:", error);
      throw error;
    }
  }

  /**
   * Вспомогательный метод для конвертации файла в base64
   */
  async _fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Проверка статуса сервера
   */
  async health() {
    try {
      const response = await fetch(`${this.apiBase}/../../health`);
      return await response.json();
    } catch (error) {
      console.error("Health check failed:", error);
      return { status: "down" };
    }
  }
}

// Использование в ELLES:
/*
const api = new EllesAPI("http://localhost:3000/api");

// В функции recognizePhoto:
try {
  const result = await api.analyzeFoodPhoto(file);
  // Используем результат...
} catch (error) {
  setError(error.message);
}
*/

// ==============================================
// 5. ТЕСТИРОВАНИЕ В БРАУЗЕРЕ (консоль F12)
// ==============================================

/*
// Откройте ELLES.html в браузере, нажмите F12 (Developer Tools)
// Перейдите на вкладку Console и запустите:

// Пример 1: Проверка сервера
fetch("http://localhost:3000/health")
  .then(r => r.json())
  .then(d => console.log("Server:", d))
  .catch(e => console.error("ERROR:", e));

// Пример 2: Анализ фото (нужен файл)
const fileInput = document.querySelector("input[type=file]");
const file = fileInput.files[0];
const reader = new FileReader();
reader.onload = () => {
  const base64 = reader.result.split(",")[1];
  fetch("http://localhost:3000/api/analyze-food-photo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ base64, mimeType: file.type })
  })
  .then(r => r.json())
  .then(d => console.log("Result:", d))
  .catch(e => console.error("ERROR:", e));
};
reader.readAsDataURL(file);

// Пример 3: Подробное логирование
console.log("API Base:", "http://localhost:3000/api");
console.log("Health Endpoint:", "http://localhost:3000/health");
console.log("Food Analysis:", "POST /api/analyze-food-photo");
*/

// ==============================================
// 6. ОБРАБОТКА ОШИБОК
// ==============================================

/**
 * Возможные ошибки и их обработка
 */

const ErrorHandling = {
  // Ошибка 400: Неправильные параметры
  "Отсутствуют параметры": {
    cause: "base64 или mimeType не отправлены",
    solution: "Проверьте, что фото загруженно и конвертировано в base64"
  },

  // Ошибка 413: Фото слишком большое
  "Фото слишком большое": {
    cause: "Размер > 5MB",
    solution: "Сожмите фото или используйте меньший размер"
  },

  // Ошибка 500: API ключ не настроен
  "API ключ не настроен": {
    cause: "AITUNNEL_KEY не установлен в .env",
    solution: "Проверьте .env файл и перезагрузите сервер (npm start)"
  },

  // Ошибка 500: Ошибка от AI API
  "Ошибка от AI API": {
    cause: "Проблема с aitunnel.ru или модель недоступна",
    solution: "Проверьте статус https://aitunnel.ru и попробуйте позже"
  },

  // Ошибка сети: Backend не отвечает
  "Backend не отвечает": {
    cause: "Сервер не запущен или неправильный адрес",
    solution: "Запустите: npm start и проверьте API_BASE в ELLES.html"
  }
};

// ==============================================
// 7. МОНИТОРИНГ И ЛОГИРОВАНИЕ
// ==============================================

/**
 * Логирование всех запросов (для отладки)
 */

class APILogger {
  static async fetchWithLogging(url, options = {}) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] 📤 REQUEST:`, { url, ...options });

    try {
      const response = await fetch(url, options);
      const data = await response.json();

      console.log(`[${timestamp}] 📥 RESPONSE:`, { status: response.status, data });
      return { ok: response.ok, status: response.status, data };
    } catch (error) {
      console.error(`[${timestamp}] ❌ ERROR:`, error);
      throw error;
    }
  }
}

// Использование:
/*
const result = await APILogger.fetchWithLogging(
  "http://localhost:3000/health"
);
*/

// ==============================================
// Конец примеров
// ==============================================
