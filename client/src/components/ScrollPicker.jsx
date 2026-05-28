export default function ScrollPicker({ C, value, onChange, min, max, step = 1, unit = "" }) {
  const curVal = typeof value === "number" ? value : parseInt(value) || min;
  const items = [];
  for (let i = min; i <= max; i += step) items.push(i);
  const idx = Math.max(items.indexOf(curVal), 0);
  const canDec = idx > 0;
  const canInc = idx < items.length - 1;
  const btnStyle = (enabled, isMinus) => ({
    width: 42, height: 42, borderRadius: "50%", border: "none",
    background: enabled ? (isMinus ? C.bgAlt : C.cosmicPale) : C.bgAlt,
    cursor: enabled ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center",
    color: enabled ? (isMinus ? C.textMuted : C.cosmic) : C.textLight,
    fontSize: 22, fontWeight: 700, padding: 0, transition: "all .15s",
    boxShadow: enabled && !isMinus ? "0 2px 8px " + C.cosmic + "20" : "none",
  });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", gap: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, width: "100%" }}>
        <button onClick={() => canDec && onChange(items[idx - 1])} style={btnStyle(canDec, true)}>-</button>
        <div style={{ flex: 1, height: 52, display: "flex", alignItems: "center", justifyContent: "center",
          background: C.surface, borderRadius: 12, boxShadow: "inset 0 0 0 1px " + C.border }}>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.cosmic, fontFamily: "'Rajdhani',sans-serif", lineHeight: 1 }}>{curVal}</div>
        </div>
        <button onClick={() => canInc && onChange(items[idx + 1])} style={btnStyle(canInc, false)}>+</button>
      </div>
      {unit && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 1 }}>{unit}</div>}
    </div>
  );
}
