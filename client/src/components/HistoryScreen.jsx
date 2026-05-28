import { useState, useMemo } from 'react';
import TriBg from './TriBg';

function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function monthKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function parseMonthKey(k) { const p = k.split("-"); return { y: +p[0], m: +p[1] - 1 }; }
function fmtMonth(m, y) {
  return new Date(y, m).toLocaleDateString("ru", { month: "long", year: "numeric" }).replace(" г.", "").toUpperCase();
}

export default function HistoryScreen({ C, allFoodLog, weightLog, profile, premium, fastCount, waterDays, streak }) {
  const now = new Date();
  const [mo, setMo] = useState(0);
  const target = new Date(now.getFullYear(), now.getMonth() + mo, 1);
  const ty = target.getFullYear(), tm = target.getMonth();
  const mk = monthKey(target);
  const dim = daysInMonth(ty, tm);

  const prevTarget = new Date(ty, tm - 1, 1);
  const prevMk = monthKey(prevTarget);

  const monthFood = useMemo(() => (Array.isArray(allFoodLog) ? allFoodLog : []).filter(f => f && f.date && f.date.startsWith(mk)), [allFoodLog, mk]);
  const prevFood = useMemo(() => (Array.isArray(allFoodLog) ? allFoodLog : []).filter(f => f && f.date && f.date.startsWith(prevMk)), [allFoodLog, prevMk]);

  const monthWeights = useMemo(() => (Array.isArray(weightLog) ? weightLog : []).filter(w => w && w.date && w.date.startsWith(mk)), [weightLog, mk]);
  const prevWeights = useMemo(() => (Array.isArray(weightLog) ? weightLog : []).filter(w => w && w.date && w.date.startsWith(prevMk)), [weightLog, prevMk]);

  const uniqueDays = new Set(monthFood.map(f => f.date));
  const daysTracked = uniqueDays.size;
  const prevUniqueDays = new Set(prevFood.map(f => f.date));
  const prevDaysTracked = prevUniqueDays.size;
  const dayDelta = prevDaysTracked > 0 ? daysTracked - prevDaysTracked : null;
  const pctDays = dim > 0 ? Math.round(daysTracked / dim * 100) : 0;

  const sortedDates = [...uniqueDays].sort();
  let maxStreakInMonth = 1, curStreak = 1;
  if (sortedDates.length > 1) {
    for (let i = 1; i < sortedDates.length; i++) {
      const prevDate = new Date(sortedDates[i - 1]);
      const currDate = new Date(sortedDates[i]);
      const diff = (currDate - prevDate) / 86400000;
      if (diff === 1) { curStreak++; maxStreakInMonth = Math.max(maxStreakInMonth, curStreak); }
      else curStreak = 1;
    }
  } else if (sortedDates.length === 1) maxStreakInMonth = 1;
  else maxStreakInMonth = 0;

  let monthCalSum = 0, monthCalCount = 0;
  monthFood.forEach(f => {
    if ((f.total_calories || 0) > 0) { monthCalSum += f.total_calories; monthCalCount++; }
  });
  const avgDailyCal = monthCalCount > 0 ? Math.round(monthCalSum / monthCalCount) : 0;
  const goalKcal = profile ? (profile.goalKcal || 2000) : 2000;
  const avgDeficit = avgDailyCal > 0 ? goalKcal - avgDailyCal : 0;

  const firstWeight = monthWeights.length > 0 ? monthWeights[0] : null;
  const lastWeight = monthWeights.length > 1 ? monthWeights[monthWeights.length - 1] : null;
  const weightChange = firstWeight && lastWeight ? lastWeight.weight - firstWeight.weight : null;
  const weightChangeAbs = weightChange !== null ? Math.abs(weightChange) : null;
  const isLoss = weightChange !== null ? weightChange < 0 : null;

  const totalFoodAll = Array.isArray(allFoodLog) ? allFoodLog.length : 0;
  const totalWeightAll = Array.isArray(weightLog) ? weightLog.length : 0;
  const totalPhotos = premium?.photoCount || 0;
  const totalFasts = fastCount || 0;
  const totalWater = waterDays || 0;
  const currentStreak = streak?.count || 0;

  const weeks = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const startDow = new Date(ty, tm, 1).getDay();
  const monthDays = Array.from({ length: dim }, (_, i) => {
    const d = String(i + 1).padStart(2, "0");
    const dateStr = mk + "-" + d;
    const hasFood = uniqueDays.has(dateStr);
    const isFuture = new Date(ty, tm, i + 1) > now;
    return { day: i + 1, dateStr, hasFood, isFuture };
  });

  const grid = [];
  let row = Array(startDow).fill(null);
  for (const md of monthDays) {
    row.push(md);
    if (row.length === 7) { grid.push(row); row = []; }
  }
  if (row.length > 0) { while (row.length < 7) row.push(null); grid.push(row); }

  const prevMonth = prevDaysTracked > 0;
  const canGoPrev = (() => {
    const oldest = Array.isArray(allFoodLog) && allFoodLog.length > 0
      ? allFoodLog.reduce((a, b) => (a.date < b.date) ? a : b)
      : null;
    if (!oldest) return false;
    return monthKey(prevTarget) >= oldest.date.slice(0, 7);
  })();

  const monthBadges = [];
  if (daysTracked >= dim * 0.9) monthBadges.push({ icon: "📆", name: "Каждый день", desc: "90%+ дней" });
  else if (daysTracked >= dim * 0.7) monthBadges.push({ icon: "🔥", name: "Регулярность", desc: "70%+ дней" });
  if (maxStreakInMonth >= 21) monthBadges.push({ icon: "🏆", name: "Мастер", desc: "серия 21 день" });
  else if (maxStreakInMonth >= 14) monthBadges.push({ icon: "⚡", name: "Дисциплина", desc: "серия 14 дней" });
  else if (maxStreakInMonth >= 7) monthBadges.push({ icon: "🔥", name: "Неделя", desc: "серия 7 дней" });
  if (avgDeficit > 0 && avgDeficit >= 300) monthBadges.push({ icon: "📉", name: "Дефицит", desc: avgDeficit + " ккал/день" });
  if (monthWeights.length >= 4) monthBadges.push({ icon: "⚖️", name: "Контроль", desc: monthWeights.length + " замеров" });
  if (monthBadges.length === 0 && daysTracked > 0) monthBadges.push({ icon: "👟", name: "Старт", desc: "первые шаги" });

  return (
    <div className="screen-enter" style={{ padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 110, marginBottom: 8, overflow: "hidden", borderRadius: "0 0 20px 20px" }}>
        <TriBg C={C} opacity={0.8} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to bottom, transparent 50%, " + C.bg + ")" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "38px 0 0", zIndex: 2 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 3, marginBottom: 4 }}>ЭЛЛЕС / ИСТОРИЯ</div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.text }}>ОТЧЁТ</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: "8px 10px", marginBottom: 10 }}>
        <button onClick={() => setMo(m => m - 1)} disabled={!canGoPrev} className="tap"
          style={{ background: canGoPrev ? C.bgAlt : "transparent", border: "1px solid " + C.border, borderRadius: 6, padding: "6px 10px", color: canGoPrev ? C.text : C.textLight, cursor: canGoPrev ? "pointer" : "default", fontSize: 13, fontWeight: 700, opacity: canGoPrev ? 1 : 0.3 }}>◀</button>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, letterSpacing: 2 }}>{fmtMonth(tm, ty)}</div>
        <button onClick={() => setMo(m => Math.min(m + 1, 0))} disabled={mo >= 0} className="tap"
          style={{ background: mo < 0 ? C.bgAlt : "transparent", border: "1px solid " + C.border, borderRadius: 6, padding: "6px 10px", color: mo < 0 ? C.text : C.textLight, cursor: mo < 0 ? "pointer" : "default", fontSize: 13, fontWeight: 700, opacity: mo < 0 ? 1 : 0.3 }}>▶</button>
      </div>

      <div style={{ background: "linear-gradient(135deg," + C.cosmicPale + "," + C.cyanPale + ")", border: "1px solid " + C.cosmicDim, borderRadius: 14, padding: "18px 16px", marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2 }}>ДНЕЙ ТРЕКИНГА</div>
            <div style={{ fontSize: 32, fontWeight: 700, color: C.text, letterSpacing: 1, marginTop: 2 }}>{daysTracked}<span style={{ fontSize: 14, color: C.textMuted, fontWeight: 400 }}>/{dim}</span></div>
            {dayDelta !== null && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: dayDelta >= 0 ? C.success : C.danger, marginTop: 2 }}>
              {dayDelta >= 0 ? "▲" : "▼"} {Math.abs(dayDelta)} {prevMonth ? "к прошлому" : ""}
            </div>}
          </div>
          <div style={{ fontSize: 24, opacity: 0.6 }}>📊</div>
        </div>
        <div style={{ background: C.bgAlt + "80", borderRadius: 4, height: 6, overflow: "hidden" }}>
          <div style={{ height: "100%", background: pctDays >= 80 ? C.success : pctDays >= 50 ? C.warn : C.cyan, borderRadius: 4, width: pctDays + "%", transition: "width .6s" }} />
        </div>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, marginTop: 4 }}>{pctDays}% дней</div>
      </div>

      {daysTracked > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
          {[
            { l: "ВЕС ЗА МЕСЯЦ", v: weightChange !== null ? (isLoss ? "-" : "+") + weightChangeAbs.toFixed(1) + " кг" : "—", sub: weightChange !== null ? (firstWeight ? firstWeight.weight.toFixed(1) : "") + " → " + (lastWeight ? lastWeight.weight.toFixed(1) : "") : "нет данных", c: isLoss ? C.success : weightChange !== null ? C.warn : C.textMuted },
            { l: "ДЕФИЦИТ/ДЕНЬ", v: avgDeficit > 0 ? avgDeficit + " ккал" : avgDailyCal > 0 ? "0 ккал" : "—", sub: avgDailyCal > 0 ? "сред. " + avgDailyCal + " ккал" : "нет данных", c: avgDeficit > 0 ? C.success : avgDailyCal > 0 ? C.textLight : C.textMuted },
            { l: "МАКС. СЕРИЯ", v: maxStreakInMonth > 0 ? maxStreakInMonth + " дн" : "—", sub: "подряд", c: maxStreakInMonth >= 14 ? C.cosmic : maxStreakInMonth >= 7 ? C.cyan : C.textMuted },
            { l: "ЗАМЕРОВ ВЕСА", v: monthWeights.length > 0 ? monthWeights.length + "" : "—", sub: "за " + fmtMonth(tm, ty).toLowerCase(), c: monthWeights.length >= 4 ? C.success : monthWeights.length > 0 ? C.cyan : C.textMuted },
          ].map(s => (
            <div key={s.l} style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: "12px" }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1, marginBottom: 4 }}>{s.l}</div>
              <div style={{ fontSize: s.v.length > 8 ? 14 : 20, fontWeight: 700, color: s.c }}>{s.v}</div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight, marginTop: 2 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {daysTracked > 0 && monthBadges.length > 0 && (
        <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 10 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 8 }}>ДОСТИЖЕНИЯ / {fmtMonth(tm, ty)}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {monthBadges.map(b => (
              <div key={b.name} style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "6px 10px", display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 14 }}>{b.icon}</span>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.text }}>{b.name}</div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted }}>{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {daysTracked > 0 && (
        <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 10 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>КАЛЕНДАРЬ / {fmtMonth(tm, ty)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2 }}>
            {weeks.map(w => <div key={w} style={{ textAlign: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, paddingBottom: 4 }}>{w}</div>)}
            {grid.flat().map((cell, i) => {
              if (!cell) return <div key={i} />;
              const lvl = cell.isFuture ? 0 : cell.hasFood ? (1 + Math.floor(Math.random() * 2)) : 1;
              const colors = [C.bgAlt, C.cyan + "25", C.cyan + "55", C.cyan + "85"];
              return (
                <div key={i} style={{
                  aspectRatio: "1", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center",
                  background: cell.isFuture ? "transparent" : colors[lvl],
                  opacity: cell.isFuture ? 0.15 : 1,
                }}>
                  <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: cell.isFuture ? C.textLight : lvl >= 3 ? "#fff" : C.text, fontWeight: lvl >= 2 ? 700 : 400 }}>{cell.day}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 8, justifyContent: "center" }}>
            {[{ l: "нет", c: C.bgAlt }, { l: "есть записи", c: C.cyan + "45" }, { l: "активно", c: C.cyan + "85" }].map(s => (
              <div key={s.l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: s.c }} />
                <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted }}>{s.l}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 10 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 8 }}>ЗА ВСЁ ВРЕМЯ</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 6 }}>
          {[
            { n: "📝", v: totalFoodAll, l: "Записей" },
            { n: "⚖️", v: totalWeightAll, l: "Замеров" },
            { n: "💧", v: totalWater, l: "Вода" },
            { n: "🌙", v: totalFasts, l: "Голоданий" },
            { n: "📸", v: totalPhotos, l: "Фото" },
            { n: "🔥", v: currentStreak, l: "Серия" },
          ].map(s => (
            <div key={s.l} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 12, marginBottom: 2 }}>{s.n}</div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: C.text }}>{s.v}</div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textLight }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {daysTracked === 0 && (
        <div style={{ textAlign: "center", padding: "40px 0", color: C.textLight }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, letterSpacing: 1 }}>Нет данных за этот месяц</div>
        </div>
      )}
    </div>
  );
}
