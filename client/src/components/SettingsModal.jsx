import { useState } from 'react';
import { useLocalStorage, safeLS, calcGoalKcal, calcMacros, getNormStatus, todayKey } from '../utils';
import { deleteAccount } from '../api';
import DrumPicker from './DrumPicker';
import SafetyBadge from './SafetyBadge';

const TAB_LABELS = { profile: "ПРОФИЛЬ", params: "ПАРАМЕТРЫ", norms: "НОРМЫ", design: "ОФОРМЛ.", data: "ДАННЫЕ", account: "АККАУНТ" };

export default function SettingsModal({ C, profile, onClose, onSave, themeName, onToggleTheme, allFoodLog, weightLog, favorites, onLogout }) {
  const [form, setForm] = useState({ ...profile });
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const [confirmReset, setConfirmReset] = useState(false);
  const [settingsTab, setSettingsTab] = useState("profile");
  const [reminders, setReminders] = useLocalStorage("elles_reminders", {
    breakfast: { on: true, time: "08:00" },
    lunch: { on: true, time: "13:00" },
    dinner: { on: true, time: "19:00" },
    water: { on: true, time: "02:00" },
    weigh: { on: false, time: "08:00" },
  });
  const weight = parseFloat(form.weight) || 70;

  const handleKcalChange = val => {
    const kcal = parseInt(val) || 0;
    if (kcal === 0) {
      setForm(f => ({ ...f, dailyKcal: 0, dailyProtein: 0, dailyFat: 0, dailyCarbs: 0 }));
    } else {
      setForm(f => {
        const w = parseFloat(f.weight) || 70;
        const goal = f.goal || "maintain";
        const ratios = { gain: { pr: 2, ft: 1.2, cb: 5 }, energy: { pr: 1.5, ft: 1.5, cb: 3 }, lose: { pr: 2, ft: 1, cb: 4 }, health: { pr: 1.5, ft: 1, cb: 4 }, maintain: { pr: 1.5, ft: 1, cb: 4 } };
        const r = ratios[goal] || ratios.maintain;
        const pr = Math.round(w * r.pr);
        const ft = Math.round(w * r.ft);
        const prKcal = pr * 4;
        const ftKcal = ft * 9;
        let cb = Math.round(w * r.cb);
        if (prKcal + ftKcal + cb * 4 > kcal) cb = Math.max(Math.round((kcal - prKcal - ftKcal) / 4), 20);
        return { ...f, dailyKcal: kcal, dailyProtein: pr, dailyFat: ft, dailyCarbs: Math.max(cb, 20) };
      });
    }
  };

  const handleMacroChange = (key, val) => {
    const v = parseInt(val) || 0;
    setForm(f => {
      const f2 = { ...f };
      f2[key] = v;
      const w = parseFloat(f2.weight) || 70;
      const goal = f2.goal || "maintain";
      if (key === "dailyProtein") {
        const ft = Math.round(w * 1);
        const prKcal = v * 4;
        const ftKcal = ft * 9;
        const targetKcal = f2.dailyKcal || calcGoalKcal(f2);
        let cb = Math.max(Math.round((targetKcal - prKcal - ftKcal) / 4), 20);
        f2.dailyFat = ft; f2.dailyCarbs = cb; f2.dailyKcal = prKcal + ftKcal + cb * 4;
      } else if (key === "dailyFat") {
        const pr = Math.round(w * (goal === "gain" ? 2 : goal === "lose" ? 2 : 1.5));
        const prKcal = pr * 4;
        const ftKcal = v * 9;
        const targetKcal = f2.dailyKcal || calcGoalKcal(f2);
        let cb = Math.max(Math.round((targetKcal - prKcal - ftKcal) / 4), 20);
        f2.dailyProtein = pr; f2.dailyCarbs = cb; f2.dailyKcal = prKcal + ftKcal + cb * 4;
      } else if (key === "dailyCarbs") {
        const pr = Math.round(w * (goal === "gain" ? 2 : goal === "lose" ? 2 : 1.5));
        const ft = Math.round(w * 1);
        const prKcal = pr * 4;
        const ftKcal = ft * 9;
        f2.dailyProtein = pr; f2.dailyFat = ft; f2.dailyKcal = prKcal + ftKcal + v * 4;
      }
      return f2;
    });
  };

  const normInput = (label, key, unit, color) => {
    const normKey = key.replace("dailyKcal", "calories").replace("daily", "").toLowerCase();
    const status = getNormStatus(normKey, form[key], weight);
    return (
      <div key={key} style={{ marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 2 }}>{label}</div>
          <SafetyBadge C={C} status={status} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="number" value={form[key] || ""} onChange={e => key === "dailyKcal" ? handleKcalChange(e.target.value) : handleMacroChange(key, e.target.value)}
            style={{ flex: 1, background: status.status === "critical" ? C.dangerPale : status.status === "warning" ? C.warnPale : C.bgAlt, border: "1px solid " + (status.status === "critical" ? C.danger : status.status === "warning" ? C.warn : C.border), borderRadius: 10, padding: "11px 14px", fontFamily: "'Share Tech Mono',monospace", fontSize: 18, fontWeight: 700, color, outline: "none", textAlign: "center" }} />
          <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.textMuted }}>{unit}</span>
        </div>
        {key !== "dailyKcal" && form[key] > 0 && (
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textLight, marginTop: 3, textAlign: "right" }}>
            {Math.round(form[key] * (key === "dailyFat" ? 9 : 4))} ккал
          </div>
        )}
      </div>
    );
  };

  const save = () => {
    let f2 = { ...form };
    if (!f2.dailyKcal) {
      const kcal = calcGoalKcal(f2);
      const macros = calcMacros(f2, kcal);
      f2.dailyKcal = kcal; f2.dailyProtein = macros.protein; f2.dailyFat = macros.fat; f2.dailyCarbs = macros.carbs;
    }
    onSave(f2);
    onClose();
  };

  const optBtn = (label, key, val, sub) => {
    const active = form[key] === val;
    return (
      <button key={val} onClick={() => upd(key, val)} className="tap"
        style={{ flex: 1, background: active ? C.cosmicPale : C.bgAlt, border: "1.5px solid " + (active ? C.cosmic : C.border), borderRadius: 10, padding: "10px 6px", cursor: "pointer", textAlign: "center" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: active ? C.cosmic : C.text }}>{label}</div>
        {sub && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, marginTop: 2 }}>{sub}</div>}
      </button>
    );
  };

  const exportCSV = () => {
    const logs = Array.isArray(allFoodLog) ? allFoodLog : [];
    const q = v => '"' + String(v || "").replace(/"/g, '""') + '"';
    let csv = "date,meal,name,weight_g,kcal,protein,fat,carbs\n";
    logs.forEach(f => { csv += f.date + "," + q(f.meal) + "," + q(f.name) + "," + f.estimated_weight_g + "," + f.total_calories + "," + f.protein + "," + f.fat + "," + f.carbs + "\n"; });
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "elles_export_" + todayKey() + ".csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const data = { profile: form, foodLog: allFoodLog, weightLog, favorites };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "elles_export_" + todayKey() + ".json"; a.click();
    URL.revokeObjectURL(url);
  };

  const remItem = (label, key) => {
    const r = reminders[key] || { on: false, time: "08:00" };
    return (
      <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <button onClick={() => setReminders(rm => ({ ...rm, [key]: { ...rm[key], on: !rm[key].on } }))}
          style={{ width: 36, height: 20, borderRadius: 10, background: r.on ? C.cyan : C.border, border: "none", cursor: "pointer", position: "relative", flexShrink: 0 }}>
          <div style={{ position: "absolute", top: 2, left: r.on ? 16 : 2, width: 16, height: 16, borderRadius: 8, background: "#fff", transition: "left .2s" }} />
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: r.on ? C.text : C.textMuted }}>{label}</div>
        </div>
        <input type="time" value={r.time} onChange={e => setReminders(rm => ({ ...rm, [key]: { ...rm[key], time: e.target.value } }))}
          style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 6, padding: "4px 8px", fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: C.text, outline: "none" }}
          disabled={!r.on} />
      </div>
    );
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>ЭЛЛЕС / НАСТРОЙКИ</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>НАСТРОЙКИ</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, color: C.textMuted, cursor: "pointer" }}>x</button>
        </div>

        <div style={{ display: "flex", gap: 4, overflowX: "auto", marginBottom: 12, paddingBottom: 4 }}>
          {["profile", "params", "norms", "design", "data", "account"].map(tab => {
            const active = settingsTab === tab;
            return (
              <button key={tab} onClick={() => setSettingsTab(tab)} className="tap"
                style={{ flexShrink: 0, background: active ? C.cosmicPale : C.bgAlt, border: "1px solid " + (active ? C.cosmic : C.border), borderRadius: 8, padding: "8px 12px", cursor: "pointer", whiteSpace: "nowrap" }}>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: active ? C.cosmic : C.textMuted, letterSpacing: 1 }}>{TAB_LABELS[tab]}</div>
              </button>
            );
          })}
        </div>

        {settingsTab === "profile" && (
          <div style={{ background: C.bgAlt, borderRadius: 10, padding: 12, border: "1px solid " + C.border, display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>ИМЯ</div>
              <input value={form.name || ""} onChange={e => upd("name", e.target.value)}
                style={{ width: "100%", background: C.surface, border: "1px solid " + C.border, borderRadius: 8, padding: "10px 12px", fontFamily: "'Rajdhani',sans-serif", fontSize: 14, fontWeight: 600, color: C.text, outline: "none" }} />
            </div>
            <div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>ПОЛ</div>
              <div style={{ display: "flex", gap: 8 }}>{optBtn("МУЖСКОЙ", "gender", "male")}{optBtn("ЖЕНСКИЙ", "gender", "female")}</div>
            </div>
          </div>
        )}

        {settingsTab === "params" && (
          <div style={{ background: C.bgAlt, borderRadius: 10, padding: 12, border: "1px solid " + C.border, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <DrumPicker label="ВОЗРАСТ" value={form.age} min={10} max={100} onChange={v => upd("age", v)} unit="лет" C={C} />
              <DrumPicker label="РОСТ" value={form.height} min={100} max={250} onChange={v => upd("height", v)} unit="см" C={C} />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <DrumPicker label="ВЕС" value={form.weight} min={30} max={300} onChange={v => upd("weight", v)} unit="кг" C={C} />
              <DrumPicker label="ЦЕЛЕВОЙ ВЕС" value={form.goalWeight} min={30} max={300} onChange={v => upd("goalWeight", v)} unit="кг" C={C} />
            </div>
            <div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>АКТИВНОСТЬ</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {optBtn("СИДЯЧИЙ", "activityLevel", "sedentary")}{optBtn("УМЕРЕННЫЙ", "activityLevel", "light")}{optBtn("АКТИВНЫЙ", "activityLevel", "moderate")}{optBtn("СПОРТ", "activityLevel", "active")}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>ЦЕЛЬ</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {optBtn("СБРОСИТЬ", "goal", "lose")}{optBtn("НАБРАТЬ", "goal", "gain")}{optBtn("УДЕРЖАТЬ", "goal", "maintain")}{optBtn("ЗДОРОВЬЕ", "goal", "health")}
              </div>
            </div>
          </div>
        )}

        {settingsTab === "norms" && (
          <div style={{ background: C.bgAlt, borderRadius: 10, padding: 12, border: "1px solid " + C.border }}>
            <div style={{ background: C.cosmicPale, borderRadius: 8, padding: "8px 10px", marginBottom: 10, border: "1px solid " + C.cosmicDim }}>
              <div style={{ fontSize: 10, color: C.cosmic, fontWeight: 600, lineHeight: 1.5 }}>
                Измени калории — БЖУ пересчитается (белок 1.5-2г/кг, жир 1г/кг, углеводы из остатка).
              </div>
            </div>
            {normInput("КАЛОРИИ", "dailyKcal", "ккал", C.cyan)}
            <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 8 }}>
              {[["Б", Math.round((form.dailyProtein || 0) * 4 / (form.dailyKcal || 1) * 100) + "%", C.success],
                ["Ж", Math.round((form.dailyFat || 0) * 9 / (form.dailyKcal || 1) * 100) + "%", C.warn],
                ["У", Math.round((form.dailyCarbs || 0) * 4 / (form.dailyKcal || 1) * 100) + "%", C.silverBright]].map(m => (
                <div key={m[0]} style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>{m[0]}</div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 12, fontWeight: 700, color: m[2] }}>{m[1]}</div>
                </div>
              ))}
            </div>
            {normInput("БЕЛКИ", "dailyProtein", "г", C.success)}
            {normInput("ЖИРЫ", "dailyFat", "г", C.warn)}
            {normInput("УГЛЕВОДЫ", "dailyCarbs", "г", C.silverBright)}
          </div>
        )}

        {settingsTab === "design" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button onClick={onToggleTheme} className="tap"
              style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: "14px 16px", cursor: "pointer" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: 14, background: themeName === "dark" ? "#0A0E1A" : "#F5F7FA", border: "2px solid " + (themeName === "dark" ? "#00D4FF" : "#D97706"), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
                  {themeName === "dark" ? "🌙" : "☀️"}
                </div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 2 }}>ТЕМА</div>
              </div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 12, fontWeight: 700, color: themeName === "dark" ? C.cyan : C.gold }}>
                {themeName === "dark" ? "ТЁМНАЯ" : "СВЕТЛАЯ"} →
              </div>
            </button>
            <div style={{ background: C.bgAlt, borderRadius: 8, padding: 12, border: "1px solid " + C.border }}>
              {remItem("Завтрак", "breakfast")}
              {remItem("Обед", "lunch")}
              {remItem("Ужин", "dinner")}
              {remItem("Вода", "water")}
              {remItem("Взвешивание", "weigh")}
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight, marginTop: 6 }}>
                Уведомления будут приходить в указанное время
              </div>
            </div>
          </div>
        )}

        {settingsTab === "data" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={exportCSV} className="tap"
                style={{ flex: 1, background: C.cyanPale, border: "1px solid " + C.cyanDim, borderRadius: 8, padding: "10px", color: C.cyan, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>CSV</button>
              <button onClick={exportJSON} className="tap"
                style={{ flex: 1, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 8, padding: "10px", color: C.cosmic, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>JSON</button>
            </div>
          </div>
        )}

        {settingsTab === "account" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button onClick={() => { if (window.confirm("Вы уверены, что хотите удалить аккаунт? Все данные будут безвозвратно удалены.")) { deleteAccount().then(() => { safeLS.keys().filter(k => k.startsWith("elles_")).forEach(k => safeLS.removeItem(k)); location.reload(); }).catch(e => alert("Ошибка: " + e.message)); } }} className="tap"
              style={{ width: "100%", background: "#FF1744" + "20", border: "1px solid #FF1744", borderRadius: 10, padding: 14, color: "#FF1744", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
              🗑 УДАЛИТЬ АККАУНТ И ВСЕ ДАННЫЕ
            </button>
            <button onClick={onLogout} className="tap"
              style={{ width: "100%", background: C.dangerPale, border: "1px solid " + C.danger + "40", borderRadius: 10, padding: 14, color: C.danger, fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
              ВЫЙТИ ИЗ АККАУНТА
            </button>
          </div>
        )}

        <button onClick={save} className="tap"
          style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 12, padding: 14, color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1, marginTop: 16 }}>
          СОХРАНИТЬ
        </button>

        <button onClick={() => setConfirmReset(true)} className="tap"
          style={{ width: "100%", background: C.dangerPale, border: "1px solid " + C.danger + "40", borderRadius: 12, padding: 12, color: C.danger, fontSize: 11, fontWeight: 700, cursor: "pointer", letterSpacing: 1, marginTop: 8 }}>
          СБРОСИТЬ ВСЕ ДАННЫЕ
        </button>

        {confirmReset && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ background: C.surface, borderRadius: 16, padding: 24, maxWidth: 320, width: "100%", textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.danger, marginBottom: 8 }}>СБРОСИТЬ ВСЕ ДАННЫЕ?</div>
              <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 20, lineHeight: 1.5 }}>Вы уверены? Все данные будут удалены без восстановления!</div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setConfirmReset(false)} className="tap"
                  style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: 12, color: C.text, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>ОТМЕНА</button>
                <button onClick={() => { safeLS.keys().filter(k => k.startsWith("elles_")).forEach(k => safeLS.removeItem(k)); location.reload(); }} className="tap"
                  style={{ flex: 1, background: C.danger, border: "none", borderRadius: 10, padding: 12, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>УДАЛИТЬ</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
