export default function SafetyBadge({ C, status }) {
  if (!status) return null;
  const colors = { normal: C.success, warning: C.warn, critical: C.danger };
  const bgs = { normal: C.successPale, warning: C.warnPale, critical: C.dangerPale };
  const icons = { normal: "OK", warning: "⚠", critical: "⚠" };
  return (
    <span style={{
      fontFamily: "'Share Tech Mono',monospace", fontSize: 8, fontWeight: 700,
      color: colors[status.status] || C.success, background: bgs[status.status] || C.successPale,
      padding: "2px 8px", borderRadius: 4, letterSpacing: 1,
      border: "1px solid " + (colors[status.status] || C.success) + "40",
    }}>{icons[status.status] || "OK"} {status.label.toUpperCase()}</span>
  );
}
