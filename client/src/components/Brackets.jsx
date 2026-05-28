export default function Brackets({ color, size = 10 }) {
  const s = { position: "absolute" };
  return (
    <div style={{ position: "relative" }}>
      <div style={{ ...s, top: 0, left: 0, width: size, height: size, borderTop: "1px solid " + color, borderLeft: "1px solid " + color }} />
      <div style={{ ...s, top: 0, right: 0, width: size, height: size, borderTop: "1px solid " + color, borderRight: "1px solid " + color }} />
      <div style={{ ...s, bottom: 0, left: 0, width: size, height: size, borderBottom: "1px solid " + color, borderLeft: "1px solid " + color }} />
      <div style={{ ...s, bottom: 0, right: 0, width: size, height: size, borderBottom: "1px solid " + color, borderRight: "1px solid " + color }} />
    </div>
  );
}
