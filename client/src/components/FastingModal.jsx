import { useState, useEffect } from 'react';
import { PROTOCOLS, PROTOCOL_ADVICE } from '../constants';
import { requestNotifPermission } from '../utils';
import EllesAvatar from './Avatar';

export default function FastingModal({ C, fast, onStart, onStop, onClose, profile }) {
  const [selected, setSelected] = useState(fast?.protocol || PROTOCOLS[0]);
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>ЭЛЛЕС / РЕЖИМЫ</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>ГОЛОДАНИЕ</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, color: C.textMuted, cursor: "pointer" }}>x</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {PROTOCOLS.map(p => {
            const active = selected.id === p.id;
            return (
              <button key={p.id} onClick={() => { if (!fast) setSelected(p); }} className="tap"
                style={{ background: active ? C.cosmicPale : C.bgAlt,
                  border: "1.5px solid " + (active ? C.cosmic : C.border), borderRadius: 12, padding: "14px",
                  cursor: fast ? "default" : "pointer", textAlign: "left", width: "100%" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: active ? C.cosmic : C.text }}>{p.name}</span>
                      <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, background: active ? C.cosmic : C.border,
                        color: active ? "white" : C.textMuted, padding: "2px 7px", borderRadius: 10 }}>{p.tag}</span>
                    </div>
                    <div style={{ fontSize: 12, color: C.textMuted }}>{p.desc}</div>
                  </div>
                  {active && <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.cosmic,
                    display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 10, flexShrink: 0 }}>OK</div>}
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
                  <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted }}>{p.fast}ч голодание</span>
                  {p.eat > 0 && <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.success }}>{p.eat}ч еда</span>}
                </div>
              </button>
            );
          })}
        </div>
        {!fast ? (
          <button onClick={() => { requestNotifPermission(); onStart(selected); onClose(); }} className="tap"
            style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 12, padding: 15,
              color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
            ЗАПУСТИТЬ {selected.name}</button>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { onStop(); onClose(); }} className="tap"
                style={{ flex: 1, background: C.danger, border: "none", borderRadius: 12, padding: 14,
                  color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>ЗАВЕРШИТЬ</button>
              <button onClick={onClose} style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border,
                borderRadius: 12, padding: 14, fontSize: 13, fontWeight: 700, cursor: "pointer", color: C.text }}>ЗАКРЫТЬ</button>
            </div>
            <TipBlock C={C} selected={selected} profile={profile} />
          </>
        )}
      </div>
    </div>
  );
}

function TipBlock({ C, selected, profile }) {
  const goal = profile?.goal || "maintain";
  const [tip, setTip] = useState("");
  useEffect(() => {
    const adv = PROTOCOL_ADVICE[selected.id];
    if (!adv) { setTip("Выберите режим."); return; }
    const pool = Object.values(adv);
    setTip(pool[Math.floor(Math.random() * pool.length)]);
  }, [selected.id]);
  return (
    <div style={{ marginTop: 14, background: C.cosmicPale, border: "1px solid " + C.cosmicDim,
      borderRadius: 10, padding: 12, display: "flex", gap: 12, alignItems: "flex-start" }}>
      <div style={{ width: 32, height: 38, flexShrink: 0 }}><EllesAvatar C={C} size={38} /></div>
      <div style={{ fontSize: 11, color: C.text, lineHeight: 1.6 }}>{tip}</div>
    </div>
  );
}
