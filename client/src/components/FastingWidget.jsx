import { useState, useEffect, useRef } from 'react';
import { fmtTime, sendNotif } from '../utils';

export default function FastingWidget({ C, fast, onOpen }) {
  const [elapsed, setElapsed] = useState(0);
  const wO = useRef(false);
  const wC = useRef(false);
  useEffect(() => {
    if (!fast) return;
    const start = fast.startTime;
    const update = () => {
      const e = Math.floor((Date.now() - start) / 1000);
      setElapsed(e);
      const ft = fast.protocol.fast * 3600;
      if (e >= ft && !wO.current) {
        wO.current = true;
        sendNotif("Эллес / Окно питания открыто", fast.protocol.name + " выполнен.");
      }
      const et = fast.protocol.eat > 0 ? (fast.protocol.fast + fast.protocol.eat) * 3600 : null;
      if (et && e >= et && !wC.current) {
        wC.current = true;
        sendNotif("Эллес / Окно закрыто", fast.protocol.name + ": завершено.");
      }
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [fast]);
  if (!fast) {
    return (
      <button onClick={onOpen} className="tap"
        style={{ width: "100%", background: C.surface, border: "1.5px dashed " + C.cosmicDim,
          borderRadius: 12, padding: "14px 16px", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.cosmicPale, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.cyan} strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
          </svg>
        </div>
        <div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>ГОЛОДАНИЕ</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.cyan }}>Запустить голодание</div>
        </div>
      </button>
    );
  }
  const target = fast.protocol.fast * 3600;
  const pct = Math.min(elapsed / target, 1);
  const remaining = Math.max(target - elapsed, 0);
  const done = elapsed >= target;
  return (
    <div onClick={onOpen} style={{ background: done ? C.successPale : C.surface,
      border: "1px solid " + (done ? C.success : C.cosmicDim), borderRadius: 12, padding: "14px 16px", cursor: "pointer" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: done ? C.success : C.textMuted, letterSpacing: 2 }}>
            {done ? "ЗАВЕРШЕНО" : "ГОЛОДАНИЕ АКТИВНО"}</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{fast.protocol.name}</div>
        </div>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 18, fontWeight: 700, color: done ? C.success : C.cyan }}>
          {done ? "OK" : fmtTime(remaining)}</div>
      </div>
      <div style={{ background: C.bgAlt, borderRadius: 2, height: 4 }}>
        <div style={{ height: "100%", width: pct * 100 + "%", borderRadius: 2, transition: "width .5s",
          background: done ? C.success : "linear-gradient(90deg," + C.cyan + "," + C.cosmicLight + ")" }} />
      </div>
      <div style={{ marginTop: 6, fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>
        {fmtTime(elapsed)} прошло / цель {fast.protocol.fast}ч</div>
    </div>
  );
}
