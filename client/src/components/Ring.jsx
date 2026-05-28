export default function Ring({ C, value, max, size = 64, color, label, sub, center }) {
  const r = size / 2 - 7;
  const circ = 2 * Math.PI * r;
  const safeMax = max || 1;
  const filled = Math.min(value, safeMax) / safeMax * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.border} strokeWidth="5" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="5"
            strokeDasharray={`${filled} ${circ}`} strokeLinecap="round" />
        </svg>
        <div style={{
          position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column", fontFamily: "'Share Tech Mono',monospace", fontWeight: 600, color: C.text, textAlign: "center", lineHeight: 1.2,
        }}>{center || Math.round(Math.min(value, safeMax) / safeMax * 100) + "%"}</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.text, letterSpacing: 1 }}>{label}</div>
        {sub && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{sub}</div>}
      </div>
    </div>
  );
}
