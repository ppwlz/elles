# Backend Setup для ELLES App

## ⚠️ Важно: Безопасность API

ELLES app больше **не содержит захардкодированный API ключ**. Вместо этого используется защищённый backend сервер для обработки AI запросов.

---

## Требования

- Node.js + Express (или ваш фреймворк)
- API ключ от `https://aitunnel.ru` (AITUNNEL_KEY)
- Переменные окружения (.env)

---

## Установка

### 1. Создайте .env файл

```env
# .env
AITUNNEL_KEY=your_actual_api_key_here
AITUNNEL_BASE=https://api.aitunnel.ru/v1
NODE_ENV=production
PORT=3000
```

### 2. Пример Express сервера (Node.js)

```javascript
// server.js
const express = require('express');
const cors = require('cors');
const app = express();

require('dotenv').config();

app.use(express.json({ limit: '50mb' }));
app.use(cors());

const AITUNNEL_KEY = process.env.AITUNNEL_KEY;
const AITUNNEL_BASE = process.env.AITUNNEL_BASE;
const VISION_MODEL = 'gemini-2.5-flash-lite';

// Endpoint для анализа фото еды
app.post('/api/analyze-food-photo', async (req, res) => {
  const { base64, mimeType } = req.body;

  if (!base64 || !mimeType) {
    return res.status(400).json({ error: 'Отсутствуют параметры' });
  }

  if (!AITUNNEL_KEY) {
    return res.status(500).json({ error: 'API ключ не настроен на сервере' });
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
      const error = await response.json();
      return res.status(response.status).json({ 
        error: 'Ошибка от AI API: ' + (error.error?.message || 'Неизвестная ошибка')
      });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '{}';
    const json = JSON.parse(text.replace(/```json|```/g, '').trim());

    res.json({ result: json });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Ошибка обработки фото' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend запущен на http://localhost:${PORT}`);
});
```

### 3. Установите зависимости

```bash
npm install express cors dotenv
# или для других фреймворков адаптируйте код
```

---

## Настройка ELLES App

В файле `ELLES.html` строка ~65 уже обновлена:

```javascript
const API_BASE = "https://your-backend.com/api"; // ← Измените на адрес вашего backend
```

Измените URL на адрес вашего сервера.

---

## Развёртывание

### Вариант 1: Локально для тестирования
```bash
node server.js
# Затем откройте ELLES.html и отредактируйте:
# const API_BASE = "http://localhost:3000";
```

### Вариант 2: На продакшене (Heroku, Railway, Vercel, AWS и т.д.)

1. Добавьте переменные окружения в настройки сервера
2. Убедитесь, что `AITUNNEL_KEY` установлен в переменных окружения
3. Обновите `API_BASE` в ELLES.html на URL вашего сервера

---

## Проверка безопасности

✅ **Что защищено:**
- API ключ хранится на сервере в переменных окружения
- Клиентский код не содержит секретов
- Запросы идут через ваш backend, который можно аутентифицировать

❌ **Что оставалось раньше:**
- API ключ был виден в исходном коде (ИСПРАВЛЕНО ✅)

---

## Дальнейшие улучшения

1. **Аутентификация**: Добавьте проверку JWT токена перед обработкой запроса
2. **Rate limiting**: Ограничьте количество запросов в день по пользователю
3. **Логирование**: Логируйте использование API для контроля квот
4. **Кеширование**: Кешируйте результаты анализа популярных блюд

---

## Поддержка

Если возникли вопросы, обновите:
- `AITUNNEL_KEY` — получите с https://aitunnel.ru
- `API_BASE` — адрес вашего сервера
- Переменные окружения на сервере

---

**Спасибо за использование ELLES! 🎉**
