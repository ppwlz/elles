export default function ScanLine({ C }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", borderRadius: "inherit" }}>
      <div style={{
        position: "absolute", left: 0, right: 0, height: 1,
        background: "linear-gradient(90deg,transparent," + C.cyan + ",transparent)",
        animation: "scanH 4s ease-in-out infinite", opacity: 0.4,
      }} />
    </div>
  );
}
