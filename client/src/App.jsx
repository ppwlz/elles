import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from "@capacitor/core";
import { Health } from "@capgo/capacitor-health";
import { useLocalStorage, safeLS, todayKey, getGoalKcal, getMacros, calcGoalKcal, calcMacros, requestNotifPermission } from './utils';
import { NAV } from './constants';
import { TL, TD, cssGen } from './theme';
import HomeScreen from './components/HomeScreen';
import FastingTabScreen from './components/FastingTabScreen';
import ProgressScreen from './components/ProgressScreen';
import PremiumScreen from './components/PremiumScreen';
import NavIcon from './components/NavIcon';
import EllesAvatar from './components/Avatar';
import FastingModal from './components/FastingModal';
import AuthScreen from './AuthScreen';
import OnboardingScreen from './components/OnboardingScreen';
import { isAuthenticated, getAuth, logout } from './api';

export default function App() {
  const [profile, setProfile] = useLocalStorage("elles_profile", null);
  const [allFoodLog, setAllFoodLog] = useLocalStorage("elles_foodlog", []);
  const [fast, setFast] = useLocalStorage("elles_fast", null);
  const [water, setWater] = useLocalStorage("elles_water", { date: todayKey(), ml: 0 });
  const [weightLog, setWeightLog] = useLocalStorage("elles_weightlog", []);
  const [streak, setStreak] = useLocalStorage("elles_streak", { count: 0, lastCompleted: null });
  const [premium, setPremium] = useLocalStorage("elles_premium", { active: false, trialUsed: false, photoDate: "", photoCount: 0 });
  const [favorites, setFavorites] = useLocalStorage("elles_favorites", []);
  const [fastCount, setFastCount] = useLocalStorage("elles_fast_count", 0);
  const [badges, setBadges] = useLocalStorage("elles_badges", []);
  const [waterDays, setWaterDays] = useLocalStorage("elles_water_days", 0);
  const [reminders, setReminders] = useLocalStorage("elles_reminders", {
    breakfast: { on: true, time: "08:00" },
    lunch: { on: true, time: "13:00" },
    dinner: { on: true, time: "19:00" },
    water: { on: true, time: "02:00" },
    weigh: { on: false, time: "08:00" },
  });
  const [sentReminders, setSentReminders] = useLocalStorage("elles_sent_reminders", { date: "", ids: [] });
  const [themeName, setThemeName] = useLocalStorage("elles_theme", "light");
  const C = themeName === "light" ? TL : TD;

  const [screen, setScreen] = useState("home");
  const [showFasting, setShowFasting] = useState(false);
  const [showFirstSteps, setShowFirstSteps] = useState(!safeLS.getItem("elles_first_steps_shown"));
  const [healthState, setHealthState] = useLocalStorage("elles_health_state", Capacitor.isNativePlatform() ? "ready" : "web");
  const [healthSteps, setHealthSteps] = useLocalStorage("elles_health_steps", 0);
  const [healthCalories, setHealthCalories] = useLocalStorage("elles_health_calories", 0);
  const [healthPulse, setHealthPulse] = useLocalStorage("elles_health_pulse", null);
  const [healthRestHr, setHealthRestHr] = useLocalStorage("elles_health_resthr", null);
  const [healthError, setHealthError] = useLocalStorage("elles_health_error", null);

  const connectHealth = useCallback(async () => {
    setHealthState("connecting");
    setHealthError(null);
    try {
      const avail = await Health.isAvailable();
      if (!avail.available) {
        setHealthError("Health Connect не установлен. Установи Health Connect из Google Play.");
        setHealthState("ready");
        return;
      }
      const auth = await Health.requestAuthorization({ read: ["steps", "heartRate", "totalCalories", "restingHeartRate"], write: [] });
      if (auth.readDenied?.includes("steps")) {
        setHealthError("Нет доступа к шагам. Разреши доступ в Health Connect.");
        setHealthState("ready");
        return;
      }
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const stepResult = await Health.queryAggregated({
        dataType: "steps", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "sum",
      });
      setHealthSteps(Math.round(stepResult.samples?.[0]?.value || 0));
      try {
        const hrResult = await Health.queryAggregated({
          dataType: "heartRate", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "average",
        });
        setHealthPulse(Math.round(hrResult.samples?.[0]?.value || 0) || null);
      } catch {}
      try {
        const calResult = await Health.queryAggregated({
          dataType: "totalCalories", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "sum",
        });
        setHealthCalories(Math.round(calResult.samples?.[0]?.value || 0));
      } catch {}
      try {
        const rhrResult = await Health.queryAggregated({
          dataType: "restingHeartRate", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "average",
        });
        setHealthRestHr(Math.round(rhrResult.samples?.[0]?.value || 0) || null);
      } catch {}
      setHealthState("connected");
    } catch (e) {
      setHealthError(e.message || "Ошибка подключения");
      setHealthState("ready");
    }
  }, []);

  useEffect(() => {
    if (healthState !== "connected") return;
    const refresh = async () => {
      try {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const stepResult = await Health.queryAggregated({
          dataType: "steps", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "sum",
        });
        setHealthSteps(Math.round(stepResult.samples?.[0]?.value || 0));
        try {
          const hrResult = await Health.queryAggregated({
            dataType: "heartRate", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "average",
          });
          setHealthPulse(Math.round(hrResult.samples?.[0]?.value || 0) || null);
        } catch {}
        try {
          const calResult = await Health.queryAggregated({
            dataType: "totalCalories", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "sum",
          });
          setHealthCalories(Math.round(calResult.samples?.[0]?.value || 0));
        } catch {}
        try {
          const rhrResult = await Health.queryAggregated({
            dataType: "restingHeartRate", startDate: start.toISOString(), endDate: now.toISOString(), aggregation: "average",
          });
          setHealthRestHr(Math.round(rhrResult.samples?.[0]?.value || 0) || null);
        } catch {}
      } catch {}
    };
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [healthState]);
  const [showNotifPerm, setShowNotifPerm] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authUser, setAuthUser] = useState(() => getAuth());
  const today = todayKey();

  useEffect(() => {
    if (!authChecked) setAuthChecked(true);
  }, [authChecked]);

  useEffect(() => {
    document.body.className = themeName === "dark" ? "dk" : "";
  }, [themeName]);

  const toggleTheme = useCallback(() => setThemeName(t => t === "dark" ? "light" : "dark"), [setThemeName]);

  useEffect(() => {
    if (water && water.date !== today) setWater({ date: today, ml: 0 });
  }, [today, water?.date, setWater]);

  useEffect(() => {
    if (premium && premium.photoDate !== today) setPremium(p => ({ ...p, photoDate: today, photoCount: 0 }));
  }, [today, premium?.photoDate, setPremium]);

  const foodLog = Array.isArray(allFoodLog) ? allFoodLog.filter(f => f && f.date === today) : [];
  const macros = getMacros(profile);
  const goalKcal = getGoalKcal(profile);

  const addFood = item => {
    const entry = {
      ...item,
      _id: Date.now() + '-' + Math.random().toString(36).slice(2),
      date: today,
      meal: item.meal || "Перекус",
      time: item.time || new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }),
    };
    setAllFoodLog(log => Array.isArray(log) ? log.concat([entry]) : [entry]);
    if (item.source === "photo") {
      setPremium(p => ({ ...p, photoCount: (p ? p.photoCount : 0) + 1 }));
    }
  };

  const deleteFood = id => setAllFoodLog(log => Array.isArray(log) ? log.filter(f => f._id !== id) : []);

  const updateFood = updated => setAllFoodLog(log => Array.isArray(log) ? log.map(f => f._id === updated._id ? updated : f) : []);

  const toggleFav = item => {
    const name = item.name;
    setFavorites(favs => {
      const arr = Array.isArray(favs) ? favs : [];
      const exists = arr.find(f => f.name === name);
      if (exists) return arr.filter(f => f.name !== name);
      return arr.concat([{
        name: item.name,
        calories_per_100g: item.calories_per_100g,
        protein: item.protein,
        fat: item.fat,
        carbs: item.carbs,
        estimated_weight_g: item.estimated_weight_g,
        total_calories: item.total_calories,
        meal: item.meal,
      }]);
    });
  };

  const startFast = protocol => {
    setFast({ protocol, startTime: Date.now() });
  };

  const stopFast = () => {
    const yKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (!streak || streak.lastCompleted !== today) {
      setStreak({
        count: streak && streak.lastCompleted === yKey ? (streak.count || 0) + 1 : 1,
        lastCompleted: today,
      });
    }
    setFastCount(c => (c || 0) + 1);
    setFast(null);
  };

  const addWater = () => {
    setWater(w => {
      const newMl = Math.min((w ? w.ml : 0) + 250, 2000);
      if (newMl >= 2000 && (w ? w.ml : 0) < 2000) setWaterDays(d => (d || 0) + 1);
      return { ...w, ml: newMl };
    });
  };

  const removeWater = () => setWater(w => ({ ...w, ml: Math.max((w ? w.ml : 0) - 250, 0) }));

  const saveWeight = w => {
    const weight = parseFloat(w);
    if (!weight) return;
    setWeightLog(log => Array.isArray(log) ? log.filter(e => e.date !== today).concat([{ date: today, weight }]).sort((a, b) => a.date.localeCompare(b.date)) : [{ date: today, weight }]);
  };

  const updateProfile = np => {
    setProfile(np);
    if (!safeLS.getItem("elles_created")) safeLS.setItem("elles_created", String(Date.now()));
    if (np.weight && parseFloat(np.weight) !== parseFloat(profile ? profile.weight : 0)) saveWeight(np.weight);
  };

  const activateTrial = (plan) => {
    const days = plan === "year" ? 365 : 30;
    const expiry = new Date(Date.now() + days * 86400000).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
    setPremium(p => ({ ...p, active: true, trialUsed: true, expiry }));
  };

  const handleAuth = (data) => {
    setAuthUser(data);
  };

  const handleLogout = () => {
    logout();
  };

  const safeStreak = streak && typeof streak.count === "number" ? streak : { count: 0, lastCompleted: null };
  const safeWater = water && typeof water.ml === "number" ? water : { date: today, ml: 0 };
  const safePremium = premium && typeof premium.active === "boolean" ? premium : { active: false, trialUsed: false, photoDate: "", photoCount: 0 };

  useEffect(() => {
    const checkReminders = () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const curTime = hh + ":" + mm;
      const rm = reminders || {};
      const todaySent = sentReminders && sentReminders.date === today ? sentReminders.ids : [];
      const labels = {
        breakfast: "Завтрак",
        lunch: "Обед",
        dinner: "Ужин",
        water: "Время выпить воды!",
        weigh: "Не забудь взвеситься",
      };
      const notify = key => {
        if (rm[key]?.on && rm[key].time === curTime && todaySent.indexOf(key) === -1) {
          new Notification("Эллес", { body: labels[key] });
          setSentReminders(sr => ({ date: today, ids: [...((sr && sr.date === today ? sr.ids : [])), key] }));
        }
      };
      notify("breakfast"); notify("lunch"); notify("dinner"); notify("weigh"); notify("water");
    };
    const id = setInterval(checkReminders, 60000);
    return () => clearInterval(id);
  }, [reminders, today, sentReminders, setSentReminders]);

  if (!isAuthenticated()) {
    return <AuthScreen C={C} onAuth={handleAuth} themeName={themeName} />;
  }

  if (!profile) {
    if (!showNotifPerm) {
      return (
        <div>
          <OnboardingScreen
            onComplete={p => {
              if (!p.dailyKcal) {
                const kcal = calcGoalKcal(p);
                const macros = calcMacros(p, kcal);
                p.dailyKcal = kcal;
                p.dailyProtein = macros.protein;
                p.dailyFat = macros.fat;
                p.dailyCarbs = macros.carbs;
              }
              setProfile(p);
              if (!safeLS.getItem("elles_created")) safeLS.setItem("elles_created", String(Date.now()));
              if (p.weight) setWeightLog([{ date: today, weight: parseFloat(p.weight) }]);
              setShowNotifPerm(true);
            }}
          />
        </div>
      );
    }
    return (
      <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, textAlign: "center" }}>
        <div style={{ width: 80, height: 96, marginBottom: 16 }}>
          <EllesAvatar C={C} size={80} />
        </div>
        <div style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 8 }}>СИСТЕМА ГОТОВА ✓</div>
        <div style={{ fontSize: 14, color: C.textMuted, marginBottom: 24, lineHeight: 1.5 }}>Разреши уведомления, чтобы не пропустить приёмы пищи и голодание</div>
        <button onClick={() => { requestNotifPermission(); setShowNotifPerm(false); }} className="tap"
          style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 12, padding: 15, color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1, marginBottom: 10 }}>
          РАЗРЕШИТЬ УВЕДОМЛЕНИЯ
        </button>
        <button onClick={() => setShowNotifPerm(false)}
          style={{ width: "100%", background: "none", border: "1px solid " + C.border, borderRadius: 12, padding: 13, color: C.textMuted, fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
          Позже
        </button>
      </div>
    );
  }

  const renderScreen = () => {
    try {
      switch (screen) {
        case "home":
          return <HomeScreen C={C} onNav={setScreen} foodLog={foodLog} allFoodLog={allFoodLog} fast={fast} onFastOpen={() => setShowFasting(true)} streak={safeStreak} water={safeWater} onAddWater={addWater} onRemoveWater={removeWater} profile={profile} weightLog={Array.isArray(weightLog) ? weightLog : []} macros={macros} goalKcal={goalKcal} onAddFood={addFood} onDeleteFood={deleteFood} onUpdateFood={updateFood} photoCount={safePremium.photoCount || 0} premium={safePremium} favorites={Array.isArray(favorites) ? favorites : []} onToggleFav={toggleFav} healthState={healthState} healthSteps={healthSteps} healthCalories={healthCalories} healthPulse={healthPulse} healthRestHr={healthRestHr} healthError={healthError} onConnectHealth={connectHealth} />;
        case "fasting":
          return <FastingTabScreen C={C} fast={fast} onStart={startFast} onStop={stopFast} profile={profile} />;
        case "progress":
          return <ProgressScreen C={C} profile={profile} weightLog={Array.isArray(weightLog) ? weightLog : []} onSaveWeight={saveWeight} allFoodLog={allFoodLog} streak={safeStreak} goalKcal={goalKcal} fastCount={fastCount || 0} waterDays={waterDays || 0} badges={Array.isArray(badges) ? badges : []} onBadges={setBadges} premium={safePremium} />;
        case "premium":
          return <PremiumScreen C={C} premium={safePremium} onActivateTrial={activateTrial} profile={profile} onSettings={updateProfile} themeName={themeName} onToggleTheme={toggleTheme} allFoodLog={allFoodLog} weightLog={Array.isArray(weightLog) ? weightLog : []} favorites={Array.isArray(favorites) ? favorites : []} fastCount={fastCount || 0} waterDays={waterDays || 0} onLogout={handleLogout} />;
        default:
          return null;
      }
    } catch (e) {
      return (
        <div style={{ padding: 32, textAlign: "center" }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.danger, letterSpacing: 2 }}>ERROR</div>
          <div style={{ fontSize: 12, color: C.textMuted }}>{String(e)}</div>
        </div>
      );
    }
  };

  return (
    <div>
      <style>{cssGen(C)}</style>
      <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: C.bg, position: "relative", overflowX: "hidden" }}>
        <div key={screen}>{renderScreen()}</div>
        <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 420, background: C.bg + "ee", backdropFilter: "blur(16px)", borderTop: "1px solid " + C.border, padding: "10px 0 24px", zIndex: 100 }}>
          <div style={{ display: "flex", justifyContent: "space-around" }}>
            {NAV.map(item => {
              const active = screen === item.id;
              return (
                <button key={item.id} onClick={() => setScreen(item.id)}
                  style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, opacity: active ? 1 : 0.38, transition: "opacity .2s" }}>
                  <NavIcon C={C} id={item.id} active={active} />
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, letterSpacing: 1.5, color: active ? (item.id === "premium" ? C.gold : C.cyan) : C.textMuted }}>{item.label}</div>
                  {active && <div style={{ width: 16, height: 1.5, background: item.id === "premium" ? C.gold : C.cyan, borderRadius: 1 }} />}
                </button>
              );
            })}
          </div>
        </div>
        {showFasting && <FastingModal C={C} fast={fast} onClose={() => setShowFasting(false)} onStart={p => { startFast(p); setShowFasting(false); }} onStop={stopFast} profile={profile} />}
        {showFirstSteps && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ background: C.surface, borderRadius: 16, padding: 24, maxWidth: 340, width: "100%", textAlign: "center" }}>
              <div style={{ fontSize: 28, marginBottom: 16 }}>🎯</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 16 }}>Вот твой первый шаг</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20, textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, background: C.bgAlt, borderRadius: 10 }}>
                  <span style={{ fontSize: 20 }}>🍽️</span>
                  <div><div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Добавь еду</div><div style={{ fontSize: 11, color: C.textMuted }}>Запиши хотя бы один приём пищи</div></div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, background: C.bgAlt, borderRadius: 10 }}>
                  <span style={{ fontSize: 20 }}>⏱️</span>
                  <div><div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Запусти голодание</div><div style={{ fontSize: 11, color: C.textMuted }}>Выбери режим и нажми старт</div></div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, background: C.bgAlt, borderRadius: 10 }}>
                  <span style={{ fontSize: 20 }}>⚖️</span>
                  <div><div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Взвешивайся каждое утро</div><div style={{ fontSize: 11, color: C.textMuted }}>Замеры — ключ к прогрессу</div></div>
                </div>
              </div>
              <button onClick={() => { setShowFirstSteps(false); safeLS.setItem("elles_first_steps_shown", "1"); }} className="tap"
                style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 10, padding: 13, color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
                ПОЕХАЛИ!
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
