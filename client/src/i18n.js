export const LOCALES = {
  ru: {
    home: "ГЛАВНАЯ", food: "ЕДА", fasting: "ГОЛОДАНИЕ", history: "ИСТОРИЯ", progress: "ПРОГРЕСС", premium: "PRO",
    addFood: "ДОБАВИТЬ ЕДУ", calories: "КАЛОРИИ", water: "ВОДА", weight: "ВЕС",
    settings: "НАСТРОЙКИ", save: "СОХРАНИТЬ", close: "ЗАКРЫТЬ", cancel: "ОТМЕНА",
    streakLabel: "СЕРИЯ", days: "дней", kg: "кг",
  },
  en: {
    home: "HOME", food: "FOOD", fasting: "FASTING", history: "HISTORY", progress: "PROGRESS", premium: "PRO",
    addFood: "ADD FOOD", calories: "CALORIES", water: "WATER", weight: "WEIGHT",
    settings: "SETTINGS", save: "SAVE", close: "CLOSE", cancel: "CANCEL",
    streakLabel: "STREAK", days: "days", kg: "kg",
  },
};

let currentLocale = "ru";
const listeners = new Set();

export function setLocale(locale) {
  if (LOCALES[locale]) {
    currentLocale = locale;
    listeners.forEach(fn => fn(locale));
  }
}

export function getLocale() {
  return currentLocale;
}

export function t(key) {
  return LOCALES[currentLocale]?.[key] || LOCALES.ru[key] || key;
}

export function subscribeLocale(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
