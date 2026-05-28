const AVATAR_SRC = "/avatar.png";

export default function EllesAvatar({ C, size = 80, ledColor }) {
  const lc = ledColor || C.led;
  const h = Math.round((size / 80) * 96);
  return (
    <div style={{ position: "relative", width: size, height: h, animation: "orbFloat 4s ease-in-out infinite" }}>
      <img src={AVATAR_SRC} alt="ELLES avatar"
        style={{
          width: "100%", height: "100%", objectFit: "contain", borderRadius: size * 0.15,
          filter: `drop-shadow(0 0 8px ${lc}40) drop-shadow(0 0 20px ${lc}15)`,
        }}
      />
      <div style={{
        position: "absolute", bottom: -2, left: "50%", transform: "translateX(-50%)",
        width: Math.round(size * 0.3), height: 3, borderRadius: 2,
        background: lc, opacity: 0.6, animation: "ledPulse 2s infinite",
        boxShadow: "0 0 6px " + lc,
      }} />
    </div>
  );
}
