import { useState, useEffect, useRef } from 'react';
import { TL } from '../theme';
import { calcGoalKcal, calcMacros } from '../utils';

export default function OnboardingScreen({ onComplete }) {
  const C = TL;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: "", gender: "male", age: "25", height: "170", weight: "70",
    goalWeight: "65", activityLevel: "sedentary", goal: "lose",
    dailyKcal: 0, dailyProtein: 0, dailyFat: 0, dailyCarbs: 0,
  });
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState("");
  const normsRef = useRef({ baseKcal: 0, baseProtein: 0, baseFat: 0, baseCarbs: 0 });
  const recalcNorms = () => {
    setForm(f => {
      const w = parseFloat(f.weight) || 70;
      const h = parseFloat(f.height) || 170;
      const a = parseFloat(f.age) || 30;
      const g = f.gender || "male";
      const bmr = g === "female" ? (10 * w) + (6.25 * h) - (5 * a) - 161 : (10 * w) + (6.25 * h) - (5 * a) + 5;
      const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
      const tdee = Math.round(bmr * (factors[f.activityLevel] || 1.2));
      const goal = f.goal || "maintain";
      const adj = goal === "lose" ? -300 : goal === "gain" ? 300 : 0;
      const kcal = Math.round(tdee + adj);
      const pr = Math.round((kcal * 0.30) / 4);
      const ft = Math.round((kcal * 0.25) / 9);
      const cb = Math.round((kcal * 0.45) / 4);
      normsRef.current = { baseKcal: kcal, baseProtein: pr, baseFat: ft, baseCarbs: cb };
      return { ...f, dailyKcal: kcal, dailyProtein: pr, dailyFat: ft, dailyCarbs: cb };
    });
  };
  const getNormStatus = (current, base) => {
    if (!base) return { label: "ОТЛИЧНО", color: C.cosmic, critical: false };
    const ratio = current / base;
    if (ratio >= 0.85 && ratio <= 1.15) return { label: "ОТЛИЧНО", color: C.cosmic, critical: false };
    return { label: "КРИТИЧНО", color: C.danger, critical: true };
  };

  useEffect(() => { if (step === 6) recalcNorms(); }, [step]);
  const bmiRecRef = useRef(null);
  useEffect(() => {
    if (step === 3) {
      const h = (parseFloat(form.height) || 170) / 100;
      const cur = parseFloat(form.weight) || 70;
      const bmi = cur / (h * h);
      const bmiLow = 18.5 * h * h;
      const bmiHigh = 24.9 * h * h;
      const bmi22w = Math.round(22 * h * h);
      let ideal;
      if (bmi > 24.9) ideal = Math.round(bmi22w + (bmiLow - bmi22w) * 0.3);
      else if (bmi < 18.5) ideal = Math.round(bmi22w + (bmiHigh - bmi22w) * 0.3);
      else ideal = bmi22w;
      ideal = Math.max(Math.round(ideal), 30);
      bmiRecRef.current = { bmi: Math.round(bmi * 10) / 10, ideal };
      setForm(f => ({ ...f, goalWeight: String(ideal) }));
    }
  }, [step, form.weight, form.height]);

  const canNext = [true, form.name.trim().length > 0, parseFloat(form.age) > 0 && parseFloat(form.height) > 0, parseFloat(form.weight) > 0 && parseFloat(form.goalWeight) > 0, !!form.goal, true, form.dailyKcal > 0][Math.min(step, 6)];

  const next = () => {
    if (step < 6) setStep(s => s + 1);
    else {
      let f2 = { ...form };
      if (!f2.dailyKcal) {
        const kcal = calcGoalKcal(f2);
        const macros = calcMacros(f2, kcal);
        f2.dailyKcal = kcal; f2.dailyProtein = macros.protein; f2.dailyFat = macros.fat; f2.dailyCarbs = macros.carbs;
      }
      if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission();
      onComplete(f2);
    }
  };

  const recalcOnStep6 = () => {
    if (step !== 6) return;
    setForm(f => {
      const kcal = calcGoalKcal(f);
      const macros = calcMacros(f, kcal);
      return { ...f, dailyKcal: kcal, dailyProtein: macros.protein, dailyFat: macros.fat, dailyCarbs: macros.carbs };
    });
  };

  const back = () => { if (step > 0) setStep(s => s - 1); };
  const handleMacroChange = (key, nv) => {
    const rawKcal = (key === "dailyProtein" ? nv * 4 : (form.dailyProtein || 0) * 4) + (key === "dailyFat" ? nv * 9 : (form.dailyFat || 0) * 9) + (key === "dailyCarbs" ? nv * 4 : (form.dailyCarbs || 0) * 4);
    const newP = key === "dailyProtein" ? nv : Math.round(rawKcal * 0.30 / 4);
    const newF = key === "dailyFat" ? nv : Math.round(rawKcal * 0.25 / 9);
    const newC = key === "dailyCarbs" ? nv : Math.round(rawKcal * 0.45 / 4);
    const newKcal = newP * 4 + newF * 9 + newC * 4;
    upd("dailyKcal", newKcal); upd("dailyProtein", newP); upd("dailyFat", newF); upd("dailyCarbs", newC);
    normsRef.current = { baseKcal: newKcal, baseProtein: newP, baseFat: newF, baseCarbs: newC };
  };
  const weight = parseFloat(form.weight) || 70;
  const optBtn = (label, key, val) => (
    <button key={label} className="tap" onClick={() => upd(key, val)}
      style={{ flex: 1, background: form[key] === val ? C.cyan : C.bgAlt, border: "1px solid " + (form[key] === val ? C.cyan : C.border), borderRadius: 10, padding: 12, color: form[key] === val ? "#000" : C.text, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
      {label}
    </button>
  );

  const inpStyle = {
    width: "100%",
    background: C.bgAlt,
    border: "1px solid " + C.border,
    borderRadius: 10,
    padding: "13px 14px",
    fontFamily: "'Rajdhani',sans-serif",
    fontSize: 16,
    fontWeight: 600,
    color: C.text,
    outline: "none",
    marginBottom: 10,
  };

  const steps = [
    <div key="s0" style={{ position: "relative", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", minHeight: "100%" }}>
      <div style={{ position: "absolute", left: 0, top: 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.cyan, writingMode: "vertical-lr", letterSpacing: 2 }}>ELLESS SYSTEM</div>
        <div style={{ width: 1, height: 24, borderLeft: "1px dashed " + C.cyan, opacity: 0.6 }} />
        <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.cyan }} />
        <svg width="8" height="16" viewBox="0 0 8 16" fill="none">
          <path d="M4 0v12M0 8l4 4 4-4" stroke={C.cyan} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
        </svg>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", justifyContent: "flex-start", paddingTop: "45%" }}>
        <div style={{ width: "100%", height: 360, display: "flex", justifyContent: "center", alignItems: "center", marginBottom: 0 }}>
          <div style={{ width: "100%", height: "100%", backgroundImage: "url(/1779663000997.png)", backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center" }} />
        </div>

        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.cyan, letterSpacing: 2, marginBottom: 2 }}>ЭЛЛЕС</div>
        <div style={{ fontSize: 34, fontWeight: 700, color: C.text, letterSpacing: 2, marginBottom: 2 }}>НАЧАТЬ</div>
        <div style={{ fontSize: 14, color: C.cyan, fontWeight: 700, marginBottom: 2, padding: "0 20px", lineHeight: 1.3 }}>Похудей без голода. ИИ считает за тебя.</div>
        <div style={{ fontSize: 11, color: C.textMuted, lineHeight: 1.5, marginBottom: 8, padding: "0 12px", fontWeight: 500 }}>
          Персональный расчёт калорий и БЖУ, контроль веса, режимы голодания  .
        </div>

        <div style={{ display: "flex", alignItems: "center", width: "100%", gap: 10, marginBottom: 8, marginTop: 20 }}>
          <div style={{ flex: 1, height: 1, background: C.border }} />
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight, letterSpacing: 2, whiteSpace: "nowrap" }}>Персональная настройка</div>
          <div style={{ flex: 1, height: 1, background: C.border }} />
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
          {[
            { icon: "🎯", line1: "Точный расчёт", line2: "калорий и БЖУ" },
            { icon: "📈", line1: "Контроль прогресса", line2: "в реальном времени" },
            { icon: "📷", line1: "ИИ-распознавание", line2: "фото" },
          ].map(b => (
            <div key={b.icon} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 80 }}>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, marginBottom: 4 }}>
                {b.icon}
              </div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.cyan, fontWeight: 600, letterSpacing: 0.5, marginBottom: 1, textAlign: "center" }}>{b.line1}</div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted, textAlign: "center" }}>{b.line2}</div>
            </div>
          ))}
        </div>
      </div>
    </div>,

    <div key="s1">
      <div style={{ textAlign: "center", marginBottom: 14 }}>
        <div style={{ width: "100%", height: 300, margin: "0 auto 4px", backgroundImage: "url(/1779663000997.png)", backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center" }}>
        </div>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.cyan, letterSpacing: 2 }}>ЭЛЛЕС / ПРИВЕТ</div>
      </div>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 12 }}>ШАГ 1 / 6 / ИДЕНТИФИКАЦИЯ</div>
      <input value={form.name} onChange={e => upd("name", e.target.value)} placeholder="Введи своё имя..." style={inpStyle} />
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 8, marginTop: 4 }}>ПОЛ</div>
      <div style={{ display: "flex", gap: 8 }}>
        {optBtn("МУЖСКОЙ", "gender", "male")}{optBtn("ЖЕНСКИЙ", "gender", "female")}
      </div>
    </div>,

    <div key="s2" style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ flex: 2 }} />
      {/* Progress bar — 6 segments */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= 2 ? C.cyan : C.border }} />
        ))}
      </div>

      <div style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 4 }}>Расскажи о себе</div>
      <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 24 }}>Это поможет рассчитать твои нормы</div>

      <div style={{ display: "flex", gap: 12 }}>
        {[
          { label: "ВОЗРАСТ", key: "age", min: 10, max: 100, unit: "лет" },
          { label: "РОСТ", key: "height", min: 100, max: 250, unit: "см" },
        ].map(p => {
          const itemH = 64, padH = 128;
          const items = [];
          for (let i = p.min; i <= p.max; i++) items.push(i);
          const val = parseInt(form[p.key]) || p.min;
          return (
            <div key={p.key} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid " + C.border, background: C.surface }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: padH, background: "linear-gradient(to bottom," + C.bg + "f0," + C.bg + "00)", pointerEvents: "none", zIndex: 3 }} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: padH, background: "linear-gradient(to top," + C.bg + "f0," + C.bg + "00)", pointerEvents: "none", zIndex: 3 }} />
                <div style={{ position: "absolute", top: padH, left: 0, right: 0, height: itemH, background: C.cyan + "18", pointerEvents: "none", zIndex: 2 }} />
                <div className="drum-scroll" ref={el => { if (el) el.scrollTop = (val - p.min) * itemH; }}
                  onScroll={e => {
                    const el = e.currentTarget;
                    clearTimeout(el._t);
                    el._t = setTimeout(() => {
                      const idx = Math.round(el.scrollTop / itemH);
                      const nv = Math.min(Math.max(p.min + idx, p.min), p.max);
                      upd(p.key, String(nv));
                      el.scrollTop = (nv - p.min) * itemH;
                    }, 120);
                  }}
                  style={{ height: padH * 2 + itemH, overflowY: "scroll", scrollSnapType: "y mandatory", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  <div style={{ height: padH }} />
                  {items.map(i => {
                    const dist = Math.abs(i - val);
                    const fontSize = dist === 0 ? 26 : dist === 1 ? 17 : 12;
                    const fontWeight = dist === 0 ? 700 : 400;
                    const opacity = dist === 0 ? 1 : dist === 1 ? 0.7 : 0.35;
                    const color = dist === 0 ? C.cyan : C.text;
                    const unitColor = dist === 0 ? C.cyan : C.textLight;
                    return (
                      <div key={i} onClick={() => { upd(p.key, String(i)); }}
                        style={{ height: itemH, scrollSnapAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Rajdhani',sans-serif", fontSize, fontWeight, color, opacity, userSelect: "none", cursor: "pointer", transition: "font-size .15s, color .15s, opacity .15s" }}>
                        {i}<span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, marginLeft: 3, color: unitColor }}>{p.unit}</span>
                      </div>
                    );
                  })}
                  <div style={{ height: padH }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Card with centered summary blocks */}
      <div style={{ marginTop: 32, padding: 20, borderRadius: 20, background: C.surface, border: "1px solid " + C.border }}>
        <div style={{ display: "flex", gap: 12 }}>
          {[
            { value: form.age, label: "ВОЗРАСТ", unit: "лет" },
            { value: form.height, label: "РОСТ", unit: "см" },
          ].map(b => (
            <div key={b.label} style={{ flex: 1, padding: 16, borderRadius: 14, background: C.bgAlt, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1, marginBottom: 4 }}>{b.label}</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: C.cyan, fontFamily: "'Rajdhani',sans-serif" }}>{b.value}</div>
              <div style={{ fontSize: 11, color: C.textLight, fontFamily: "'Share Tech Mono',monospace", marginTop: 2 }}>{b.unit}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1 }} />
    </div>,

    <div key="s3" style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ flex: 1 }} />
      {/* Progress bar — 6 segments */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= 3 ? C.cyan : C.border }} />
        ))}
      </div>

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>
        ШАГ 3 / 6 · БИОМЕТРИКА
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 16 }}>Твои параметры</div>

      {/* Two drum pickers — same style as Step 2 */}
      <div style={{ display: "flex", gap: 12 }}>
        {[
          { label: "ВЕС", key: "weight", min: 30, max: 300, unit: "кг" },
          { label: "ЦЕЛЕВОЙ ВЕС", key: "goalWeight", min: 30, max: 300, unit: "кг" },
        ].map(p => {
          const itemH = 52, padH = 104;
          const items = [];
          for (let i = p.min; i <= p.max; i++) items.push(i);
          const val = parseInt(form[p.key]) || p.min;
          return (
            <div key={p.key} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid " + C.border, background: C.surface }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: padH, background: "linear-gradient(to bottom," + C.bg + "f0," + C.bg + "00)", pointerEvents: "none", zIndex: 3 }} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: padH, background: "linear-gradient(to top," + C.bg + "f0," + C.bg + "00)", pointerEvents: "none", zIndex: 3 }} />
                <div style={{ position: "absolute", top: padH, left: 0, right: 0, height: itemH, background: C.cyan + "18", pointerEvents: "none", zIndex: 2 }} />
                <div className="drum-scroll" ref={el => { if (el) el.scrollTop = (val - p.min) * itemH; }}
                  onScroll={e => {
                    const el = e.currentTarget;
                    clearTimeout(el._t);
                    el._t = setTimeout(() => {
                      const idx = Math.round(el.scrollTop / itemH);
                      const nv = Math.min(Math.max(p.min + idx, p.min), p.max);
                      upd(p.key, String(nv));
                      el.scrollTop = (nv - p.min) * itemH;
                    }, 120);
                  }}
                  style={{ height: padH * 2 + itemH, overflowY: "scroll", scrollSnapType: "y mandatory", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  <div style={{ height: padH }} />
                  {items.map(i => {
                    const dist = Math.abs(i - val);
                    const fontSize = dist === 0 ? 26 : dist === 1 ? 17 : 12;
                    const fontWeight = dist === 0 ? 700 : 400;
                    const opacity = dist === 0 ? 1 : dist === 1 ? 0.7 : 0.35;
                    const color = dist === 0 ? C.cyan : C.text;
                    const unitColor = dist === 0 ? C.cyan : C.textLight;
                    return (
                      <div key={i} onClick={() => { upd(p.key, String(i)); }}
                        style={{ height: itemH, scrollSnapAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Rajdhani',sans-serif", fontSize, fontWeight, color, opacity, userSelect: "none", cursor: "pointer", transition: "font-size .15s, color .15s, opacity .15s" }}>
                        {i}<span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, marginLeft: 3, color: unitColor }}>{p.unit}</span>
                      </div>
                    );
                  })}
                  <div style={{ height: padH }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16, padding: 20, borderRadius: 20, background: C.surface, border: "1px solid " + C.border }}>
        {(() => {
          const h = (parseFloat(form.height) || 170) / 100;
          const cur = parseFloat(form.weight) || 70;
          const goal = parseFloat(form.goalWeight) || 65;
          const bmi = cur / (h * h);
          const bmi22w = Math.round(22 * h * h);
          let ideal;
          if (bmi > 25) ideal = cur - Math.round((cur - bmi22w) * 0.7);
          else if (bmi < 18.5) ideal = cur + Math.round((bmi22w - cur) * 0.5);
          else ideal = bmi22w;
          ideal = Math.max(ideal, 30);

          const category = bmi < 18.5 ? { label: "НЕДОСТАТОЧНЫЙ", color: C.warn } : bmi < 25 ? { label: "НОРМА", color: C.success } : bmi < 30 ? { label: "ИЗБЫТОЧНЫЙ", color: C.warn } : { label: "ОЖИРЕНИЕ", color: C.danger };

          const minW = 30, maxW = 200;
          const pct = (v) => Math.min(100, Math.max(0, (v - minW) * 100 / (maxW - minW)));
          const pctCur = pct(cur);
          const pctGoal = pct(goal);
          const pctIdeal = pct(ideal);

          return (
            <>
              {/* Top row: BMI + category badge | Optimal */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 36, fontWeight: 700, color: C.text, fontFamily: "'Rajdhani',sans-serif" }}>{bmi.toFixed(1)}</div>
                  <div style={{ display: "inline-block", fontSize: 12, color: "#fff", padding: "3px 10px", borderRadius: 99, background: category.color, fontWeight: 600 }}>{category.label}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1, marginBottom: 2 }}>ОПТИМУМ</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: C.cyan }}>{ideal} <span style={{ fontSize: 12, color: C.textLight, fontFamily: "'Share Tech Mono',monospace" }}>кг</span></div>
                </div>
              </div>

              {/* Horizontal bar */}
              <div style={{ position: "relative", height: 8, background: C.bgAlt, borderRadius: 99, border: "1px solid " + C.border }}>
                {/* filled segment from min to current */}
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: pctCur + "%", background: category.color, borderRadius: 99 }} />
                {/* markers */}
                <div style={{ position: "absolute", left: `calc(${pctIdeal}% - 7px)`, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, borderRadius: "50%", background: C.success, border: "2px solid " + C.bg, zIndex: 3 }} />
                <div style={{ position: "absolute", left: `calc(${pctCur}% - 7px)`, top: "50%", transform: "translateY(-50%)", width: 14, height: 14, borderRadius: "50%", background: category.color, border: "2px solid " + C.bg, zIndex: 3 }} />
                <div style={{ position: "absolute", left: `calc(${pctGoal}% - 9px)`, top: "50%", transform: "translateY(-50%)", width: 18, height: 18, borderRadius: "50%", background: C.cyan, border: "2px solid " + C.bg, zIndex: 4 }} />
              </div>

              {/* Legend */}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
                {[
                  { label: "Текущий", color: category.color, value: cur + " кг" },
                  { label: "Цель", color: C.cyan, value: goal + " кг" },
                  { label: "Оптимум", color: C.success, value: ideal + " кг" },
                ].map(l => (
                  <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: l.color, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 11, color: C.textMuted }}>{l.label}</div>
                      <div style={{ fontSize: 11, color: C.text, fontWeight: 600, fontFamily: "'Rajdhani',sans-serif" }}>{l.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </div>

      {/* Goal card */}
      <div style={{ marginTop: 12, padding: "16px 20px", borderRadius: 16, background: C.surface, border: "1px solid " + C.border, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {(() => {
          const cur = parseFloat(form.weight) || 70;
          const goal = parseFloat(form.goalWeight) || 65;
          const diff = Math.abs(cur - goal);
          if (Math.abs(cur - goal) < 0.5) {
            return <><div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1 }}>
              ТВОЯ ЦЕЛЬ
              <div style={{ fontSize: 18, fontWeight: 700, color: C.success, marginTop: 2 }}>Цель достигнута!</div>
            </div><div style={{ fontSize: 28 }}>🎯</div></>;
          }
          return <>
            <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1 }}>
              ТВОЯ ЦЕЛЬ
              <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginTop: 2 }}>
                {goal < cur ? "Сбросить " : "Набрать "}{diff.toFixed(0)} кг
              </div>
            </div>
            <div style={{ fontSize: 28 }}>{goal < cur ? "📉" : "📈"}</div>
          </>;
        })()}
      </div>

      <div style={{ flex: 1 }} />
    </div>,

    <div key="s4" style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ flex: 1 }} />
      {/* Progress bar — 6 segments */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= 4 ? C.cyan : C.border }} />
        ))}
      </div>

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>
        ШАГ 4 / 6 · АКТИВНОСТЬ
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 16 }}>Твой уровень</div>

      {/* Bar chart card */}
      <div style={{ padding: "16px 20px 20px", borderRadius: 20, background: C.surface, border: "1px solid " + C.border, marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1, marginBottom: 12 }}>АКТИВНОСТЬ</div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", height: 60 }}>
          {[
            { h: 35, id: "sedentary" },
            { h: 57, id: "light" },
            { h: 79, id: "moderate" },
            { h: 100, id: "active" },
          ].map(b => {
            const active = form.activityLevel === b.id;
            return (
              <div key={b.id} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                <div style={{ height: b.h + "%", borderRadius: "8px 8px 0 0", background: active ? C.cyan : C.border, transition: "background .2s" }} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Activity cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {[
          { id: "sedentary", label: "СИДЯЧИЙ", sub: "Офисная работа, мало движения", coeff: "1.2" },
          { id: "light", label: "УМЕРЕННЫЙ", sub: "Прогулки 1-3 дня в неделю", coeff: "1.375" },
          { id: "moderate", label: "АКТИВНЫЙ", sub: "Тренировки 3-5 дней в неделю", coeff: "1.55" },
          { id: "active", label: "СПОРТИВНЫЙ", sub: "Интенсивный спорт каждый день", coeff: "1.725" },
        ].map(a => {
          const active = form.activityLevel === a.id;
          const icons = { sedentary: "🪑", light: "🚶", moderate: "🏃", active: "🏋️" };
          return (
            <button key={a.id} onClick={() => upd("activityLevel", a.id)} className="tap"
              style={{ padding: "16px 20px", borderRadius: 18, background: active ? C.cosmicPale : C.bgAlt, border: "1.5px solid " + (active ? C.cosmic : C.border), cursor: "pointer", textAlign: "left", width: "100%", display: "flex", alignItems: "center", gap: 14, transition: "all .2s" }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: active ? C.cosmic : C.border, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 20 }}>
                {icons[a.id]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: active ? C.cosmic : C.text }}>{a.label}</div>
                <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>{a.sub}</div>
              </div>
              <div style={{ fontSize: 13, color: active ? C.cosmic : C.textLight, fontWeight: 600, padding: "4px 10px", borderRadius: 99, background: active ? C.cosmicPale : C.border + "50" }}>{a.coeff}</div>
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1 }} />
    </div>,

    <div key="s5" style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      <div style={{ flex: 1 }} />
      {/* Progress bar — 6 segments */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= 5 ? C.cyan : C.border }} />
        ))}
      </div>

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: C.textMuted, letterSpacing: 2, marginBottom: 4 }}>
        ШАГ 5 / 6 · ЦЕЛЬ
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 2 }}>Твоя цель</div>
      <div style={{ fontSize: 14, color: C.textMuted, marginBottom: 8 }}>Что хочешь достичь?</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {[
          { id: "lose", label: "ПОХУДЕТЬ", desc: "Снизить вес и жир, подтянуть фигуру", icon: "📉" },
          { id: "gain", label: "НАБРАТЬ МАССУ", desc: "Набрать мышечную массу и силу", icon: "💪" },
          { id: "maintain", label: "ДЕРЖАТЬ ФОРМУ", desc: "Поддерживать текущий вес и тонус", icon: "⚖️" },
          { id: "health", label: "ЗДОРОВЬЕ", desc: "Улучшить самочувствие и привычки", icon: "❤️" },
          { id: "energy", label: "ЭНЕРГИЯ И ФОКУС", desc: "Больше энергии, ясность мышления", icon: "⚡" },
        ].map(g => {
          const active = form.goal === g.id;
          return (
            <button key={g.id} onClick={() => upd("goal", g.id)} className="tap"
              style={{ padding: "18px 20px", borderRadius: 18, background: active ? C.cosmicPale : C.bgAlt, border: "1.5px solid " + (active ? C.cosmic : C.border), cursor: "pointer", textAlign: "left", width: "100%", display: "flex", alignItems: "center", gap: 14, transition: "all .2s", transform: active ? "scale(1.01)" : "scale(1)", boxShadow: active ? "0 6px 24px " + C.cosmic + "30" : "none" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: active ? C.cosmic : C.border, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 22 }}>
                {g.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: active ? C.cosmic : C.text }}>{g.label}</div>
                <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>{g.desc}</div>
              </div>
              {active && <div style={{ width: 24, height: 24, borderRadius: "50%", background: C.cosmic, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 7l3 3 5-5" />
                </svg>
              </div>}
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1 }} />
    </div>,

    <div key="s6" style={{ display: "flex", flexDirection: "column", minHeight: "100%" }}>
      {/* Progress bar — 6 segments all filled */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {[0,1,2,3,4,5].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: C.cyan }} />
        ))}
      </div>

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: C.textMuted, letterSpacing: 2, marginBottom: 16 }}>
        ШАГ 6 / 6 · НОРМЫ
      </div>

      {/* Calories card */}
      <div style={{ padding: 20, borderRadius: 20, background: C.cyan, boxShadow: "0 6px 24px " + C.cyan + "40", marginBottom: 16 }}>
        {(() => {
          const kcalStat = getNormStatus(form.dailyKcal || 0, normsRef.current.baseKcal);
          const kcalColor = "#000";
          return (
          <><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.5)", fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1 }}>КАЛОРИИ</div>
            <div style={{ fontSize: 11, color: kcalStat.critical ? C.danger : "rgba(0,0,0,0.45)", fontWeight: 600, background: kcalStat.critical ? "rgba(255,255,255,0.3)" : "transparent", padding: kcalStat.critical ? "2px 8px" : 0, borderRadius: 99 }}>{kcalStat.label}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 4 }}>
            <button className="tap" onClick={() => { const k = (form.dailyKcal || 0) - 50; if (k > 0) { const pr = Math.round((k * 0.30) / 4); const ft = Math.round((k * 0.25) / 9); const cb = Math.round((k * 0.45) / 4); upd("dailyKcal", k); upd("dailyProtein", pr); upd("dailyFat", ft); upd("dailyCarbs", cb); normsRef.current = { baseKcal: k, baseProtein: pr, baseFat: ft, baseCarbs: cb }; } }}
              style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(0,0,0,0.15)", border: "none", cursor: "pointer", color: "#000", fontSize: 20, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
              {editingField === "kcal" ? (
                <input autoFocus value={editValue} onChange={e => setEditValue(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = parseInt(editValue) || 0; const pr = Math.round((v * 0.30) / 4); const ft = Math.round((v * 0.25) / 9); const cb = Math.round((v * 0.45) / 4); upd("dailyKcal", v); upd("dailyProtein", pr); upd("dailyFat", ft); upd("dailyCarbs", cb); normsRef.current = { baseKcal: v, baseProtein: pr, baseFat: ft, baseCarbs: cb }; setEditingField(null); } }} onBlur={() => { const v = parseInt(editValue) || 0; if (v > 0) { const pr = Math.round((v * 0.30) / 4); const ft = Math.round((v * 0.25) / 9); const cb = Math.round((v * 0.45) / 4); upd("dailyKcal", v); upd("dailyProtein", pr); upd("dailyFat", ft); upd("dailyCarbs", cb); normsRef.current = { baseKcal: v, baseProtein: pr, baseFat: ft, baseCarbs: cb }; } setEditingField(null); }}
                  style={{ width: 100, background: "transparent", border: "none", borderBottom: "2px solid rgba(0,0,0,0.4)", outline: "none", fontSize: 42, fontWeight: 700, color: kcalColor, fontFamily: "'Rajdhani',sans-serif", textAlign: "center" }} />
              ) : (
                <div onClick={() => { setEditingField("kcal"); setEditValue(String(form.dailyKcal || "")); }}
                  style={{ fontSize: 42, fontWeight: 700, color: kcalColor, fontFamily: "'Rajdhani',sans-serif", cursor: "text" }}>{form.dailyKcal}</div>
              )}
              <span style={{ fontSize: 17, color: "rgba(0,0,0,0.6)", fontWeight: 600 }}>ккал</span>
            </div>
            <button className="tap" onClick={() => { const k = (form.dailyKcal || 0) + 50; const pr = Math.round((k * 0.30) / 4); const ft = Math.round((k * 0.25) / 9); const cb = Math.round((k * 0.45) / 4); upd("dailyKcal", k); upd("dailyProtein", pr); upd("dailyFat", ft); upd("dailyCarbs", cb); normsRef.current = { baseKcal: k, baseProtein: pr, baseFat: ft, baseCarbs: cb }; }}
              style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(0,0,0,0.15)", border: "none", cursor: "pointer", color: "#000", fontSize: 20, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
          </div>
          </>);
        })()}
        <div style={{ fontSize: 10, color: "rgba(0,0,0,0.4)", textAlign: "center", marginBottom: 14 }}>Нажми на число, чтобы ввести вручную</div>

        {/* BJU bar */}
        {(() => {
          const k = form.dailyKcal || 1;
          const pPct = Math.round((form.dailyProtein || 0) * 4 / k * 100);
          const fPct = Math.round((form.dailyFat || 0) * 9 / k * 100);
          const cPct = Math.round((form.dailyCarbs || 0) * 4 / k * 100);
          const total = pPct + fPct + cPct || 1;
          return (
            <>
              <div style={{ display: "flex", height: 6, borderRadius: 99, overflow: "hidden", marginBottom: 8 }}>
                <div style={{ flex: pPct / total, background: "rgba(255,255,255,0.85)" }} />
                <div style={{ flex: fPct / total, background: "rgba(255,255,255,0.55)" }} />
                <div style={{ flex: cPct / total, background: "rgba(255,255,255,0.3)" }} />
              </div>
              <div style={{ display: "flex", gap: 16 }}>
                {[
                  { label: "Б", pct: pPct, color: "rgba(255,255,255,0.85)" },
                  { label: "Ж", pct: fPct, color: "rgba(255,255,255,0.55)" },
                  { label: "У", pct: cPct, color: "rgba(255,255,255,0.3)" },
                ].map(l => (
                  <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: l.color }} />
                    <span style={{ fontSize: 11, color: "rgba(0,0,0,0.5)" }}>{l.label} {l.pct}%</span>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </div>

      {/* BJU cards */}
      {[
        { key: "dailyProtein", emoji: "🥩", label: "БЕЛКИ", kcalPerG: 4, pct: 0.30 },
        { key: "dailyFat", emoji: "🧈", label: "ЖИРЫ", kcalPerG: 9, pct: 0.25 },
        { key: "dailyCarbs", emoji: "🌾", label: "УГЛЕВОДЫ", kcalPerG: 4, pct: 0.45 },
      ].map(m => {
        const val = form[m.key] || 0;
        const valKcal = Math.round(val * m.kcalPerG);
        const baseKey = m.key === "dailyProtein" ? "baseProtein" : m.key === "dailyFat" ? "baseFat" : "baseCarbs";
        const stat = getNormStatus(val, normsRef.current[baseKey]);
        const digitColor = stat.critical ? C.danger : C.text;
        return (
          <div key={m.key} style={{ padding: "18px 20px", borderRadius: 18, background: C.bgAlt, border: "1px solid " + C.border, marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", letterSpacing: 1 }}>{m.emoji} {m.label}</div>
              <div style={{ fontSize: 11, color: stat.critical ? C.danger : C.cosmic, fontWeight: 600 }}>{stat.label}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <button className="tap" onClick={() => { const nv = Math.max(0, val - 5); handleMacroChange(m.key, nv); }}
                style={{ width: 38, height: 38, borderRadius: 10, background: C.surface, border: "1px solid " + C.border, cursor: "pointer", color: C.text, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
              <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
                {editingField === m.key ? (
                  <input autoFocus value={editValue} onChange={e => setEditValue(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const nv = parseInt(editValue) || 0; upd(m.key, nv); handleMacroChange(m.key, nv); setEditingField(null); } }} onBlur={() => { const nv = parseInt(editValue) || 0; upd(m.key, nv); handleMacroChange(m.key, nv); setEditingField(null); }}
                    style={{ width: 80, background: "transparent", border: "none", borderBottom: "2px solid " + C.border, outline: "none", fontSize: 32, fontWeight: 700, color: digitColor, fontFamily: "'Rajdhani',sans-serif", textAlign: "center" }} />
                ) : (
                  <div onClick={() => { setEditingField(m.key); setEditValue(String(val || "")); }}
                    style={{ fontSize: 32, fontWeight: 700, color: digitColor, fontFamily: "'Rajdhani',sans-serif", cursor: "text" }}>{val}</div>
                )}
                <span style={{ fontSize: 16, color: C.textLight, fontWeight: 500 }}>г</span>
              </div>
              <button className="tap" onClick={() => { const nv = val + 5; handleMacroChange(m.key, nv); }}
                style={{ width: 38, height: 38, borderRadius: 10, background: C.surface, border: "1px solid " + C.border, cursor: "pointer", color: C.text, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
            </div>
            <div style={{ fontSize: 11, color: C.textLight, textAlign: "center", marginTop: 6 }}>{valKcal} ккал · {m.kcalPerG} ккал/г</div>
          </div>
        );
      })}

      <div style={{ flex: 1 }} />
    </div>,
  ];

  return (
    <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: C.bg, padding: "20px 24px 100px", display: "flex", flexDirection: "column" }}>
      {step > 0 && (
        <button onClick={back} className="tap"
          style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 12, height: 36, padding: "0 14px", color: C.textMuted, fontSize: 11, fontWeight: 700, cursor: "pointer", marginBottom: 10, alignSelf: "flex-start", display: "flex", alignItems: "center" }}>
          ← НАЗАД
        </button>
      )}
      <div style={{ flex: 1, overflowY: "auto", marginBottom: 16 }}>
        {steps[Math.min(step, 6)]}
      </div>
      <button onClick={next} disabled={!canNext} className="tap"
        style={{ width: "100%", background: canNext ? C.cyan : C.border, border: "none", borderRadius: 12, padding: 15, color: canNext ? "#000" : C.textLight, fontSize: 14, fontWeight: 700, cursor: canNext ? "pointer" : "default", letterSpacing: 1 }}>
        {step < 6 ? "ДАЛЕЕ  →" : "🚀 СТАРТ"}
      </button>
      <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 12 }}>
        {[0, 1, 2, 3, 4, 5, 6].map(s => (
          <div key={s} style={{ width: 6, height: 6, borderRadius: "50%", background: s === step ? C.cyan : C.border }} />
        ))}
      </div>
    </div>
  );
}
