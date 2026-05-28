import { useState, useEffect } from 'react';
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import TriBg from './TriBg';
import EllesAvatar from './Avatar';
import SettingsModal from './SettingsModal';
import AboutModal from './AboutModal';

const openExternalLink = (url) => {
  if (Capacitor.isNativePlatform()) { Browser.open({ url, presentationStyle: "popover" }); }
  else { window.open(url, "_blank"); }
};

export default function PremiumScreen({ C, premium, onActivateTrial, profile, onSettings, themeName, onToggleTheme, allFoodLog, weightLog, favorites, fastCount, waterDays, onLogout }) {
  const [showPayment, setShowPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState("form");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "" });
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState("month");
  useEffect(() => {
    if (paymentStep === "processing") {
      const t = setTimeout(() => setPaymentStep("done"), 2000);
      return () => clearTimeout(t);
    }
  }, [paymentStep]);

  const isActive = premium && premium.active;
  const subExpiry = premium?.expiry || null;
  const userName = profile && profile.name ? profile.name : "Пользователь";
  const startDate = profile?.startDate || null;
  const totalFoodAll = Array.isArray(allFoodLog) ? allFoodLog.length : 0;
  const totalWeightAll = Array.isArray(weightLog) ? weightLog.length : 0;

  const handleOpenPayment = (plan) => {
    setPaymentPlan(plan);
    setShowPayment(true);
    setPaymentStep("form");
  };

  const handlePay = () => setPaymentStep("processing");

  const handlePaymentDone = () => {
    setShowPayment(false);
    setPaymentStep("form");
    onActivateTrial(paymentPlan);
  };

  const freeFeatures = [
    "Трекер калорий", "Вода", "Голодание",
    "Базовый прогресс", "История", "Рецепты",
    "Облачная синхронизация", "ИИ-фото 1/день"
  ];

  const proFeatures = [
    "Всё из FREE",
    "ИИ-фото безлимит",
    "Расширенная аналитика",
    "Без рекламы"
  ];

  const yearFeatures = [
    "Всё из PRO",
    "Приоритетная поддержка",
    "Индивидуальный план питания",
    "Эксклюзивные рецепты",
    "Ранний доступ к новым фичам"
  ];

  return (
    <div className="screen-enter" style={{ position: "relative", padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 120, marginBottom: 10, overflow: "hidden", borderRadius: "0 0 20px 20px" }}>
        <TriBg C={C} opacity={0.8} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 50%, " + C.bg + ")" }} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "36px 0 0", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 3, marginBottom: 4 }}>ЭЛЛЕС / ПРОФИЛЬ</div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.text }}>ПРОФИЛЬ</div>
          </div>

        </div>
      </div>

      <button onClick={() => setShowSettings(true)} className="tap"
        style={{ width: "100%", background: "linear-gradient(135deg," + C.surface + "," + C.cosmicPale + ")", border: "1px solid " + C.border, borderRadius: 16, padding: 16, marginBottom: 10, cursor: "pointer", textAlign: "left", display: "block" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <EllesAvatar C={C} size={48} ledColor={isActive ? C.gold : C.cyan} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text }}>{userName}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
              {isActive
                ? <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.gold, letterSpacing: 2, background: C.goldPale + "80", padding: "2px 8px", borderRadius: 4 }}>PRO</span>
                : <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>БАЗОВЫЙ ПРОФИЛЬ</span>}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
              {startDate && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight }}>🗓️ С {startDate}</div>}
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight }}>📊 {totalFoodAll} записей · {totalWeightAll} замеров</div>
            </div>
          </div>
        </div>
      </button>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
        <div style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 12, padding: 14, opacity: isActive ? 0.6 : 1 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: 2, marginBottom: 2 }}>FREE</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight, marginBottom: 10, padding: "2px 6px", background: C.surface, borderRadius: 4, display: "inline-block" }}>
            ТЕКУЩИЙ ПЛАН
          </div>
          {freeFeatures.map(f => (
            <div key={f} style={{ fontSize: 10, color: C.textMuted, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ color: C.success, fontSize: 9 }}>✔</span> {f}
            </div>
          ))}
        </div>

        <div style={{ background: C.cosmicPale, border: "1.5px solid " + (isActive ? C.gold : C.cosmic), borderRadius: 12, padding: 14, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(90deg," + C.cosmic + "," + C.cyan + ")" }} />
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: C.cosmicLight, letterSpacing: 2, marginBottom: 2 }}>ЭЛЛЕС PRO</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 2 }}>149 ₽</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, marginBottom: 8 }}>/ МЕСЯЦ</div>

          {!isActive ? (
            <>
              <button onClick={() => handleOpenPayment("month")} className="tap"
                style={{ width: "100%", background: "linear-gradient(135deg," + C.cosmic + "," + C.cosmicLight + ")", border: "none", borderRadius: 8, padding: "8px", color: "#fff", fontSize: 11, fontWeight: 700, cursor: "pointer", letterSpacing: 1, marginBottom: 4 }}>
                ПОПРОБОВАТЬ
              </button>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 6, color: C.textLight, textAlign: "center", marginBottom: 8 }}>7 дней бесплатно</div>
            </>
          ) : (
            <div style={{ textAlign: "center", marginBottom: 8 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.gold, fontWeight: 700, letterSpacing: 1, background: C.goldPale + "80", padding: "2px 8px", borderRadius: 4, display: "inline-block", marginBottom: 2 }}>
                PRO АКТИВЕН
              </div>
              {subExpiry && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted }}>Активна до: {subExpiry}</div>}
            </div>
          )}

          {proFeatures.map(f => (
            <div key={f} style={{ fontSize: 10, color: C.text, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ color: C.cosmicLight, fontSize: 9 }}>✦</span> {f}
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: "relative", borderRadius: 16, marginBottom: 10, minHeight: 280, border: "1px solid " + C.cosmicDim }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "url(/pro_bg.png)", backgroundSize: "cover", backgroundPosition: "center" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg," + C.bgAlt + "f2," + C.cosmicPale + "dd,transparent 70%)" }} />
        <div style={{ position: "relative", zIndex: 2, padding: 22 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.gold, letterSpacing: 3, marginBottom: 4 }}>✦ ЭЛЛЕС PRO НА ГОД</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 30, fontWeight: 700, color: C.text, marginBottom: 2, letterSpacing: 1 }}>1 290 ₽</div>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, marginBottom: 4 }}>107 ₽/мес</div>
          <div style={{ display: "inline-block", background: C.successPale, color: C.success, fontFamily: "'Share Tech Mono',monospace", fontSize: 7, fontWeight: 700, padding: "2px 10px", borderRadius: 4, marginBottom: 14, letterSpacing: 1 }}>
            ⭐ ЭКОНОМИЯ 28%
          </div>

          {!isActive ? (
            <>
              <div style={{ borderTop: "1px solid " + C.border, paddingTop: 12, marginBottom: 14 }}>
                {yearFeatures.map(f => (
                  <div key={f} style={{ fontSize: 11, color: C.text, marginBottom: 5, display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ color: C.gold, fontSize: 10 }}>★</span> {f}
                  </div>
                ))}
              </div>
              <button onClick={() => handleOpenPayment("year")} className="tap"
                style={{ width: "100%", background: "linear-gradient(135deg," + C.gold + "," + C.cosmic + ")", border: "none", borderRadius: 10, padding: "13px", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1, boxShadow: "0 4px 16px " + C.cosmic + "40" }}>
                🔥 ОФОРМИТЬ СО СКИДКОЙ
              </button>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.gold, fontWeight: 700, letterSpacing: 1, background: C.goldPale + "80", padding: "4px 14px", borderRadius: 4, display: "inline-block", marginBottom: 4 }}>
                ★ ПРОДЛЕНО ДО
              </div>
              {subExpiry && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 13, color: C.text, marginTop: 4 }}>{subExpiry}</div>}
            </div>
          )}
        </div>

        <div style={{ position: "absolute", bottom: 0, right: 0, zIndex: 1, pointerEvents: "none", width: "55%" }}>
          <img src="/InShot_20260524_221645239.png" alt="" style={{ width: "100%", height: "auto", display: "block" }} />
        </div>
      </div>



      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textLight, textAlign: "center", padding: "16px 0" }}>
        <span style={{ color: C.cyanDim, cursor: "pointer" }} onClick={() => openExternalLink(window.location.origin + "/privacy.html")}>Политика</span>
        {" · "}
        <span style={{ color: C.cyanDim, cursor: "pointer" }} onClick={() => setShowAbout(true)}>О приложении</span>
      </div>

      {showSettings && (
        <SettingsModal
          C={C} profile={profile} onClose={() => setShowSettings(false)} onSave={onSettings}
          themeName={themeName} onToggleTheme={onToggleTheme}
          allFoodLog={allFoodLog} weightLog={weightLog} favorites={favorites}
          onLogout={onLogout}
        />
      )}

      {showAbout && (
        <AboutModal C={C} onClose={() => setShowAbout(false)} />
      )}

      {showPayment && (
        <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) { setShowPayment(false); setPaymentStep("form"); } }}>
          <div className="modal" style={{ maxWidth: 360 }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2, marginBottom: 12 }}>
              {paymentStep === "form" ? "ЭЛЛЕС / ОПЛАТА" : paymentStep === "processing" ? "ЭЛЛЕС / ОБРАБОТКА" : "ЭЛЛЕС / ГОТОВО"}
            </div>
            {paymentStep === "form" && (
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 12 }}>
                  {paymentPlan === "month" ? "PRO МЕСЯЦ · 149 ₽" : "PRO ГОД · 1 290 ₽"}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <input value={card.number} onChange={e => setCard(c => ({ ...c, number: e.target.value }))} placeholder="Номер карты" maxLength={19}
                    style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "12px 14px", fontFamily: "'Share Tech Mono',monospace", fontSize: 14, color: C.text, outline: "none" }} />
                  <div style={{ display: "flex", gap: 10 }}>
                    <input value={card.expiry} onChange={e => setCard(c => ({ ...c, expiry: e.target.value }))} placeholder="ММ/ГГ" maxLength={5}
                      style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "12px 14px", fontFamily: "'Share Tech Mono',monospace", fontSize: 14, color: C.text, outline: "none" }} />
                    <input value={card.cvc} onChange={e => setCard(c => ({ ...c, cvc: e.target.value }))} placeholder="CVC" maxLength={4}
                      style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "12px 14px", fontFamily: "'Share Tech Mono',monospace", fontSize: 14, color: C.text, outline: "none" }} />
                  </div>
                  <button onClick={handlePay} className="tap"
                    style={{ background: C.cosmic, border: "none", borderRadius: 10, padding: 14, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1, marginTop: 8 }}>
                    ОПЛАТИТЬ
                  </button>
                  <button onClick={() => { setShowPayment(false); setPaymentStep("form"); }}
                    style={{ background: "none", border: "none", color: C.textMuted, fontSize: 12, cursor: "pointer", padding: 8 }}>
                    Отмена
                  </button>
                </div>
              </div>
            )}
            {paymentStep === "processing" && (
              <div style={{ textAlign: "center", padding: 20 }}>
                <div style={{ width: 40, height: 40, border: "3px solid " + C.border, borderTopColor: C.cosmic, borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
                <div style={{ fontSize: 14, color: C.textMuted }}>Обработка платежа...</div>
              </div>
            )}
            {paymentStep === "done" && (
              <div style={{ textAlign: "center", padding: 20 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.success, marginBottom: 8 }}>ОПЛАЧЕНО!</div>
                <div style={{ fontSize: 13, color: C.textMuted, marginBottom: 16 }}>Добро пожаловать в PRO!</div>
                <button onClick={handlePaymentDone}
                  style={{ background: C.cyan, border: "none", borderRadius: 10, padding: "10px 24px", color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                  НАЧАТЬ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
