import { useState, useMemo, useRef, useEffect } from 'react';
import TriBg from './TriBg';
import { todayKey, daysAgo } from '../utils';

function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function monthKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
function prevMonthKey(k) {
  const p = k.split("-");
  let m = +p[1] - 1, y = +p[0];
  if (m < 0) { m = 11; y--; }
  return y + "-" + String(m + 1).padStart(2, "0");
}
function fmtMonth(m, y) {
  return new Date(y, m).toLocaleDateString("ru", { month: "long", year: "numeric" }).replace(" г.", "").toUpperCase();
}

export default function ProgressScreen({ C, profile, weightLog, onSaveWeight, allFoodLog, streak, goalKcal, fastCount, waterDays, badges, onBadges, premium }) {
  const safeStreak = streak && typeof streak.count === "number" ? streak : { count: 0, lastCompleted: null };
  const todayStr = todayKey();
  const todayEntry = weightLog.find(e => e.date === todayStr);
  const lastEntry = weightLog.length > 0 ? weightLog[weightLog.length - 1] : null;
  const initWeight = profile ? parseFloat(profile.weight) : 0;
  const [inputWeight, setInputWeight] = useState(todayEntry ? String(todayEntry.weight) : lastEntry ? String(lastEntry.weight) : String(initWeight));
  const [saved, setSaved] = useState(false);
  const currentWeight = lastEntry ? lastEntry.weight : initWeight;
  const goalWeight = parseFloat(profile ? profile.goalWeight : 0);
  const startWeight = weightLog.length > 0 ? weightLog[0].weight : initWeight;
  const totalLost = Math.max(0, startWeight - currentWeight);
  const toGoal = Math.max(0, currentWeight - goalWeight);
  const startWeightChange = startWeight - currentWeight;
  const [expandedMk, setExpandedMk] = useState(null);
  const now = new Date();
  const curMk = monthKey(now);

  let pace = 0;
  if (weightLog.length >= 2) {
    const f = weightLog[0], l = weightLog[weightLog.length - 1];
    const d = (new Date(l.date) - new Date(f.date)) / 86400000;
    if (d > 0) pace = (f.weight - l.weight) / (d / 7);
  }

  const saveW = () => {
    if (!inputWeight) return;
    onSaveWeight(inputWeight);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const chartEntries = weightLog.slice(-14);
  const chartData = chartEntries.length > 0 ? chartEntries : [{ date: todayStr, weight: initWeight }];
  const chartW = 320, chartH = 120, padX = 40, padY = 18, plotW = chartW - padX * 2, plotH = chartH - padY * 2;
  const ws = chartData.map(e => e.weight);
  const maxW = Math.max(...ws.concat([goalWeight || 0])) + 1;
  const minW = Math.min(...ws.concat([goalWeight || 0])) - 1;
  const rangeW = maxW - minW || 1;
  const toX = i => padX + (chartData.length > 1 ? i / (chartData.length - 1) * plotW : plotW / 2);
  const toY = w => padY + plotH - (w - minW) / rangeW * plotH;
  const linePath = chartData.map((e, i) => (i === 0 ? "M" : "L") + " " + toX(i) + " " + toY(e.weight)).join(" ");
  const goalY = goalWeight ? toY(goalWeight) : null;
  const areaPath = chartData.length > 1 ? linePath.replace("L", "Q") + " L " + toX(chartData.length - 1) + " " + (padY + plotH) + " L " + toX(0) + " " + (padY + plotH) + " Z" : "";

  const weekAgo = daysAgo(7);
  const weekFood = Array.isArray(allFoodLog) ? allFoodLog.filter(f => f && f.date >= weekAgo) : [];
  let weekKcal = 0;
  weekFood.forEach(f => weekKcal += f.total_calories || 0);
  const hasWeekData = weekFood.some(f => (f.total_calories || 0) > 0);
  const avgActual = weekFood.length > 0 ? Math.round(weekKcal / 7) : 0;
  const avgDeficit = hasWeekData && goalKcal > 0 ? Math.round(goalKcal - avgActual) : null;
  const daysOnTarget = weekFood.length > 0 ? (() => {
    const days = new Set();
    weekFood.forEach(f => days.add(f.date));
    let onTarget = 0;
    days.forEach(d => {
      const dk = weekFood.filter(f => f.date === d);
      let dkKcal = 0;
      dk.forEach(f => dkKcal += f.total_calories || 0);
      if (dkKcal > 0 && dkKcal <= goalKcal) onTarget++;
    });
    return onTarget;
  })() : 0;

  const weightPct = goalWeight > 0 ? Math.min(Math.max((startWeight - currentWeight) / (startWeight - goalWeight) * 100, 0), 100) : 0;

  const BADGES = [
    { id: "first", icon: "👟", name: "Первый шаг", desc: "Записал первую еду", check: s => s.totalMeals >= 1 },
    { id: "week", icon: "🔥", name: "Неделя", desc: "7 дней серия", check: s => s.streak >= 7 },
    { id: "twoweeks", icon: "⚡", name: "Две недели", desc: "14 дней серия", check: s => s.streak >= 14 },
    { id: "master", icon: "🏆", name: "Мастер", desc: "21 день серия", check: s => s.streak >= 21 },
    { id: "hydration", icon: "💧", name: "Гидратация", desc: "Норма воды 5 дней", check: s => s.waterDays >= 5 },
    { id: "faster", icon: "🌙", name: "Постящийся", desc: "Голодание 5 раз", check: s => s.fastCount >= 5 },
    { id: "halfway", icon: "🎯", name: "Половина пути", desc: "50% до цели", check: s => s.weightProgress >= 50 },
    { id: "finish", icon: "🎉", name: "Финиш", desc: "Достиг цели", check: s => s.weightProgress >= 100 },
    { id: "photo", icon: "📸", name: "Фотограф", desc: "Фото 3 раза", check: s => s.photoCount >= 3 },
  ];
  const savedBadges = Array.isArray(badges) ? badges.slice() : [];
  const totalMeals = Array.isArray(allFoodLog) ? allFoodLog.length : 0;
  const fc = fastCount || 0;
  const wd = waterDays || 0;
  let wp = 0;
  if (startWeight > 0 && goalWeight > 0 && currentWeight > 0) {
    const totalLoss2 = Math.abs(startWeight - goalWeight);
    const currentLoss2 = Math.abs(startWeight - currentWeight);
    wp = totalLoss2 > 0 ? Math.min(Math.round(currentLoss2 / totalLoss2 * 100), 100) : 0;
  }
  const photoCount = premium?.photoCount || 0;
  const stats = { totalMeals, streak: safeStreak.count, waterDays: wd, fastCount: fc, weightProgress: wp, photoCount };
  const newUnlocks = [];
  BADGES.forEach(b => {
    if (b.check(stats) && savedBadges.indexOf(b.id) === -1) {
      newUnlocks.push(b.id);
      savedBadges.push(b.id);
    }
  });
  if (newUnlocks.length > 0 && onBadges) onBadges(savedBadges);
  const unlockBadge = BADGES.find(b => newUnlocks.indexOf(b.id) !== -1);

  const months = useMemo(() => {
    const mkSet = new Set();
    if (Array.isArray(allFoodLog)) allFoodLog.forEach(f => { if (f?.date) mkSet.add(f.date.slice(0, 7)); });
    if (Array.isArray(weightLog)) weightLog.forEach(w => { if (w?.date) mkSet.add(w.date.slice(0, 7)); });
    const sorted = [...mkSet].sort().reverse();
    if (!sorted.includes(curMk)) sorted.unshift(curMk);
    return sorted;
  }, [allFoodLog, weightLog]);

  const activeMk = expandedMk !== null ? expandedMk : null;

  function getMonthData(mk) {
    const p = mk.split("-");
    const y = +p[0], m = +p[1] - 1;
    const dim = daysInMonth(y, m);
    const monthFood = (Array.isArray(allFoodLog) ? allFoodLog : []).filter(f => f && f.date && f.date.startsWith(mk));
    const monthWeights = (Array.isArray(weightLog) ? weightLog : []).filter(w => w && w.date && w.date.startsWith(mk));
    const uniqueDays = new Set(monthFood.map(f => f.date));
    const daysTracked = uniqueDays.size;
    const pctDays = dim > 0 ? Math.round(daysTracked / dim * 100) : 0;

    const sortedDates = [...uniqueDays].sort();
    let maxStreak = 1, cs = 1;
    if (sortedDates.length > 1) {
      for (let i = 1; i < sortedDates.length; i++) {
        const diff = (new Date(sortedDates[i]) - new Date(sortedDates[i - 1])) / 86400000;
        if (diff === 1) { cs++; maxStreak = Math.max(maxStreak, cs); }
        else cs = 1;
      }
    } else if (sortedDates.length === 0) maxStreak = 0;

    let calSum = 0, calCount = 0;
    monthFood.forEach(f => { if ((f.total_calories || 0) > 0) { calSum += f.total_calories; calCount++; } });
    const avgDaily = calCount > 0 ? Math.round(calSum / calCount) : 0;
    const gk = profile ? (profile.goalKcal || 2000) : 2000;
    const deficit = avgDaily > 0 ? gk - avgDaily : 0;

    const fw = monthWeights.length > 0 ? monthWeights[0] : null;
    const lw = monthWeights.length > 1 ? monthWeights[monthWeights.length - 1] : null;
    const wc = fw && lw ? lw.weight - fw.weight : null;
    const wcAbs = wc !== null ? Math.abs(wc) : null;
    const loss = wc !== null ? wc < 0 : null;

    const startDow = new Date(y, m, 1).getDay();
    const monthDays = Array.from({ length: dim }, (_, i) => {
      const d = String(i + 1).padStart(2, "0");
      const dateStr = mk + "-" + d;
      const hasFood = uniqueDays.has(dateStr);
      const isFuture = new Date(y, m, i + 1) > now;
      const hasWeight = monthWeights.some(w => w.date === dateStr);
      let level = 0;
      if (!isFuture) {
        if (hasFood && hasWeight) level = 3;
        else if (hasFood) level = 2;
        else if (hasWeight) level = 1;
      }
      return { day: i + 1, level, isFuture };
    });
    const rows = [];
    let row = Array(startDow).fill(null);
    for (const md of monthDays) { row.push(md); if (row.length === 7) { rows.push(row); row = []; } }
    if (row.length > 0) { while (row.length < 7) row.push(null); rows.push(row); }

    const mBadges = [];
    if (daysTracked >= dim * 0.9) mBadges.push({ icon: "📆", name: "Каждый день" });
    else if (daysTracked >= dim * 0.7) mBadges.push({ icon: "🔥", name: "Регулярность" });
    if (maxStreak >= 21) mBadges.push({ icon: "🏆", name: "Мастер" });
    else if (maxStreak >= 14) mBadges.push({ icon: "⚡", name: "Дисциплина" });
    else if (maxStreak >= 7) mBadges.push({ icon: "🔥", name: "Неделя" });
    if (deficit > 0 && deficit >= 300) mBadges.push({ icon: "📉", name: "Дефицит" });
    if (monthWeights.length >= 4) mBadges.push({ icon: "⚖️", name: "Контроль" });
    if (mBadges.length === 0 && daysTracked > 0) mBadges.push({ icon: "👟", name: "Старт" });

    const wChart = monthWeights.length >= 2 ? monthWeights : null;
    let wLinePath = "", wMinW = 0, wMaxW = 0, wRange = 1;
    if (wChart) {
      const wws = wChart.map(e => e.weight);
      wMinW = Math.min(...wws) - 0.5;
      wMaxW = Math.max(...wws) + 0.5;
      wRange = wMaxW - wMinW || 1;
      const ww = 200, wh = 50, wpX = 10, wpY = 5, wPlotW = ww - wpX * 2, wPlotH = wh - wpY * 2;
      const wToX = i => wpX + (wChart.length > 1 ? i / (wChart.length - 1) * wPlotW : wPlotW / 2);
      const wToY = w => wpY + wPlotH - (w - wMinW) / wRange * wPlotH;
      wLinePath = wChart.map((e, i) => (i === 0 ? "M" : "L") + " " + wToX(i) + " " + wToY(e.weight)).join(" ");
    }

    return { dim, daysTracked, pctDays, maxStreak, avgDaily, deficit, wc, wcAbs, loss, rows, mBadges, mk, monthWeights, monthFood, wChart, wLinePath, wMinW, wMaxW, isCurrent: mk === curMk };
  }

  return (
    <div className="screen-enter" style={{ padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 110, marginBottom: 8, overflow: "hidden", borderRadius: "0 0 20px 20px" }}>
        <TriBg C={C} opacity={0.8} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to bottom, transparent 50%, " + C.bg + ")" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "38px 16px 0", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 3, marginBottom: 4 }}>ЭЛЛЕС / ПРОГРЕСС</div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.text }}>ПРОГРЕСС</div>
          </div>
          <button onClick={() => {
            const txt = "Я уже сбросил " + Math.max(0, startWeightChange).toFixed(1) + " кг с Эллес! 🔥";
            if (navigator.share) navigator.share({ title: "Мой прогресс", text: txt }).catch(() => {});
            else navigator.clipboard.writeText(txt).catch(() => {});
          }} className="tap"
            style={{ background: C.surface + "aa", border: "1px solid " + C.border, borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontSize: 13 }}>📤</button>
        </div>
      </div>

      <div style={{ background: "linear-gradient(135deg," + C.cosmicPale + "," + C.surface + ")", border: "1px solid " + C.cosmicDim, borderRadius: 16, padding: "14px", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ position: "relative", width: 72, height: 72, flexShrink: 0 }}>
            <svg width="72" height="72" viewBox="0 0 72 72">
              <circle cx="36" cy="36" r="32" fill="none" stroke={C.bgAlt} strokeWidth="4" />
              <circle cx="36" cy="36" r="32" fill="none" stroke={C.cyan} strokeWidth="4" strokeDasharray={2 * Math.PI * 32} strokeDashoffset={2 * Math.PI * 32 * (1 - weightPct / 100)} strokeLinecap="round" transform="rotate(-90,36,36)" style={{ transition: "stroke-dashoffset .8s" }} />
              <text x="36" y="32" textAnchor="middle" fontFamily="'Share Tech Mono',monospace" fontSize="18" fontWeight="700" fill={C.text}>{currentWeight.toFixed(1)}</text>
              <text x="36" y="47" textAnchor="middle" fontFamily="'Share Tech Mono',monospace" fontSize="7" fill={C.textMuted}>кг</text>
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>ВЕС СЕГОДНЯ</div>
              {startWeightChange > 0.05 && (
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, fontWeight: 700, color: C.success }}>▼ {startWeightChange.toFixed(1)} кг</div>
              )}
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 4 }}>
              <input type="number" step="0.1" value={inputWeight} onChange={e => setInputWeight(e.target.value)}
                style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 6, padding: "7px 10px", fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: C.text, outline: "none", textAlign: "center", minWidth: 0 }} />
              <button onClick={saveW} className="tap"
                style={{ background: saved ? C.success : C.cyan, border: "none", borderRadius: 6, padding: "7px 14px", color: "#000", fontWeight: 700, fontSize: 11, cursor: "pointer", whiteSpace: "nowrap" }}>
                {saved ? "OK" : "СОХР"}
              </button>
            </div>
            <div style={{ height: 3, background: C.bgAlt, borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", background: "linear-gradient(90deg," + C.cyan + "," + C.success + ")", borderRadius: 2, width: weightPct + "%", transition: "width .8s" }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 10 }}>
        {[
          { l: "ПОТЕРЯНО", v: totalLost.toFixed(1), u: "кг", c: totalLost > 0 ? C.success : C.textMuted },
          { l: "ТЕМП", v: pace > 0 ? pace.toFixed(2) : "—", u: pace > 0 ? "кг/нед" : "", c: pace > 0 ? C.cyan : C.textMuted },
          { l: "ДО ЦЕЛИ", v: toGoal.toFixed(1), u: "кг", c: toGoal > 0 ? C.warn : C.textLight },
          { l: "СЕРИЯ", v: safeStreak.count + "", u: "дн", c: safeStreak.count >= 7 ? C.cosmic : C.text },
        ].map(s => (
          <div key={s.l} style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: "9px", textAlign: "center" }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted, letterSpacing: 1, marginBottom: 2 }}>{s.l}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: s.c }}>{s.v}<span style={{ fontSize: 8, color: C.textMuted, fontWeight: 400 }}> {s.u}</span></div>
          </div>
        ))}
      </div>

      <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 14, padding: 14, marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2 }}>ДИНАМИКА ВЕСА</div>
          {pace > 0 && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textLight }}>ETA: {etaStr}</div>}
        </div>
        <svg viewBox={"0 0 " + chartW + " " + chartH} style={{ width: "100%", height: "auto" }}>
          {[0, 0.25, 0.5, 0.75, 1].map(pct => (
            <line key={pct} x1={padX} y1={padY + plotH * pct} x2={chartW - padX} y2={padY + plotH * pct} stroke={C.border} strokeWidth=".5" />
          ))}
          {goalY && goalWeight > 0 && <line x1={padX} y1={goalY} x2={chartW - padX} y2={goalY} stroke={C.success} strokeWidth="1" strokeDasharray="4 3" opacity=".6" />}
          {chartData.length > 1 && areaPath && <path d={areaPath} fill={"url(#wg)"} opacity="0.25" />}
          {chartData.length > 1 && (
            <>
              {[minW, (minW + maxW) / 2, maxW].map((w, i) => (
                <text key={i} x={padX - 5} y={toY(w) + 3} textAnchor="end" fontFamily="'Share Tech Mono',monospace" fontSize="7" fill={C.textMuted}>{w.toFixed(1)}</text>
              ))}
              <path d={linePath} fill="none" stroke={C.cyan} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              {chartData.map((entry, i) => {
                const isLast = i === chartData.length - 1;
                return (
                  <g key={i}>
                    <circle cx={toX(i)} cy={toY(entry.weight)} r={isLast ? 4 : 2.5} fill={isLast ? C.cyan : C.surface} stroke={C.cyan} strokeWidth={isLast ? 2 : 1.5} />
                    {isLast && <text x={toX(i)} y={toY(entry.weight) - 8} textAnchor="middle" fontFamily="'Share Tech Mono',monospace" fontSize="8" fontWeight="700" fill={C.cyan}>{entry.weight}</text>}
                    <text x={toX(i)} y={chartH - 5} textAnchor="middle" fontFamily="'Share Tech Mono',monospace" fontSize="6" fill={C.textLight}>{entry.date?.slice(5)}</text>
                  </g>
                );
              })}
              {goalY && goalWeight > 0 && <text x={chartW - padX + 3} y={goalY + 3} fontFamily="'Share Tech Mono',monospace" fontSize="7" fill={C.success} fontWeight="700">ЦЕЛЬ</text>}
            </>
          )}
          <defs>
            <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.cyan} stopOpacity="0.4" />
              <stop offset="100%" stopColor={C.cyan} stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 10 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>КАЛЕНДАРЬ АКТИВНОСТИ</div>
        {(() => {
          const ty = now.getFullYear(), tm = now.getMonth();
          const dim = daysInMonth(ty, tm);
          const weeks = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
          const startDow = new Date(ty, tm, 1).getDay();
          const todayDate = now.getDate();
          const monthDays = Array.from({ length: dim }, (_, i) => {
            const d = String(i + 1).padStart(2, "0");
            const dateStr = ty + "-" + String(tm + 1).padStart(2, "0") + "-" + d;
            const hasFood = Array.isArray(allFoodLog) ? allFoodLog.some(f => f && f.date === dateStr) : false;
            const hasWeight = Array.isArray(weightLog) ? weightLog.some(w => w && w.date === dateStr) : false;
            const isFuture = i + 1 > todayDate;
            let level = 0;
            if (!isFuture) { if (hasFood && hasWeight) level = 3; else if (hasFood) level = 2; else if (hasWeight) level = 2; }
            return { day: i + 1, level, isFuture };
          });
          const grid = [];
          let row = Array(startDow).fill(null);
          for (const md of monthDays) { row.push(md); if (row.length === 7) { grid.push(row); row = []; } }
          if (row.length > 0) { while (row.length < 7) row.push(null); grid.push(row); }
          return (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2 }}>
                {weeks.map(w => <div key={w} style={{ textAlign: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted, paddingBottom: 4 }}>{w}</div>)}
                {grid.flat().map((cell, i) => {
                  if (!cell) return <div key={i} />;
                  const colors = [C.bgAlt, C.cosmic + "25", C.cosmic + "55", C.cosmic + "85"];
                  return (
                    <div key={i} style={{ aspectRatio: "1", borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", background: cell.isFuture ? "transparent" : colors[cell.level], opacity: cell.isFuture ? 0.1 : 1 }}>
                      <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: cell.isFuture ? C.textLight : cell.level >= 3 ? "#fff" : C.text, fontWeight: cell.level >= 2 ? 700 : 400 }}>{cell.day}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 6, justifyContent: "center" }}>
                {[{ l: "нет", c: C.bgAlt }, { l: "еда/вес", c: C.cosmic + "45" }, { l: "активно", c: C.cosmic + "85" }].map(s => (
                  <div key={s.l} style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <div style={{ width: 7, height: 7, borderRadius: 2, background: s.c }} />
                    <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted }}>{s.l}</span>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </div>

      <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 10 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 6 }}>СВОДКА ЗА НЕДЕЛЮ</div>
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { l: "ДЕФИЦИТ", v: avgDeficit !== null ? (avgDeficit > 0 ? avgDeficit + " ккал" : "0 ккал") : "—", c: avgDeficit !== null && avgDeficit > 0 ? C.success : C.textMuted },
            { l: "В ЦЕЛИ", v: daysOnTarget + " дн", c: C.cyan },
            { l: "СРЕД. ККАЛ", v: avgActual > 0 ? avgActual + "" : "—", c: avgActual > 0 ? C.text : C.textMuted },
          ].map(s => (
            <div key={s.l} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 1 }}>{s.l}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: s.c }}>{s.v}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {[
          { l: "СЕРИЯ", v: safeStreak.count, c: safeStreak.count >= 22 ? C.cyan : safeStreak.count >= 8 ? C.cosmic : C.cosmicLight, msg: safeStreak.count === 0 ? "Начни сегодня" : safeStreak.count <= 7 ? "Растёт!" : safeStreak.count <= 21 ? "Сила привычки!" : "Мастер!" },
          { l: "ГОЛОДАНИЙ", v: fc, c: fc >= 5 ? C.cosmic : C.textMuted, msg: "всего" },
          { l: "ВОДА", v: wd, c: wd >= 5 ? C.cyan : C.textMuted, msg: "дней с нормой" },
        ].map(s => (
          <div key={s.l} style={{ flex: 1, background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: "10px", textAlign: "center" }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted, letterSpacing: 1 }}>{s.l}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: s.c }}>{s.v}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textLight }}>{s.msg}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "linear-gradient(135deg," + C.cosmicPale + "," + C.cyanPale + ")", border: "1px solid " + C.cosmicDim, borderRadius: 12, padding: 14, display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
        <div style={{ width: 28, height: 28, flexShrink: 0, borderRadius: "50%", background: C.cosmic, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
            <rect x="3" y="12" width="4" height="9" /><rect x="10" y="7" width="4" height="14" /><rect x="17" y="3" width="4" height="18" />
          </svg>
        </div>
        <div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.cosmic, letterSpacing: 2, marginBottom: 4 }}>ЭЛЛЕС / АНАЛИЗ</div>
          <p style={{ fontSize: 12, color: C.textMuted, lineHeight: 1.6 }}>
            {weightLog.length < 2 ? "Добавь минимум 2 замера для анализа темпа." : pace > 0 ? "Темп " + pace.toFixed(2) + " кг/нед — на пути к цели!" : "Вес стабилен. Продолжай логировать."}
          </p>
        </div>
      </div>

      <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 12, marginBottom: 10 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 8 }}>ДОСТИЖЕНИЯ</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8 }}>
          {BADGES.map(b => {
            const unlocked = savedBadges.indexOf(b.id) !== -1;
            return (
              <div key={b.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: unlocked ? C.cyanPale : C.bgAlt, border: "1.5px solid " + (unlocked ? C.cyan : C.border), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, opacity: unlocked ? 1 : 0.35 }}>{b.icon}</div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: unlocked ? C.text : C.textLight, textAlign: "center", lineHeight: 1.2 }}>{b.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      {unlockBadge && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.75)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div className="badge-pop" style={{ background: C.surface, borderRadius: 20, padding: 32, maxWidth: 280, width: "100%", textAlign: "center", border: "2px solid " + C.cyan }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>{unlockBadge.icon}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.cyan, marginBottom: 6 }}>{unlockBadge.name}</div>
            <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20 }}>{unlockBadge.desc}</div>
            <button onClick={() => { if (onBadges) onBadges(savedBadges); }} className="tap"
              style={{ background: C.cyan, border: "none", borderRadius: 12, padding: "10px 24px", color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
              КРУТО!
            </button>
          </div>
        </div>
      )}

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.cosmic, letterSpacing: 3, margin: "20px 0 14px", display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1, height: 1, background: C.cosmicDim }} />
        ЛЕНТА ПРОГРЕССА
        <div style={{ flex: 1, height: 1, background: C.cosmicDim }} />
      </div>

      <div style={{ position: "relative", paddingLeft: 24 }}>
        <div style={{ position: "absolute", left: 10, top: 4, bottom: 4, width: 2, background: C.cosmicDim, borderRadius: 1 }} />

        {months.filter(mk => mk !== curMk).length === 0 && months.filter(mk => mk !== curMk).length === 0 && (
          <div style={{ padding: "20px 0", textAlign: "center", color: C.textLight }}>
            <div style={{ fontSize: 24, marginBottom: 6 }}>📭</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, letterSpacing: 1 }}>Пока нет данных за прошлые месяцы</div>
          </div>
        )}

        {months.map((mk, idx) => {
          if (mk === curMk) return null;
          const md = getMonthData(mk);
          const isExpanded = activeMk === mk;
          const isEven = idx % 2 === 0;

          return (
            <div key={mk} style={{ marginBottom: 10, position: "relative" }}>
              <div style={{ position: "absolute", left: -16, top: 18, width: 12, height: 12, borderRadius: "50%", background: isExpanded ? C.cosmic : C.surface, border: "2px solid " + (isExpanded ? C.cosmic : C.cosmicDim), zIndex: 2 }} />
              <div className="tap" onClick={() => setExpandedMk(isExpanded ? null : mk)}
                style={{
                  background: C.surface,
                  border: "1px solid " + (isExpanded ? C.cosmicDim : C.border),
                  borderRadius: 12,
                  padding: isExpanded ? "14px" : "12px 14px",
                  cursor: "pointer",
                  transition: "all .2s",
                }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: isExpanded ? 10 : 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.text, letterSpacing: 1 }}>{fmtMonth(parseInt(mk.split("-")[1]) - 1, parseInt(mk.split("-")[0]))}</div>
                    {md.wc !== null && (
                      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: md.loss ? C.success : C.warn }}>
                        {md.loss ? "▼" : "▲"} {md.wcAbs.toFixed(1)} кг
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>
                      {md.daysTracked}/{md.dim} дн
                    </div>
                    {md.mBadges.length > 0 && <div style={{ fontSize: 14 }}>{md.mBadges[0].icon}</div>}
                    <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.textLight, transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform .2s" }}>{isExpanded ? "▲" : "▼"}</div>
                  </div>
                </div>

                {!isExpanded && md.wChart && (
                  <div style={{ marginTop: 6, height: 36 }}>
                    <svg viewBox="0 0 200 40" style={{ width: "100%", height: "100%" }}>
                      <path d={md.wLinePath} fill="none" stroke={md.loss ? C.success : C.cyan} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                )}

                {!isExpanded && md.mBadges.length > 0 && (
                  <div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap" }}>
                    {md.mBadges.slice(0, 3).map(b => (
                      <span key={b.name} style={{ background: C.bgAlt, borderRadius: 4, padding: "2px 5px", fontSize: 8, color: C.textMuted, display: "flex", alignItems: "center", gap: 3 }}>
                        {b.icon} {b.name}
                      </span>
                    ))}
                  </div>
                )}

                {isExpanded && (
                  <div style={{ animation: "fadeIn .2s" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
                      {[
                        { l: "ВЕС ЗА МЕСЯЦ", v: md.wc !== null ? (md.loss ? "-" : "+") + md.wcAbs.toFixed(1) + " кг" : "—", sub: md.wc !== null ? (md.monthWeights[0]?.weight.toFixed(1) || "") + " → " + (md.monthWeights[md.monthWeights.length - 1]?.weight.toFixed(1) || "") : "нет данных", c: md.loss ? C.success : md.wc !== null ? C.warn : C.textMuted },
                        { l: "ДЕФИЦИТ/ДЕНЬ", v: md.deficit > 0 ? md.deficit + " ккал" : md.avgDaily > 0 ? "0 ккал" : "—", sub: md.avgDaily > 0 ? "сред. " + md.avgDaily + " ккал" : "нет данных", c: md.deficit > 0 ? C.success : md.avgDaily > 0 ? C.textLight : C.textMuted },
                        { l: "МАКС. СЕРИЯ", v: md.maxStreak > 0 ? md.maxStreak + " дн" : "—", sub: "подряд", c: md.maxStreak >= 14 ? C.cosmic : md.maxStreak >= 7 ? C.cyan : C.textMuted },
                        { l: "ЗАМЕРОВ ВЕСА", v: md.monthWeights.length + "", sub: md.monthWeights.length >= 4 ? "отлично" : md.monthWeights.length > 0 ? md.monthWeights.length + " раз" : "нет", c: md.monthWeights.length >= 4 ? C.success : md.monthWeights.length > 0 ? C.cyan : C.textMuted },
                      ].map(s => (
                        <div key={s.l} style={{ background: C.bgAlt, borderRadius: 8, padding: "8px 10px" }}>
                          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted, letterSpacing: 1, marginBottom: 2 }}>{s.l}</div>
                          <div style={{ fontSize: s.v.length > 8 ? 12 : 16, fontWeight: 700, color: s.c }}>{s.v}</div>
                          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textLight, marginTop: 1 }}>{s.sub}</div>
                        </div>
                      ))}
                    </div>

                    {md.wChart && (
                      <div style={{ marginBottom: 8 }}>
                        <svg viewBox="0 0 200 50" style={{ width: "100%", height: "auto" }}>
                          <path d={md.wLinePath} fill="none" stroke={md.loss ? C.success : C.cyan} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          {md.wChart.map((e, i) => {
                            const wws = md.wChart.map(x => x.weight);
                            const wm = Math.min(...wws) - 0.5;
                            const wr = Math.max(...wws) - wm || 1;
                            const wx = i => 10 + (md.wChart.length > 1 ? i / (md.wChart.length - 1) * 180 : 90);
                            const wy = w => 5 + 40 - (w - wm) / wr * 40;
                            return <circle key={i} cx={wx(i)} cy={wy(e.weight)} r="2" fill={C.surface} stroke={md.loss ? C.success : C.cyan} strokeWidth="1.5" />;
                          })}
                        </svg>
                      </div>
                    )}

                    {md.daysTracked > 0 && md.rows.length > 0 && (
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1.5 }}>
                          {["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"].map(w => (
                            <div key={w} style={{ textAlign: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 5, color: C.textMuted }}>{w}</div>
                          ))}
                          {md.rows.flat().map((cell, i) => {
                            if (!cell) return <div key={i} />;
                            const colors = [C.bgAlt, C.cosmic + "20", C.cosmic + "50", C.cosmic + "80"];
                            return (
                              <div key={i} style={{
                                aspectRatio: "1", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center",
                                background: cell.isFuture ? "transparent" : colors[cell.level],
                                opacity: cell.isFuture ? 0.1 : 1,
                              }}>
                                <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: cell.isFuture ? C.textLight : cell.level >= 3 ? "#fff" : C.text, fontWeight: cell.level >= 2 ? 700 : 400 }}>{cell.day}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {md.mBadges.length > 0 && (
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {md.mBadges.map(b => (
                          <span key={b.name} style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 6, padding: "3px 7px", display: "flex", alignItems: "center", gap: 4 }}>
                            <span style={{ fontSize: 11 }}>{b.icon}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: C.text }}>{b.name}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button onClick={() => {
        const w = window.open("", "_blank");
        if (!w) return;
        const body = Array.isArray(weightLog) ? weightLog.map(e => `${e.date}: ${e.weight} кг`).join("\n") : "Нет данных";
        w.document.write("<html><head><meta charset='utf-8'><title>Elles Progress</title><style>body{font-family:monospace;padding:20px;white-space:pre-wrap}</style></head><body>");
        w.document.write("<h1>Elles Progress Report</h1>");
        w.document.write("<p>Generated: " + new Date().toLocaleString("ru") + "</p>");
        w.document.write("<h2>Weight Log</h2><pre>" + body + "</pre>");
        w.document.write("<h2>Summary</h2><pre>Total lost: " + totalLost.toFixed(1) + " kg\nStreak: " + safeStreak.count + " days\nFasts completed: " + fastCount + "\nWater goals met: " + waterDays + "</pre>");
        w.document.close();
        w.print();
      }} className="tap"
        style={{ width: "100%", marginTop: 10, background: C.surface, border: "1px dashed " + C.border, borderRadius: 10, padding: 10, color: C.textMuted, fontSize: 10, fontWeight: 700, cursor: "pointer", letterSpacing: 1, fontFamily: "'Share Tech Mono',monospace" }}>
        🖨️ PDF отчёт
      </button>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
