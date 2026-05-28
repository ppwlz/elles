export default function HealthWidget({ C, state, steps, calories, pulse, restHr, error, onConnect }) {
  if (state === "web") {
    return (
      <div style={{ background: C.surface, border: "1.5px dashed " + C.border, borderRadius: 12, padding: "14px 16px", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.warnPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📱</div>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>HEALTH CONNECT</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.textLight }}>Доступно только на Android</div>
          </div>
        </div>
      </div>
    );
  }

  if (state === "connected") {
    return (
      <div style={{ background: C.surface, border: "1px solid " + C.success, borderRadius: 12, padding: "14px 16px", marginBottom: 8 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.success, letterSpacing: 2, marginBottom: 8 }}>HEALTH CONNECT / ПОДКЛЮЧЕНО</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div style={{ textAlign: "center", background: C.bgAlt, borderRadius: 10, padding: "10px 8px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.cyan }}>{steps.toLocaleString()}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>ШАГОВ</div>
          </div>
          <div style={{ textAlign: "center", background: C.bgAlt, borderRadius: 10, padding: "10px 8px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.warn }}>{calories.toLocaleString()}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>ККАЛ</div>
          </div>
          <div style={{ textAlign: "center", background: C.bgAlt, borderRadius: 10, padding: "10px 8px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: pulse ? C.danger : C.textLight }}>{pulse || "—"}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>ПУЛЬС</div>
          </div>
          <div style={{ textAlign: "center", background: C.bgAlt, borderRadius: 10, padding: "10px 8px" }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: restHr ? C.cosmic : C.textLight }}>{restHr || "—"}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>ПУЛЬС ПОКОЯ</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onConnect} disabled={state === "connecting"} className="tap"
        style={{ width: "100%", background: C.surface, border: "1.5px dashed " + C.border, borderRadius: 12, padding: "14px 16px", cursor: state === "connecting" ? "default" : "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 12, marginBottom: error ? 6 : 8, opacity: state === "connecting" ? 0.6 : 1 }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.successPale, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
          {state === "connecting" ? "⏳" : "💓"}
        </div>
        <div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>HEALTH CONNECT</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: state === "connecting" ? C.textLight : C.success }}>
            {state === "connecting" ? "Подключение..." : "Подключить Health Connect"}
          </div>
        </div>
      </button>
      {error && (
        <div style={{ background: C.dangerPale, border: "1px solid " + C.danger, borderRadius: 10, padding: "10px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14 }}>⚠️</span>
          <span style={{ fontSize: 12, color: C.danger, fontWeight: 600 }}>{error}</span>
        </div>
      )}
    </div>
  );
}