export default function TriBg({ C, opacity = 1 }) {
  return (
    <svg style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: "100%", height: "100%", pointerEvents: "none", overflow: "hidden" }}
      viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice">
      <polygon points="195,10 355,270 35,270" fill="none" stroke={C.cyan} strokeWidth=".5" opacity={op * 0.15} />
      <polygon points="195,50 320,250 70,250" fill="rgba(0,212,255,.02)" stroke={C.cyan} strokeWidth=".3" opacity={op * 0.2} />
      <polygon points="195,90 285,230 105,230" fill="rgba(0,212,255,.03)" opacity={op * 0.3} />
    </svg>
  );
  function op(x) { return opacity * x; }
}
