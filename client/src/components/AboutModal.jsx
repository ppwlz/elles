import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";

const openExternalLink = (url) => {
  if (Capacitor.isNativePlatform()) { Browser.open({ url, presentationStyle: "popover" }); }
  else { window.open(url, "_blank"); }
};

export default function AboutModal({ C, onClose }) {
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: 360, padding: 24 }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 16 }}>
          ЭЛЛЕС / О ПРИЛОЖЕНИИ
        </div>

        <div style={{ fontSize: 14, color: C.text, fontWeight: 700, marginBottom: 4 }}>✨ ЭЛЛЕС</div>
        <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 16 }}>Персональный фитнес-трекер</div>

        <div style={{ fontSize: 11, color: C.textLight, lineHeight: 1.8, marginBottom: 16 }}>
          <div>Версия: 1.0.0</div>
          <div>Платформа: {Capacitor.getPlatform()}</div>
          <div>© 2026 Nichita Samofalov</div>
        </div>

        <div style={{ fontSize: 11, color: C.textLight, lineHeight: 1.8, marginBottom: 16 }}>
          <div style={{ color: C.textMuted, fontSize: 10, letterSpacing: 1, marginBottom: 4 }}>ДОКУМЕНТЫ</div>
          <div style={{ color: C.cosmic, textDecoration: "underline", cursor: "pointer" }} onClick={() => openExternalLink(window.location.origin + "/privacy.html")}>
            Политика конфиденциальности
          </div>
          <div style={{ color: C.cosmic, textDecoration: "underline", cursor: "pointer" }} onClick={() => openExternalLink(window.location.origin + "/terms.html")}>
            Пользовательское соглашение
          </div>
        </div>

        <div style={{ fontSize: 11, color: C.textLight, lineHeight: 1.8, marginBottom: 20 }}>
          <div style={{ color: C.textMuted, fontSize: 10, letterSpacing: 1, marginBottom: 4 }}>КОНТАКТЫ</div>
          <div><a href="mailto:nichita.samofalov12@gmail.com" style={{ color: C.cosmic }}>nichita.samofalov12@gmail.com</a></div>
        </div>

        <button onClick={onClose}
          style={{ width: "100%", padding: 12, border: "none", borderRadius: 8, background: C.bgAlt, color: C.text, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          ЗАКРЫТЬ
        </button>
      </div>
    </div>
  );
}