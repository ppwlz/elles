import { useState, useEffect } from 'react';
import TriBg from './TriBg';
import Ring from './Ring';
import WaterTracker from './WaterTracker';
import FastingWidget from './FastingWidget';
import EllesAvatar from './Avatar';
import HealthWidget from './HealthWidget';
import { AddFoodModal, EditFoodModal } from './FoodModals';
import { getStreakStatus, getGreeting, fmtTime } from '../utils';
import { DAILY_TIPS, MEALS } from '../constants';

const TIP_ICONS = { lose: "🔥", gain: "💪", maintain: "⚡", health: "🌿", energy: "🧠" };

export default function HomeScreen({ C, onNav, foodLog, allFoodLog, fast, onFastOpen, streak, water, onAddWater, onRemoveWater, profile, macros, goalKcal, onAddFood, onDeleteFood, onUpdateFood, photoCount, premium, favorites, onToggleFav, healthState, healthSteps, healthCalories, healthPulse, healthRestHr, healthError, onConnectHealth }) {
  const [fastTick, setFastTick] = useState(0);
  useEffect(() => {
    if (!fast) return;
    const id = setInterval(() => setFastTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [fast]);

  let totalKcal = 0, prot = 0, fats = 0, carbsVal = 0;
  for (let i = 0; i < foodLog.length; i++) {
    totalKcal += foodLog[i].total_calories || 0;
    prot += foodLog[i].protein || 0;
    fats += foodLog[i].fat || 0;
    carbsVal += foodLog[i].carbs || 0;
  }

  const streakStatus = getStreakStatus(streak ? streak.count : 0);
  const greeting = getGreeting(profile);
  const goal = profile?.goal || "maintain";
  const goalTips = DAILY_TIPS[goal] || DAILY_TIPS.maintain;
  const tipIcon = TIP_ICONS[goal] || "⚡";
  const [randomTip, setRandomTip] = useState("");
  useEffect(() => {
    setRandomTip(goalTips[Math.floor(Math.random() * goalTips.length)]);
  }, [goal]);

  const MEAL_ICONS = { "Завтрак": "☀️", "Обед": "🍗", "Ужин": "🍲", "Перекус": "🍏" };
  const [foodModal, setFoodModal] = useState(null);
  const [foodEditItem, setFoodEditItem] = useState(null);
  const favItems = Array.isArray(favorites) ? favorites : [];
  const isFav = name => favItems.some(f => f.name === name);

  const fastElapsed = fast ? Math.floor((Date.now() - fast.startTime) / 1000) : 0;
  const fastRemaining = fast ? Math.max(fast.protocol.fast * 3600 - fastElapsed, 0) : 0;

  return (
    <div className="screen-enter" style={{ padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 110, marginBottom: 8, overflow: "hidden", borderRadius: "0 0 20px 20px" }}>
        <TriBg C={C} opacity={1} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to bottom, transparent 60%, " + C.bg + ")" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "32px 0 0", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <EllesAvatar C={C} size={44} />
            <div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 3, marginBottom: 2 }}>ЭЛЛЕС / ГЛАВНАЯ</div>
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1, color: C.text, lineHeight: 1.1 }}>{greeting.greet}</div>
              <div style={{ fontSize: 9, color: C.cyan, fontWeight: 700, letterSpacing: 2, marginTop: 3 }}>
                {new Date().toLocaleDateString("ru", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {(streak?.count || 0) > 0 && (
              <div style={{ textAlign: "right", background: C.surface + "aa", borderRadius: 8, padding: "4px 10px", border: "1px solid " + C.border }}>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted }}>СЕРИЯ</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: streakStatus.color || C.cosmicLight }}>{streak ? streak.count : 0}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ background: C.surface, borderRadius: 16, padding: "18px 16px", marginBottom: 8, border: "1px solid " + C.border, boxShadow: "0 2px 12px " + C.bgAlt + "80" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
          <Ring C={C} value={totalKcal} max={goalKcal} size={130} color={totalKcal > goalKcal ? C.danger : totalKcal > goalKcal * 0.8 ? C.warn : C.cyan}
            label="КАЛОРИИ"
            center={<div style={{ textAlign: "center" }}><div style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{totalKcal}</div><div style={{ fontSize: 8, color: C.textMuted }}>/ {goalKcal} ккал</div></div>} />
        </div>
        <div style={{ fontSize: 11, color: C.textMuted, lineHeight: 1.4, textAlign: "center" }}>
          {totalKcal === 0 ? "✨ Запиши еду — система рассчитает дефицит" : totalKcal < goalKcal ? "📉 Дефицит " + (goalKcal - totalKcal) + " ккал — отличный темп" : "⚠️ Лимит +" + (totalKcal - goalKcal) + " ккал — добавь активности"}
        </div>
      </div>

      <div style={{ background: C.surface, borderRadius: 12, padding: "12px 16px", marginBottom: 8, border: "1px solid " + C.border }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>МАКРОНУТРИЕНТЫ</div>
        {[
          { label: "ПРОТЕИН", val: Math.round(prot), target: macros.protein, grad: "linear-gradient(90deg," + C.cyan + "," + C.cosmicLight + ")" },
          { label: "ЖИРЫ", val: Math.round(fats), target: macros.fat, grad: "linear-gradient(90deg," + C.warn + "," + C.gold + ")" },
          { label: "УГЛЕВОДЫ", val: Math.round(carbsVal), target: macros.carbs, grad: "linear-gradient(90deg," + C.silverBright + "," + C.cosmicLight + ")" },
        ].map((m, i) => {
          const w = m.target > 0 ? Math.min(m.val / m.target * 100, 100) : 0;
          return (
            <div key={m.label} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: i < 2 ? 8 : 0 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.text, width: 70, fontWeight: 600, letterSpacing: 1 }}>{m.label}</div>
              <div style={{ flex: 1, background: C.bgAlt, borderRadius: 5, height: 10, overflow: "hidden", position: "relative" }}>
                <div style={{ height: "100%", background: m.grad, borderRadius: 5, width: w + "%", transition: "width .8s", opacity: 0.85 }} />
              </div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.text, width: 52, textAlign: "right", fontWeight: 700 }}>{m.val}<span style={{ color: C.textMuted, fontWeight: 400 }}>/{m.target}</span></div>
            </div>
          );
        })}
        <div style={{ borderTop: "1px solid " + C.border, marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between", fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>
          <span>Калории: {totalKcal}/{goalKcal}</span>
          <span>{Math.round(prot) + Math.round(fats) + Math.round(carbsVal) > 0 ? Math.round((prot / macros.protein + fats / macros.fat + carbsVal / macros.carbs) / 3 * 100) : 0}% макро</span>
        </div>
      </div>

      {favItems.length > 0 && (
        <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: 10, marginBottom: 8 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 6 }}>ИЗБРАННОЕ</div>
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
            {favItems.map((f, i) => (
              <button key={i} onClick={() => { onAddFood({ ...f, source: "favorite" }); }} className="tap"
                style={{ flexShrink: 0, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 8, padding: "6px 10px", cursor: "pointer", whiteSpace: "nowrap" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.cosmic }}>{f.name}</div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{f.total_calories} ккал</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {MEALS.map(meal => {
        const items = foodLog.filter(f => f.meal === meal);
        let mk = 0;
        items.forEach(f => mk += f.total_calories || 0);
        return (
          <div key={meal} style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}><span style={{ marginRight: 6 }}>{MEAL_ICONS[meal] || "🍽️"}</span>{meal}</div>
              <button onClick={() => setFoodModal(meal)} className="tap"
                style={{ background: "linear-gradient(135deg," + C.cyan + "," + C.cosmicLight + ")", border: "none", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 8px " + C.cyan + "40" }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: "#000", lineHeight: 1 }}>+</span>
              </button>
            </div>
            {items.length > 0 && (
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.cyan, textAlign: "right", marginBottom: 6 }}>{mk} ккал</div>
            )}
            {items.length === 0 ? (
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textLight, textAlign: "center", padding: "12px 0" }}>-- пусто --</div>
            ) : (
              items.map((item, i) => (
                <div key={item._id || i} onClick={() => setFoodEditItem(item)}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: i > 0 ? "1px solid " + C.border : "none", cursor: "pointer" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{item.name}</div>
                    <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{item.time} / {item.estimated_weight_g}г</div>
                  </div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: C.cyan }}>{item.total_calories}</div>
                  <button onClick={e => { e.stopPropagation(); onToggleFav(item); }} className="tap"
                    style={{ background: "none", border: "none", fontSize: 14, cursor: "pointer", marginLeft: 8, color: isFav(item.name) ? C.gold : C.textLight }}>
                    {isFav(item.name) ? "★" : "☆"}
                  </button>
                </div>
              ))
            )}
          </div>
        );
      })}

      {foodModal && <AddFoodModal C={C} meal={foodModal} onAdd={onAddFood} onClose={() => setFoodModal(null)} photoCount={photoCount} premium={premium} />}
      {foodEditItem && <EditFoodModal C={C} item={foodEditItem} onSave={onUpdateFood} onDelete={onDeleteFood} onClose={() => setFoodEditItem(null)} />}

      <div style={{ marginBottom: 8 }}><WaterTracker C={C} water={water} onAdd={onAddWater} onRemove={onRemoveWater} /></div>
      <div style={{ marginBottom: 8 }}><FastingWidget C={C} fast={fast} onOpen={onFastOpen} /></div>
      <div style={{ marginBottom: 8 }}><HealthWidget C={C} state={healthState} steps={healthSteps} calories={healthCalories} pulse={healthPulse} restHr={healthRestHr} error={healthError} onConnect={onConnectHealth} /></div>

      <div style={{ background: "linear-gradient(135deg," + C.cosmicPale + "," + C.cyanPale + ")", border: "1px solid " + C.cosmicDim, borderRadius: 10, padding: "10px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ fontSize: 18, width: 28, textAlign: "center", flexShrink: 0 }}>{tipIcon}</div>
        <div style={{ fontSize: 11, color: C.text, lineHeight: 1.4, fontWeight: 500 }}>{randomTip}</div>
      </div>

      <div style={{ background: C.surface, borderRadius: 12, padding: 14, marginBottom: 8, border: "1px solid " + C.border }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.cosmic, letterSpacing: 2, marginBottom: 8 }}>ЭЛЛЕС / РЕКОМЕНДАЦИИ</div>
        <div style={{ fontSize: 11, color: C.text, lineHeight: 1.6 }}>
          {(() => {
            const tips = [];
            if (totalKcal === 0 && !fast) tips.push("🍽️ Начни день — добавь первый приём пищи");
            if (totalKcal > 0 && totalKcal < goalKcal * 0.5) tips.push("📈 Ты набрал(а) только " + Math.round(totalKcal / goalKcal * 100) + "% калорий. Пора поесть!");
            if (totalKcal > goalKcal * 0.85 && totalKcal < goalKcal) tips.push("🎯 Отлично! Почти набрал(а) норму. Осталось " + (goalKcal - totalKcal) + " ккал");
            if (totalKcal > goalKcal) tips.push("⚠️ Лимит превышен на " + (totalKcal - goalKcal) + " ккал — добавь активности");
            if (fast && fastRemaining > 0) tips.push("⏱️ Голодание активно. Осталось " + fmtTime(fastRemaining));
            if (fast && fastRemaining === 0) tips.push("✅ Окно питания открыто! Самое время поесть");
            if (!water || (water.ml || 0) < 1000) tips.push("💧 Выпей воды — всего " + ((water?.ml || 0)) + " мл из 2000");
            if ((streak?.count || 0) > 0 && (streak?.count || 0) % 7 === 0) tips.push("🏆 Серия " + streak.count + " дней! Ты в ритме!");
            if (tips.length === 0) tips.push("✨ Всё идёт по плану. Отличная работа!");
            return tips.slice(0, 2).map((t, i) => <div key={i} style={{ marginBottom: i < tips.length - 1 ? 6 : 0 }}>{t}</div>);
          })()}
        </div>
      </div>


    </div>
  );
}
