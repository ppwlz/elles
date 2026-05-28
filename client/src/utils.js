import { STREAK_STATUSES } from './constants';

let lsMem = {};
let lsOk = null;

function lsCheck() {
  if (lsOk !== null) return lsOk;
  try { localStorage.getItem('__test__'); lsOk = true; }
  catch { lsOk = false; }
  return lsOk;
}

export const safeLS = {
  getItem: (k) => {
    try { if (lsCheck()) return localStorage.getItem(k); } catch {}
    return lsMem.hasOwnProperty(k) ? lsMem[k] : null;
  },
  setItem: (k, v) => {
    try { if (lsCheck()) { localStorage.setItem(k, String(v)); return; } } catch {}
    lsMem[k] = String(v);
  },
  removeItem: (k) => {
    try { if (lsCheck()) localStorage.removeItem(k); } catch {}
    delete lsMem[k];
  },
  clear: () => {
    try { if (lsCheck()) localStorage.clear(); } catch {}
    lsMem = {};
  },
  keys: () => {
    try { if (lsCheck()) return Object.keys(localStorage); } catch {}
    return Object.keys(lsMem);
  },
};

export function fmt2(n) {
  return String(n).padStart(2, "0");
}

export function fmtTime(s) {
  return fmt2(Math.floor(s / 3600)) + ":" + fmt2(Math.floor(s % 3600 / 60)) + ":" + fmt2(s % 60);
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function dateKey(d) {
  const d2 = new Date(d);
  return d2.toISOString().slice(0, 10);
}

export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function requestNotifPermission() {
  if (typeof Notification !== "undefined" && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

export function sendNotif(t, b) {
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification(t, { body: b });
  }
}

export function getGreeting(profile) {
  const hour = new Date().getHours();
  const name = profile?.name || "";
  let timeGreet = hour < 6 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";
  if (name) timeGreet += ", " + name;
  return { greet: timeGreet };
}

export function calcGoalKcal(p) {
  if (!p) return 2100;
  const w = parseFloat(p.weight) || 70;
  const h = parseFloat(p.height) || 170;
  const a = parseFloat(p.age) || 30;
  const g = p.gender;
  const bmr = g === "female" ? 447.6 + 9.2 * w + 3.1 * h - 4.3 * a : 88.36 + 13.4 * w + 4.8 * h - 5.7 * a;
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  const tdee = Math.round(bmr * (factors[p.activityLevel] || 1.2));
  const goal = p.goal || "maintain";
  if (goal === "lose") return Math.round(tdee - 500);
  if (goal === "gain") return Math.round(tdee + 300);
  if (goal === "energy") return Math.round(tdee - 200);
  if (goal === "health") return Math.round(tdee - 200);
  return tdee;
}

export function calcMacros(p, ck) {
  const w = parseFloat(p?.weight) || 70;
  const gk = ck || calcGoalKcal(p);
  const goal = p?.goal || "maintain";
  const ratios = { gain: { pr: 2, ft: 1.2, cb: 5 }, energy: { pr: 1.5, ft: 1.5, cb: 3 }, lose: { pr: 2, ft: 1, cb: 4 }, health: { pr: 1.5, ft: 1, cb: 4 }, maintain: { pr: 1.5, ft: 1, cb: 4 } };
  const r = ratios[goal] || ratios.maintain;
  const pr = Math.round(w * r.pr);
  const ft = Math.round(w * r.ft);
  const prKcal = pr * 4;
  const ftKcal = ft * 9;
  let cb = Math.round(w * r.cb);
  if (prKcal + ftKcal + cb * 4 > gk) {
    cb = Math.max(Math.round((gk - prKcal - ftKcal) / 4), 20);
  }
  return { protein: pr, fat: ft, carbs: Math.max(cb, 20) };
}

export function getGoalKcal(p) {
  return p?.dailyKcal || calcGoalKcal(p);
}

export function getMacros(p) {
  if (p?.dailyProtein != null && p?.dailyFat != null && p?.dailyCarbs != null) {
    return { protein: p.dailyProtein, fat: p.dailyFat, carbs: p.dailyCarbs };
  }
  return calcMacros(p);
}

export function getNormStatus(key, value, weight) {
  const w = weight || 70;
  const checks = {
    calories: {
      normal: v => v >= 1200 && v <= 3500,
      warning: v => (v >= 800 && v < 1200) || (v > 3500 && v <= 4000),
      critical: v => v < 800 || v > 4000,
    },
    protein: {
      normal: v => { const k = v / w; return k >= 1.2 && k <= 2.5; },
      warning: v => { const k = v / w; return (k >= 0.8 && k < 1.2) || (k > 2.5 && k <= 3); },
      critical: v => { const k = v / w; return k < 0.8 || k > 3; },
    },
    fat: {
      normal: v => { const k = v / w; return k >= 0.7 && k <= 1.5; },
      warning: v => { const k = v / w; return (k >= 0.5 && k < 0.7) || (k > 1.5 && k <= 2); },
      critical: v => { const k = v / w; return k < 0.5 || k > 2; },
    },
    carbs: {
      normal: v => v >= 50 && v <= 400,
      warning: v => (v >= 30 && v < 50) || (v > 400 && v <= 500),
      critical: v => v < 30 || v > 500,
    },
  };
  const c = checks[key];
  if (!c) return { status: "normal", label: "нормально" };
  if (c.critical(value)) return { status: "critical", label: "критично" };
  if (c.warning(value)) return { status: "warning", label: "внимание" };
  return { status: "normal", label: "нормально" };
}

export function getStreakStatus(count) {
  for (let i = STREAK_STATUSES.length - 1; i >= 0; i--) {
    if (count >= STREAK_STATUSES[i].min) return STREAK_STATUSES[i];
  }
  return STREAK_STATUSES[0];
}

export function recalcMacrosForKcal(kcal, weight, goal) {
  if (!kcal || kcal === 0) return { dailyKcal: 0, dailyProtein: 0, dailyFat: 0, dailyCarbs: 0 };
  const w = parseFloat(weight) || 70;
  const g = goal || "maintain";
  const ratios = { gain: { pr: 2, ft: 1.2, cb: 5 }, energy: { pr: 1.5, ft: 1.5, cb: 3 }, lose: { pr: 2, ft: 1, cb: 4 }, health: { pr: 1.5, ft: 1, cb: 4 }, maintain: { pr: 1.5, ft: 1, cb: 4 } };
  const r = ratios[g] || ratios.maintain;
  const pr = Math.round(w * r.pr);
  const ft = Math.round(w * r.ft);
  const prKcal = pr * 4;
  const ftKcal = ft * 9;
  let cb = Math.round(w * r.cb);
  if (prKcal + ftKcal + cb * 4 > kcal) {
    cb = Math.max(Math.round((kcal - prKcal - ftKcal) / 4), 20);
  }
  return { dailyKcal: kcal, dailyProtein: pr, dailyFat: ft, dailyCarbs: Math.max(cb, 20) };
}

export function recalcFromMacroChange(form, key, value) {
  const w = parseFloat(form.weight) || 70;
  const goal = form.goal || "maintain";
  const f2 = { ...form, [key]: value };
  const prRatio = goal === "gain" || goal === "lose" ? 2 : 1.5;

  if (key === "dailyProtein") {
    const ft = Math.round(w * 1);
    const prKcal = value * 4;
    const ftKcal = ft * 9;
    const targetKcal = f2.dailyKcal || calcGoalKcal(f2);
    let cb = Math.max(Math.round((targetKcal - prKcal - ftKcal) / 4), 20);
    f2.dailyFat = ft;
    f2.dailyCarbs = cb;
    f2.dailyKcal = prKcal + ftKcal + cb * 4;
  } else if (key === "dailyFat") {
    const pr = Math.round(w * prRatio);
    const prKcal = pr * 4;
    const ftKcal = value * 9;
    const targetKcal = f2.dailyKcal || calcGoalKcal(f2);
    let cb = Math.max(Math.round((targetKcal - prKcal - ftKcal) / 4), 20);
    f2.dailyProtein = pr;
    f2.dailyCarbs = cb;
    f2.dailyKcal = prKcal + ftKcal + cb * 4;
  } else if (key === "dailyCarbs") {
    const pr = Math.round(w * prRatio);
    const ft = Math.round(w * 1);
    const prKcal = pr * 4;
    const ftKcal = ft * 9;
    f2.dailyProtein = pr;
    f2.dailyFat = ft;
    f2.dailyKcal = prKcal + ftKcal + value * 4;
  }
  return f2;
}

import { useState, useCallback } from 'react';

export function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const item = safeLS.getItem(key);
      if (item === null) return initial;
      const parsed = JSON.parse(item);
      if (parsed === undefined || parsed === null) return initial;
      return parsed;
    } catch (e) {
      console.warn('localStorage parse error for key:', key, e);
      try { safeLS.removeItem(key); } catch {}
      return initial;
    }
  });
  const set = useCallback(updater => {
    setVal(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try { safeLS.setItem(key, JSON.stringify(next)); } catch (e) { console.warn('localStorage set error for key:', key, e); }
      return next;
    });
  }, [key]);
  return [val, set];
}

export function buildFoodItem(data, meal) {
  return {
    ...data,
    _id: Date.now() + '-' + Math.random().toString(36).slice(2),
    date: todayKey(),
    meal,
    time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }),
  };
}
