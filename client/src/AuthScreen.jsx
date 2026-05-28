import { useState, useEffect } from 'react';
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { App } from "@capacitor/app";
import { loginWithEmail, registerWithEmail, loginWithYandex, sendVerificationCode, verifyEmail, forgotPassword, resetPassword, migrateData, setAuth, getAuth } from './api';

const YANDEX_CLIENT_ID = "24a965ca634945dca9140fd6a22acc4b";

function yandexAuthUrl(redirectUri) {
  const state = Math.random().toString(36).slice(2);
  try { localStorage.setItem("yandex_oauth_state", state); } catch {}
  const params = new URLSearchParams({
    response_type: "code",
    client_id: YANDEX_CLIENT_ID,
    redirect_uri: redirectUri,
    state,
  });
  return `https://oauth.yandex.ru/authorize?${params}`;
}

const PHASES = ["login", "register", "verify", "forgot", "reset-code", "new-password"];

export default function AuthScreen({ C, onAuth, themeName }) {
  const [phase, setPhase] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [agreed, setAgreed] = useState(false);

  const isNative = Capacitor.isNativePlatform();

  const openExternalLink = (url) => {
    if (isNative) { Browser.open({ url, presentationStyle: "popover" }); }
    else { window.open(url, "_blank"); }
  };

  useEffect(() => {
    if (!isNative) return;
    const handler = App.addListener("appUrlOpen", async (data) => {
      const url = data.url;
      if (!url || !url.includes("yandex-callback")) return;
      const parsed = new URL(url);
      const code = parsed.searchParams.get("code");
      const state = parsed.searchParams.get("state");
      const savedState = localStorage.getItem("yandex_oauth_state");
      if (state && state !== savedState) { setError("Ошибка безопасности"); return; }
      if (!code) { setError("Авторизация отменена"); return; }
      setLoading(true);
      try {
        localStorage.removeItem("yandex_oauth_state");
        await Browser.close();
        const data = await loginWithYandex(code);
        await migrateLocalData();
        onAuth(data);
      } catch (err) { setError(err.message); setLoading(false); }
    });
    return () => { handler.then(h => h.remove()); };
  }, []);

  useEffect(() => {
    if (isNative) return;
    const onMessage = (e) => {
      if (e.data?.type !== "yandex-auth") return;
      const c = e.data.code;
      if (!c) return;
      setLoading(true);
      loginWithYandex(c).then(async (data) => { await migrateLocalData(); onAuth(data); }).catch((err) => { setError(err.message); setLoading(false); });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const migrateLocalData = async () => {
    const keys = ["elles_profile","elles_foodlog","elles_water","elles_weightlog","elles_streak","elles_premium","elles_favorites","elles_fast_count","elles_water_days","elles_badges","elles_reminders","elles_theme"];
    const data = {};
    for (const k of keys) { try { const r = localStorage.getItem(k); if (r) data[k] = JSON.parse(r); } catch {} }
    if (Object.keys(data).length > 0) { try { await migrateData(data); } catch {} }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (phase === "register" && password !== confirmPassword) { setError("Пароли не совпадают"); return; }
    setLoading(true);
    try {
      if (phase === "login") {
        const result = await loginWithEmail(email, password);
        await migrateLocalData();
        if (!result.user.emailVerified) {
          setPendingEmail(email);
          await sendVerificationCode();
          setPhase("verify");
        } else {
          onAuth(result);
        }
      } else if (phase === "register") {
        const result = await registerWithEmail(email, password, name);
        await migrateLocalData();
        setPendingEmail(email);
        await sendVerificationCode();
        setPhase("verify");
      } else if (phase === "verify") {
        await verifyEmail(code);
        const auth = getAuth();
        if (auth) { auth.user = { ...auth.user, emailVerified: true }; setAuth(auth); }
        setLoading(false);
        onAuth(getAuth());
      } else if (phase === "forgot") {
        await forgotPassword(email);
        setPendingEmail(email);
        setPhase("reset-code");
      } else if (phase === "reset-code") {
        await resetPassword(pendingEmail, code, newPassword);
        setPhase("login");
        setError("Пароль успешно изменён. Войдите с новым паролем.");
      } else if (phase === "new-password") {
        await resetPassword(pendingEmail, code, newPassword);
        setPhase("login");
        setError("Пароль успешно изменён. Войдите с новым паролем.");
      }
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const handleYandexLogin = async () => {
    setError(""); setLoading(true);
    try {
      if (isNative) { await Browser.open({ url: yandexAuthUrl("ellesapp://yandex-callback"), presentationStyle: "popover" }); }
      else { window.open(yandexAuthUrl(window.location.origin + "/yandex-callback.html"), "yandex", "width=600,height=600"); }
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const handleDevBypass = () => {
    Object.keys(localStorage).filter(k => k.startsWith("elles_")).forEach(k => localStorage.removeItem(k));
    setAuth({ accessToken: "dev_mode", refreshToken: "dev_mode", user: { name: "Dev User", email: "dev@local" } });
    window.location.reload();
  };

  const tab = PHASES.includes(phase) && ["login","register"].includes(phase) ? phase : "login";

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, maxWidth: 400, margin: "0 auto" }}>
      <div style={{ fontSize: 36, marginBottom: 4 }}>✨</div>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: 3, marginBottom: 2 }}>ЭЛЛЕС</div>
      <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 24, letterSpacing: 1 }}>Твой трекер тела</div>

      {phase === "login" || phase === "register" ? (
        <>
          <div style={{ display: "flex", gap: 0, marginBottom: 20, background: C.bgAlt, borderRadius: 10, padding: 3, width: "100%" }}>
            {["login", "register"].map(t => (
              <button key={t} onClick={() => { setPhase(t); setError(""); }}
                style={{ flex: 1, padding: "10px 0", border: "none", borderRadius: 8, background: phase === t ? C.surface : "transparent", color: phase === t ? C.text : C.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" }}>
                {t === "login" ? "ВОЙТИ" : "РЕГИСТРАЦИЯ"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            {phase === "register" && (
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Имя"
                style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            )}
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" required
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Пароль" type="password" required minLength={6}
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            {phase === "register" && (
              <input value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Подтвердите пароль" type="password" required
                style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            )}
            {phase === "register" && (
              <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11, color: C.textMuted, cursor: "pointer", lineHeight: 1.4 }}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                  style={{ marginTop: 2, accentColor: C.cosmic, flexShrink: 0 }} />
                <span>Я принимаю <span style={{ color: C.cosmic, textDecoration: "underline", cursor: "pointer" }} onClick={e => { e.stopPropagation(); e.preventDefault(); openExternalLink(window.location.origin + "/terms.html"); }}>Пользовательское соглашение</span> и даю согласие на обработку персональных данных в соответствии с <span style={{ color: C.cosmic, textDecoration: "underline", cursor: "pointer" }} onClick={e => { e.stopPropagation(); e.preventDefault(); openExternalLink(window.location.origin + "/privacy.html"); }}>Политикой конфиденциальности</span></span>
              </label>
            )}
            <button type="submit" disabled={loading || (phase === "register" && !agreed)}
              style={{ width: "100%", padding: 13, border: "none", borderRadius: 10, background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", color: "#fff", fontSize: 14, fontWeight: 700, cursor: loading || (phase === "register" && !agreed) ? "not-allowed" : "pointer", opacity: loading || (phase === "register" && !agreed) ? 0.4 : 1, letterSpacing: 1 }}>
              {loading ? "..." : phase === "login" ? "ВОЙТИ" : "СОЗДАТЬ АККАУНТ"}
            </button>
            {phase === "login" && (
              <button type="button" onClick={() => { setPhase("forgot"); setError(""); }}
                style={{ background: "none", border: "none", color: C.textMuted, fontSize: 12, cursor: "pointer", textDecoration: "underline", padding: 4 }}>
                Забыли пароль?
              </button>
            )}
          </form>
        </>
      ) : phase === "verify" ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>ПОДТВЕРДИТЕ EMAIL</div>
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20, textAlign: "center" }}>Код отправлен на {pendingEmail}</div>
          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-значный код" inputMode="numeric" maxLength={6}
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 24, fontWeight: 700, color: C.text, outline: "none", width: "100%", boxSizing: "border-box", textAlign: "center", letterSpacing: 8, fontFamily: "monospace" }} />
            <button type="submit" disabled={loading || code.length !== 6}
              style={{ width: "100%", padding: 13, border: "none", borderRadius: 10, background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", color: "#fff", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : code.length === 6 ? 1 : 0.4, letterSpacing: 1 }}>
              {loading ? "..." : "ПОДТВЕРДИТЬ"}
            </button>
            <button type="button" onClick={async () => { try { setError(""); await sendVerificationCode(); setError("Код отправлен заново"); } catch (e) { setError(e.message); } }}
              style={{ background: "none", border: "none", color: C.textMuted, fontSize: 11, cursor: "pointer", textDecoration: "underline", padding: 6 }}>
              Отправить код заново
            </button>
          </form>
        </>
      ) : phase === "forgot" ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>ВОССТАНОВЛЕНИЕ ПАРОЛЯ</div>
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20, textAlign: "center" }}>Введите email, на который зарегистрирован аккаунт</div>
          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" required
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            <button type="submit" disabled={loading}
              style={{ width: "100%", padding: 13, border: "none", borderRadius: 10, background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", color: "#fff", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, letterSpacing: 1 }}>
              {loading ? "..." : "ОТПРАВИТЬ КОД"}
            </button>
            <button type="button" onClick={() => { setPhase("login"); setError(""); }}
              style={{ background: "none", border: "none", color: C.textMuted, fontSize: 11, cursor: "pointer", textDecoration: "underline", padding: 6 }}>
              Назад
            </button>
          </form>
        </>
      ) : phase === "reset-code" ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>ВВЕДИТЕ КОД</div>
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20, textAlign: "center" }}>Код отправлен на {pendingEmail}</div>
          <form onSubmit={e => { e.preventDefault(); setError(""); if (code.length === 6) setPhase("new-password"); }}
            style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-значный код" inputMode="numeric" maxLength={6}
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 24, fontWeight: 700, color: C.text, outline: "none", width: "100%", boxSizing: "border-box", textAlign: "center", letterSpacing: 8, fontFamily: "monospace" }} />
            <button type="submit" disabled={code.length !== 6}
              style={{ width: "100%", padding: 13, border: "none", borderRadius: 10, background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", opacity: code.length === 6 ? 1 : 0.4, letterSpacing: 1 }}>
              ДАЛЕЕ
            </button>
            <button type="button" onClick={async () => { try { setError(""); await forgotPassword(pendingEmail); setError("Код отправлен заново"); } catch (e) { setError(e.message); } }}
              style={{ background: "none", border: "none", color: C.textMuted, fontSize: 11, cursor: "pointer", textDecoration: "underline", padding: 6 }}>
              Отправить код заново
            </button>
          </form>
        </>
      ) : phase === "new-password" ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4 }}>НОВЫЙ ПАРОЛЬ</div>
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 20, textAlign: "center" }}>Придумайте новый пароль (минимум 6 символов)</div>
          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Новый пароль" type="password" required minLength={6}
              style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", width: "100%", boxSizing: "border-box" }} />
            <button type="submit" disabled={loading || newPassword.length < 6}
              style={{ width: "100%", padding: 13, border: "none", borderRadius: 10, background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", color: "#fff", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, letterSpacing: 1 }}>
              {loading ? "..." : "СОХРАНИТЬ ПАРОЛЬ"}
            </button>
          </form>
        </>
      ) : null}

      {error && <div style={{ marginTop: 12, fontSize: 12, color: error === "Пароль успешно изменён. Войдите с новым паролем." ? C.success : C.danger, textAlign: "center" }}>{error}</div>}

      {phase === "login" || phase === "register" ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0", width: "100%" }}>
            <div style={{ flex: 1, height: 1, background: C.border }} />
            <div style={{ fontSize: 11, color: C.textMuted }}>или</div>
            <div style={{ flex: 1, height: 1, background: C.border }} />
          </div>
          <button onClick={handleYandexLogin} disabled={loading} className="tap"
            style={{ width: "100%", padding: "12px 14px", border: "1px solid " + C.border, borderRadius: 10, background: C.surface, color: C.text, fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, opacity: loading ? 0.6 : 1 }}>
            <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#FC3F1D" d="M13 2h-2v8.5l-5-4.1-.6.8 6.6 5.6V22h2V2z"/></svg>
            Продолжить с Яндексом
          </button>
          <button onClick={handleDevBypass} className="tap"
            style={{ width: "100%", marginTop: 12, padding: "12px 14px", border: "1px dashed " + C.warn, borderRadius: 10, background: C.warnPale + "50", color: C.warn, fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: 1 }}>
            🧪 РЕЖИМ РАЗРАБОТЧИКА → ПРОДОЛЖИТЬ
          </button>
          <div style={{ marginTop: 24, fontSize: 10, color: C.textLight, textAlign: "center", lineHeight: 1.7, maxWidth: 280 }}>
            <span style={{ color: C.cosmicLight, textDecoration: "underline", cursor: "pointer" }} onClick={() => openExternalLink(window.location.origin + "/privacy.html")}>Политика конфиденциальности</span>
            {" · "}
            <span style={{ color: C.cosmicLight, textDecoration: "underline", cursor: "pointer" }} onClick={() => openExternalLink(window.location.origin + "/terms.html")}>Пользовательское соглашение</span>
            <br/>
            <span style={{ color: C.textMuted }}>ЭЛЛЕС — Версия 1.0.0</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
