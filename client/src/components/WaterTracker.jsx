import { useState, useRef } from 'react';
import { WATER_GOAL_ML, WATER_STEP_ML, WATER_GOAL_GLASSES } from '../constants';

export default function WaterTracker({ C, water, onAdd, onRemove }) {
  const [ripple, setRipple] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [burst, setBurst] = useState(false);
  const prevMl = useRef(water?.ml || 0);
  const ml = water?.ml || 0;
  const max = WATER_GOAL_ML;
  const pct = Math.min(ml / max, 1);
  const done = ml >= max;
  const totalGlasses = WATER_GOAL_GLASSES;
  const fullGlasses = Math.floor(ml / WATER_STEP_ML);
  const size = 90;
  const cx = size / 2, cy = size / 2, r = size / 2 - 6;

  const justHit = prevMl.current < max && ml >= max;
  if (justHit && !celebrate) {
    setCelebrate(true);
    setBurst(true);
    setTimeout(() => setBurst(false), 800);
    setTimeout(() => setCelebrate(false), 2500);
  }
  prevMl.current = ml;

  const handleRemove = () => {
    if (ml <= 0) return;
    onRemove();
    if (celebrate) setCelebrate(false);
  };
  const handleAdd = () => {
    if (ml >= max) return;
    onAdd();
    setRipple(true);
    setTimeout(() => setRipple(false), 600);
  };

  const glassPath = "M1.5,2.5 L10.5,2.5 L9.5,12.5 Q9.5,13.5 8.5,13.5 L3.5,13.5 Q2.5,13.5 2.5,12.5 Z";

  return (
    <div style={{ background: C.surface, border: "1px solid " + (done ? C.cyanDim : C.border), borderRadius: 12, padding: "10px 14px", marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
          <svg width={size} height={size} viewBox={"0 0 " + size + " " + size}>
            <circle cx={cx} cy={cy} r={r} fill={C.bgAlt} stroke={done ? C.cyan : C.border} strokeWidth="2" />
            <clipPath id="waterClip">
              <circle cx={cx} cy={cy} r={r - 1} />
            </clipPath>
            <g clipPath="url(#waterClip)">
              <rect x={0} y={cy + r * (1 - pct * 2)} width={size} height={r * 2} fill={C.cyan} opacity={0.6} style={{ transition: "y .5s cubic-bezier(.4,0,.2,1)" }} />
              <rect x={0} y={cy + r * (1 - pct * 2)} width={size} height={r * 2} fill={C.cyan} opacity={0.3} style={{ transition: "y .5s cubic-bezier(.4,0,.2,1)" }} />
              {pct > 0 && <ellipse cx={cx} cy={cy + r * (1 - pct * 2) + 4} rx={r * 0.7} ry={4} fill={C.surface} opacity={0.4}>
                <animate attributeName="rx" values={r * 0.7 + ";" + r * 0.5 + ";" + r * 0.7} dur="3s" repeatCount="indefinite" />
              </ellipse>}
            </g>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke={done ? C.cyan : C.border} strokeWidth="2" />
            {burst && <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.cyan} strokeWidth="2" opacity="0" style={{ animation: "waterRipple .8s ease forwards" }} />}
            {burst && <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.cyan} strokeWidth="1.5" opacity="0" style={{ animation: "waterRipple .8s ease .15s forwards" }} />}
          </svg>
          {ripple && <>
            <div style={{ position: "absolute", top: cx - 10, left: cy - 10, width: 20, height: 20, borderRadius: "50%", border: "3px solid " + C.cyan, opacity: 0, animation: "rippleRing .6s ease-out 0s forwards", pointerEvents: "none" }} />
            <div style={{ position: "absolute", top: cx - 10, left: cy - 10, width: 20, height: 20, borderRadius: "50%", border: "2px solid " + C.cyan, opacity: 0, animation: "rippleRing .6s ease-out .12s forwards", pointerEvents: "none" }} />
            <div style={{ position: "absolute", top: cx - 10, left: cy - 10, width: 20, height: 20, borderRadius: "50%", border: "1.5px solid " + C.cyan, opacity: 0, animation: "rippleRing .6s ease-out .24s forwards", pointerEvents: "none" }} />
          </>}
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            animation: celebrate ? "badgePop .5s cubic-bezier(.175,.885,.32,1.275) forwards" : "none",
          }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: done ? C.cyan : C.text, textShadow: celebrate ? "0 0 20px " + C.cyan : "none" }}>{done ? "✓" : Math.round(pct * 100) + "%"}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textMuted }}>{ml}/{max} мл</div>
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.cyan, letterSpacing: 2, animation: celebrate ? "pulse 1s infinite" : "none" }}>{done && celebrate ? "ЦЕЛЬ ДОСТИГНУТА" : "ВОДА"}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted }}>{fullGlasses}/{totalGlasses}</div>
          </div>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            {Array.from({ length: totalGlasses }).map((_, i) => {
              const filled = i < fullGlasses;
              return (
                <svg key={i} width="12" height="15" viewBox="0 0 12 15" style={{ flexShrink: 0 }}>
                  <path d={glassPath} fill={filled ? C.cyan + "80" : "none"} stroke={filled ? C.cyan : C.border} strokeWidth="1.2" opacity={filled ? 0.9 : 0.4} />
                  {filled && <rect x="2.5" y={2.5 + (15 - fullGlasses + i) * (10 / totalGlasses)} width="7" height={15 - 2.5 - (2.5 + (15 - fullGlasses + i) * (10 / totalGlasses))} fill={C.cyan} opacity={0.3} rx="0.5" />}
                </svg>
              );
            })}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button onClick={handleRemove} disabled={ml <= 0} className="tap"
              style={{ width: 28, height: 28, borderRadius: "50%", background: ml > 0 ? C.dangerPale : C.bgAlt, border: "1px solid " + (ml > 0 ? C.danger + "40" : C.border), color: ml > 0 ? C.danger : C.textLight, fontSize: 16, fontWeight: 700, cursor: ml > 0 ? "pointer" : "default", opacity: ml > 0 ? 1 : 0.3, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>−</button>
            <div style={{ flex: 1, textAlign: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 12, fontWeight: 700, color: C.text }}>{ml} <span style={{ color: C.textMuted, fontWeight: 400 }}>/ {max} мл</span></div>
            <button onClick={handleAdd} disabled={done} className="tap"
              style={{ width: 28, height: 28, borderRadius: "50%", background: done ? C.cyanPale : C.cyan, border: "none", color: done ? C.cyan : "#000", fontSize: 16, fontWeight: 700, cursor: done ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, opacity: done ? 0.4 : 1 }}>+</button>
          </div>
        </div>
      </div>
    </div>
  );
}
