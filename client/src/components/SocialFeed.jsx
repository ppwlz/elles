import { useState } from "react";

const MOCK_FRIENDS = [
  { name: "Анна", avatar: "А", delta: -2.1, streak: 12, color: "#00D4FF" },
  { name: "Дмитрий", avatar: "Д", delta: -1.8, streak: 8, color: "#00E676" },
  { name: "Елена", avatar: "Е", delta: -3.4, streak: 23, color: "#FFD740" },
  { name: "Максим", avatar: "М", delta: -0.9, streak: 5, color: "#FF9100" },
];

export default function SocialFeed({ C }) {
  const [inviteSent, setInviteSent] = useState(false);

  return (
    <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 8 }}>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>СООБЩЕСТВО / ДРУЗЬЯ</div>
      {MOCK_FRIENDS.map((f, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: i > 0 ? "1px solid " + C.border : "none" }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: f.color + "30", border: "1.5px solid " + f.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: f.color, flexShrink: 0 }}>{f.avatar}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{f.name}</div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>Серия: {f.streak} дн.</div>
          </div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: f.delta < 0 ? C.success : C.warn }}>
            {f.delta > 0 ? "+" : ""}{f.delta} кг
          </div>
        </div>
      ))}
      <button onClick={() => setInviteSent(true)} className="tap"
        style={{ width: "100%", marginTop: 10, background: inviteSent ? C.successPale : C.bgAlt, border: "1px solid " + (inviteSent ? C.success : C.border), borderRadius: 8, padding: 10, color: inviteSent ? C.success : C.text, fontSize: 11, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
        {inviteSent ? "✓ ПРИГЛАШЕНИЕ ОТПРАВЛЕНО" : "+ ПРИГЛАСИТЬ ДРУГА"}
      </button>
    </div>
  );
}
