import { useState, useEffect } from 'react';
import TriBg from './TriBg';
import { PROTOCOLS, PROTOCOL_ADVICE } from '../constants';
import { fmtTime, requestNotifPermission } from '../utils';

export default function FastingTabScreen({ C, fast, onStart, onStop, profile }) {
  const goal = profile?.goal || "maintain";
  const [selected, setSelected] = useState(fast?.protocol || PROTOCOLS[0]);
  const [customFast, setCustomFast] = useState(16);
  const [customEat, setCustomEat] = useState(8);
  const customProtocol = { id: "custom", name: customFast + ":" + customEat, fast: customFast, eat: customEat, desc: customFast + "ч голодание / " + customEat + "ч окно", tag: "Кастом" };
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!fast) { setElapsed(0); return; }
    const start = fast.startTime;
    const update = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [fast]);

  const diffBadges = { "16-8": "easy", "18-6": "medium", "20-4": "hard", omad: "hard", "5-2": "medium" };
  const getPhase = (elapsedH, fastH) => {
    if (elapsedH >= fastH) return "🔥 Сжигание жира";
    if (elapsedH >= 16) return "🔥 Сжигание жира";
    if (elapsedH >= 12) return "⚡ Кетоз запускается";
    if (elapsedH >= 8) return "🔄 Аутофагия начинается";
    return "🕐 Гликоген расходуется";
  };
  const elapsedH = elapsed / 3600;
  const phaseText = fast ? getPhase(elapsedH, fast.protocol.fast) : "";
  const getAdvice = () => {
    const adv = PROTOCOL_ADVICE[selected.id];
    if (!adv) return "";
    return adv[goal] || adv.default || "";
  };

  return (
    <div className="screen-enter" style={{ padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 150, marginBottom: 8, overflow: "hidden" }}>
        <TriBg C={C} opacity={0.8} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "50px 0 0", zIndex: 2 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 3, marginBottom: 4 }}>ЭЛЛЕС / ГОЛОДАНИЕ</div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.text }}>ГОЛОДАНИЕ</div>
        </div>
      </div>

      {fast ? (
        <div style={{ background: elapsed >= fast.protocol.fast * 3600 ? C.successPale : C.surface, border: "1px solid " + (elapsed >= fast.protocol.fast * 3600 ? C.success : C.cyan), borderRadius: 16, padding: 24, marginBottom: 16, textAlign: "center" }}>
          <div style={{ width: 200, height: 200, margin: "0 auto 16px", position: "relative" }}>
            <svg width="200" height="200" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r="90" fill="none" stroke={C.border} strokeWidth="6" />
              <circle cx="100" cy="100" r="90" fill="none" stroke={elapsed >= fast.protocol.fast * 3600 ? C.success : C.cyan} strokeWidth="6"
                strokeDasharray={Math.min(elapsed / (fast.protocol.fast * 3600), 1) * (2 * Math.PI * 90) + " " + 2 * Math.PI * 90}
                strokeLinecap="round" transform="rotate(-90 100 100)" style={{ transition: "stroke-dasharray .5s" }} />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontSize: 12, marginBottom: 4 }}>{elapsed >= fast.protocol.fast * 3600 ? "✅" : "⏱️"}</div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: elapsed >= fast.protocol.fast * 3600 ? C.success : C.cyan, letterSpacing: 2, marginBottom: 4 }}>
                {elapsed >= fast.protocol.fast * 3600 ? "ЗАВЕРШЕНО" : "ГОЛОДАНИЕ АКТИВНО"}
              </div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 28, fontWeight: 700, color: elapsed >= fast.protocol.fast * 3600 ? C.success : C.cyan, marginBottom: 2 }}>
                {elapsed >= fast.protocol.fast * 3600 ? "ВЫПОЛНЕНО" : fmtTime(Math.max(fast.protocol.fast * 3600 - elapsed, 0))}
              </div>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted }}>
                {fmtTime(elapsed)} / {fast.protocol.fast}ч
              </div>
            </div>
          </div>
          <div style={{ textAlign: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>{fast.protocol.name}</div>
            <div style={{ fontSize: 13, color: elapsed >= fast.protocol.fast * 3600 ? C.success : C.cyan, fontWeight: 600 }}>
              сейчас: {phaseText}
            </div>
          </div>
          <button onClick={onStop} className="tap"
            style={{ marginTop: 16, width: "100%", background: C.danger, border: "none", borderRadius: 12, padding: 14, color: "white", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
            ЗАВЕРШИТЬ ГОЛОДАНИЕ
          </button>
        </div>
      ) : (
        <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 16, padding: 24, marginBottom: 16, textAlign: "center" }}>
          <div style={{ width: 56, height: 56, margin: "0 auto 10px", borderRadius: "50%", background: C.cosmicPale, border: "2px solid " + C.cosmicDim, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={C.cosmicLight} strokeWidth="2" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          </div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 2, marginBottom: 6 }}>АКТИВНОГО ГОЛОДАНИЯ НЕТ</div>
          <div style={{ fontSize: 14, color: C.textMuted, fontWeight: 500 }}>Выбери режим и начни голодание</div>
        </div>
      )}

      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>РЕЖИМЫ ГОЛОДАНИЯ</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
        {PROTOCOLS.map(p => {
          const active = selected.id === p.id;
          const diff = diffBadges[p.id] || "easy";
          return (
            <button key={p.id} onClick={() => { if (!fast) setSelected(p); }} className="tap"
              style={{ background: active ? C.cosmicPale : C.bgAlt, border: "1.5px solid " + (active ? C.cosmic : C.border), borderRadius: 12, padding: "14px", cursor: fast ? "default" : "pointer", textAlign: "left", width: "100%" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: active ? C.cosmic : C.text }}>{p.name}</span>
                    <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, background: active ? C.cosmic : C.border, color: active ? "white" : C.textMuted, padding: "2px 7px", borderRadius: 10 }}>{p.tag}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 9, color: diff === "easy" ? C.success : diff === "medium" ? C.warn : C.danger }}>
                      {diff === "easy" ? "● Легко" : diff === "medium" ? "● Средне" : "● Сложно"}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: C.textMuted }}>{p.desc}</div>
                </div>
                {active && <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.cosmic, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 10, flexShrink: 0 }}>OK</div>}
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted }}>{p.fast}ч голодание</span>
                {p.eat > 0 && <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.success }}>{p.eat}ч еда</span>}
              </div>
              <div style={{ display: "flex", height: 4, borderRadius: 2, overflow: "hidden", marginTop: 6 }}>
                <div style={{ width: p.fast / (p.fast + p.eat) * 100 + "%", background: C.cosmicDim, borderRadius: "2px 0 0 2px" }} />
                {p.eat > 0 && <div style={{ width: p.eat / (p.fast + p.eat) * 100 + "%", background: C.success, borderRadius: "0 2px 2px 0" }} />}
              </div>
            </button>
          );
        })}
        <div style={{ background: C.surface, border: "1.5px dashed " + C.border, borderRadius: 12, padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.text, marginBottom: 8 }}>⚙️ СВОЙ РЕЖИМ</div>
          <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, marginBottom: 3 }}>ГОЛОДАНИЕ (ч)</div>
              <input type="number" min={1} max={48} value={customFast} onChange={e => { const v = parseInt(e.target.value) || 1; setCustomFast(v); setSelected(customProtocol); }}
                style={{ width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "8px 10px", fontFamily: "'Share Tech Mono',monospace", fontSize: 16, fontWeight: 700, color: C.text, outline: "none", textAlign: "center" }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, marginBottom: 3 }}>ОКНО ЕДЫ (ч)</div>
              <input type="number" min={0} max={12} value={customEat} onChange={e => { const v = parseInt(e.target.value) || 0; setCustomEat(v); setSelected(customProtocol); }}
                style={{ width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "8px 10px", fontFamily: "'Share Tech Mono',monospace", fontSize: 16, fontWeight: 700, color: C.text, outline: "none", textAlign: "center" }} />
            </div>
          </div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.cyan, textAlign: "center" }}>{customFast}:{customEat} — {customFast}ч голод / {customEat}ч еда</div>
        </div>
      </div>

      {!fast && (
        <button onClick={() => { requestNotifPermission(); onStart(selected || customProtocol); }} className="tap"
          style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 12, padding: 15, color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
          ЗАПУСТИТЬ {selected ? selected.name : customProtocol.name}
        </button>
      )}

      <div style={{ marginTop: 14, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 10, padding: 12, display: "flex", gap: 10, alignItems: "flex-start" }}>
        <div style={{ width: 28, height: 28, flexShrink: 0, borderRadius: "50%", background: C.cosmic, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
            <path d="M9 18h6M10 22h4M12 2v1M4.93 4.93l.7.7M2 12h1M19.07 4.93l-.7.7M22 12h-1" /><circle cx="12" cy="12" r="5" />
          </svg>
        </div>
        <div style={{ fontSize: 11, color: C.text, lineHeight: 1.6 }}>{getAdvice()}</div>
      </div>
    </div>
  );
}
