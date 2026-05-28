export const TD = {
  bg: "#0A0E1A",
  bgAlt: "#0F1525",
  surface: "#141B2D",
  surfaceAlt: "#1A2238",
  border: "#1E2A42",
  borderLight: "#253350",
  cosmic: "#6B4FA0",
  cosmicLight: "#9B7FCC",
  cosmicDim: "#3A2A5C",
  cosmicPale: "#1A1230",
  silver: "#8FA8BE",
  silverBright: "#C8D8E8",
  silverDeep: "#5A7A96",
  text: "#C8D8E8",
  textMuted: "#5A7A96",
  textLight: "#3A5068",
  success: "#00E676",
  successPale: "#0A2A1A",
  warn: "#FFB300",
  warnPale: "#2A2200",
  danger: "#FF1744",
  dangerPale: "#2A0A10",
  cyan: "#00D4FF",
  cyanPale: "#0A2030",
  cyanDim: "#006680",
  gold: "#FFD740",
  goldPale: "#2A2200",
  goldDim: "#B8960A",
  led: "#00B8FF",
};

export const TL = {
  bg: "#F5F7FA",
  bgAlt: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceAlt: "#F0F2F5",
  border: "#E0E4EA",
  borderLight: "#D0D4DA",
  cosmic: "#7C3AED",
  cosmicLight: "#A78BFA",
  cosmicDim: "#C4B5FD",
  cosmicPale: "#EDE9FE",
  silver: "#6B7280",
  silverBright: "#374151",
  silverDeep: "#9CA3AF",
  text: "#1A1D26",
  textMuted: "#4B5563",
  textLight: "#9CA3AF",
  success: "#059669",
  successPale: "#D1FAE5",
  warn: "#D97706",
  warnPale: "#FEF3C7",
  danger: "#DC2626",
  dangerPale: "#FEE2E2",
  cyan: "#0284C7",
  cyanPale: "#E0F2FE",
  cyanDim: "#7DD3FC",
  gold: "#D97706",
  goldPale: "#FEF3C7",
  goldDim: "#92400E",
  led: "#0284C7",
};

export function cssGen(C) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;500;600;700&family=Share+Tech+Mono&display=swap');
*{box-sizing:border-box;margin:0;padding:0}body{background:${C.bg};font-family:'Rajdhani',sans-serif;color:${C.text};-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:2px}::-webkit-scrollbar-thumb{background:${C.cosmicDim}}
@keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes orbFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes scanH{0%{transform:translateY(0);opacity:0}10%,90%{opacity:.5}100%{transform:translateY(56px);opacity:0}}
@keyframes lvlUp{0%{opacity:0;transform:translateY(-8px) scale(.9)}50%{opacity:1;transform:translateY(0) scale(1.05)}100%{opacity:0;transform:translateY(-16px)}}
@keyframes initBlink{0%,100%{opacity:1}50%{opacity:0}}
@keyframes ledPulse{0%,100%{opacity:.5;filter:drop-shadow(0 0 2px currentColor)}50%{opacity:1;filter:drop-shadow(0 0 8px currentColor)}}
@keyframes badgePop{0%{transform:scale(0) rotate(-20deg);opacity:0}60%{transform:scale(1.2) rotate(5deg);opacity:1}100%{transform:scale(1) rotate(0deg);opacity:1}}
@keyframes confettiDrop{0%{transform:translateY(-20px) rotate(0deg);opacity:1}100%{transform:translateY(80px) rotate(360deg);opacity:0}}
@keyframes glowPulse{0%,100%{box-shadow:0 0 8px rgba(0,212,255,0.3)}50%{box-shadow:0 0 20px rgba(0,212,255,0.6)}}
@keyframes greenGlow{0%,100%{box-shadow:0 0 12px rgba(5,150,105,.3)}50%{box-shadow:0 0 28px rgba(5,150,105,.6)}}
@keyframes waterRipple{0%{transform:scale(0);opacity:.6}100%{transform:scale(2.5);opacity:0}}
@keyframes waterDrop{0%{transform:translateY(-20px);opacity:1}60%{transform:translateY(0);opacity:1}100%{transform:translateY(4px);opacity:0}}
@keyframes rippleRing{0%{transform:scale(0);opacity:.5}100%{transform:scale(6);opacity:0}}
.screen-enter{animation:slideUp .35s cubic-bezier(.16,1,.3,1) forwards}
input::placeholder{color:${C.textLight}}
.tap:active{opacity:.7}.tap{transition:opacity .15s}
.modal-backdrop{position:fixed;inset:0;background:${C.bg}dd;z-index:200;display:flex;align-items:center;justify-content:center;padding:24px}
.modal{background:${C.surface};border:1px solid ${C.border};border-radius:20px;width:100%;max-width:400px;padding:20px 16px 36px;max-height:85vh;overflow-y:auto}
video{width:100%;border-radius:10px;background:#000}
.cursor-blink{animation:initBlink 1s infinite}
input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
input[type=number]{-moz-appearance:textfield}
.badge-pop{animation:badgePop .5s cubic-bezier(.175,.885,.32,1.275) forwards}
.confetti{position:absolute;animation:confettiDrop 1.5s ease-in forwards;pointer-events:none}
.glow-pulse{animation:glowPulse 2s ease-in-out infinite}
.green-glow{animation:greenGlow 2s ease-in-out infinite}
.drum-scroll::-webkit-scrollbar{display:none}
`;
}
