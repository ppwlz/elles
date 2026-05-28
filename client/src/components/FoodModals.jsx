import { useState, useEffect, useRef } from 'react';
import { API_BASE, FREE_PHOTO_PER_DAY, FOOD_DB, RECIPES, MEAL_PLANS, MEALS } from '../constants';
import { buildFoodItem } from '../utils';

export function AddFoodModal({ C, onClose, onAdd, meal, photoCount, premium }) {
  const [tab, setTab] = useState("photo");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualKcal, setManualKcal] = useState("");
  const [manualProtein, setManualProtein] = useState("");
  const [manualFat, setManualFat] = useState("");
  const [manualCarbs, setManualCarbs] = useState("");
  const [manualWeight, setManualWeight] = useState("100");
  const [barcodeInput, setBarcodeInput] = useState("");
  const fileRef = useRef();
  const videoRef = useRef();
  const scanRef = useRef();
  const streamRef = useRef();
  const canUsePhoto = (premium && premium.active) ? true : (photoCount || 0) < FREE_PHOTO_PER_DAY;

  const recognizePhoto = async (file) => {
    if (!canUsePhoto) { setError("Лимит фото исчерпан."); return; }
    setLoading(true); setError(""); setResult(null);
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const mtype = file.type || "image/jpeg";
      const resp = await fetchWithTimeout(`${API_BASE}/analyze-food-photo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64, mimeType: mtype }),
      });
      const data = await resp.json();
      if (data.error) setError(data.error);
      else if (data.result) {
        const json = data.result;
        if (json.error) setError(json.error); else setResult(json);
      } else setError("Ошибка сервера.");
    } catch { setError("Ошибка распознавания."); }
    setLoading(false);
  };

  const stopCamera = () => {
    if (scanRef.current) cancelAnimationFrame(scanRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
  };

  const lookupBarcode = async (code) => {
    setLoading(true); setError("Код: " + code + " — поиск...");
    try {
      const resp = await fetch(`https://world.openfoodfacts.org/api/v0/product/${code}.json`);
      const data = await resp.json();
      if (data.status === 1 && data.product) {
        const p = data.product, n = p.nutriments || {};
        setResult({
          name: p.product_name_ru || p.product_name || "Продукт " + code,
          calories_per_100g: Math.round(n["energy-kcal_100g"] || 0),
          protein: Math.round((n.proteins_100g || 0) * 10) / 10,
          fat: Math.round((n.fat_100g || 0) * 10) / 10,
          carbs: Math.round((n.carbohydrates_100g || 0) * 10) / 10,
          estimated_weight_g: 100,
          total_calories: Math.round(n["energy-kcal_100g"] || 0),
        });
        setError("");
      } else setError("Продукт " + code + " не найден.");
    } catch { setError("Ошибка запроса."); }
    setLoading(false);
  };

  useEffect(() => {
    if (tab === "barcode") {
      (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
          streamRef.current = stream;
          if (videoRef.current) videoRef.current.srcObject = stream;
          if (typeof window !== "undefined" && "BarcodeDetector" in window) {
            const d = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a"] });
            const detect = async () => {
              if (!videoRef.current || !streamRef.current) return;
              try {
                const bc = await d.detect(videoRef.current);
                if (bc.length > 0) { stopCamera(); lookupBarcode(bc[0].rawValue); }
                else scanRef.current = requestAnimationFrame(detect);
              } catch { scanRef.current = requestAnimationFrame(detect); }
            };
            scanRef.current = requestAnimationFrame(detect);
          } else setError("Сканер не поддерживается.");
        } catch { setError("Нет доступа к камере."); }
      })();
    }
    return () => stopCamera();
  }, [tab]);

  const addToLog = () => {
    if (!result) return;
    onAdd({ ...result, source: "photo", meal, time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }) });
    onClose();
  };
  const addManual = () => {
    if (!manualName || !manualKcal) return;
    const w = parseFloat(manualWeight) || 100;
    onAdd({
      name: manualName, source: "manual", calories_per_100g: parseFloat(manualKcal) || 0,
      protein: parseFloat(manualProtein) || 0, fat: parseFloat(manualFat) || 0, carbs: parseFloat(manualCarbs) || 0,
      estimated_weight_g: w, total_calories: Math.round((parseFloat(manualKcal) || 0) * w / 100),
      meal, time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }),
    });
    onClose();
  };
  const mis = { width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8,
    padding: "11px 12px", fontFamily: "'Share Tech Mono',monospace", fontSize: 13, color: C.text, outline: "none" };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <Header title="ДОБАВИТЬ ЕДУ" sub={meal?.toUpperCase()} onClose={onClose} C={C} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {[{ id: "photo", label: "Фото ИИ", icon: "🪄", desc: "Сфотографируй еду — ИИ определит калории" }, { id: "barcode", label: "Штрихкод", icon: "⫼", desc: "Отсканируй штрихкод продукта" }, { id: "manual", label: "Вручную", icon: "✍️", desc: "Заполни данные вручную" }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14, border: "2px solid " + (tab === t.id ? C.cyan : C.border),
                background: tab === t.id ? C.cyanPale : C.bgAlt, cursor: "pointer", transition: "all .15s" }}>
              <span style={{ fontSize: 24, width: 36, textAlign: "center", flexShrink: 0 }}>{t.icon}</span>
              <div style={{ flex: 1, textAlign: "left" }}>
                <div style={{ fontFamily: "'Rajdhani',sans-serif", fontSize: 13, fontWeight: 700, color: tab === t.id ? C.cyan : C.textMuted, letterSpacing: 0.5 }}>{t.label}</div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textLight, letterSpacing: 0.3, marginTop: 2 }}>{t.desc}</div>
              </div>
            </button>
          ))}
        </div>
        {tab === "photo" && (
          <div>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }}
              onChange={e => { if (e.target.files[0]) recognizePhoto(e.target.files[0]); }} />
            {!result && !loading && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <button onClick={() => canUsePhoto ? fileRef.current.click() : setError("Лимит фото исчерпан")} className="tap"
                  style={{ background: canUsePhoto ? C.cyan : C.border, border: "none", borderRadius: 12, padding: 18,
                    color: canUsePhoto ? "#000" : "#5A7A96", fontSize: 14, fontWeight: 700, cursor: canUsePhoto ? "pointer" : "default", letterSpacing: 1 }}>
                  СФОТОГРАФИРОВАТЬ ЕДУ</button>
                <div style={{ fontSize: 11, color: C.textMuted, textAlign: "center" }}>
                  {canUsePhoto ? "ИИ определит калории / " + (FREE_PHOTO_PER_DAY - (photoCount || 0)) + " фото осталось" : "Безлимит — в PRO"}</div>
              </div>
            )}
            {loading && <div style={{ textAlign: "center", padding: 24 }}>
              <div style={{ width: 40, height: 40, border: "3px solid " + C.border, borderTopColor: C.cyan,
                borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
              <div style={{ color: C.textMuted, fontSize: 13 }}>Эллес анализирует...</div>
            </div>}
            {error && <div style={{ background: C.warnPale, border: "1px solid " + C.warn, borderRadius: 8, padding: 10, fontSize: 12, color: C.warn, marginTop: 8 }}>{error}</div>}
            {result && <ResultBlock C={C} result={result} onAdd={addToLog} />}
          </div>
        )}
        {tab === "barcode" && (
          <div>
            <div style={{ position: "relative", marginBottom: 12, borderRadius: 10, overflow: "hidden", background: "#000", minHeight: 180 }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", maxHeight: 200, objectFit: "cover" }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 200, height: 80, border: "2px solid " + C.cyan, borderRadius: 4 }} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input value={barcodeInput} onChange={e => setBarcodeInput(e.target.value)} placeholder="Введи штрихкод..."
                style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "10px 12px",
                  fontFamily: "'Share Tech Mono',monospace", fontSize: 12, color: C.text, outline: "none" }} />
              <button onClick={() => barcodeInput && lookupBarcode(barcodeInput)} className="tap"
                style={{ background: C.cyan, border: "none", borderRadius: 8, padding: "10px 16px", color: "#000", fontWeight: 700, cursor: "pointer" }}>Искать</button>
            </div>
            {error && <div style={{ background: C.warnPale, border: "1px solid " + C.warn, borderRadius: 8, padding: 10, fontSize: 12, color: C.warn }}>{error}</div>}
            {result && <ResultBlock C={C} result={result} onAdd={addToLog} />}
          </div>
        )}
        {tab === "manual" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input value={manualName} onChange={e => setManualName(e.target.value)} placeholder="Название"
                style={{ flex: 1, ...mis, fontFamily: "'Rajdhani',sans-serif", fontSize: 13, fontWeight: 600 }} />
              <button onClick={() => {
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR) { setError("Голосовой ввод не поддерживается"); return; }
                const r = new SR(); r.lang = "ru-RU"; r.interimResults = false;
                r.onresult = e => { const t = e.results[0][0].transcript; setManualName(t); };
                r.onerror = () => setError("Не удалось распознать речь");
                r.start();
              }} className="tap"
                style={{ width: 40, height: 40, flexShrink: 0, background: C.cyanPale, border: "1px solid " + C.cyan, borderRadius: 8, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>🎤</button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: C.textMuted, marginBottom: 3 }}>ККАЛ/100г</div>
                <input type="number" value={manualKcal} onChange={e => setManualKcal(e.target.value)} placeholder="0" style={mis} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: C.textMuted, marginBottom: 3 }}>ГРАММЫ</div>
                <input type="number" value={manualWeight} onChange={e => setManualWeight(e.target.value)} placeholder="100" style={mis} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {[{label:"Б/100г", key:manualProtein, set:setManualProtein, color:C.success},
                {label:"Ж/100г", key:manualFat, set:setManualFat, color:C.warn},
                {label:"У/100г", key:manualCarbs, set:setManualCarbs, color:C.silverBright}].map(f => (
                <div key={f.label} style={{ flex: 1 }}>
                  <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: f.color, marginBottom: 3 }}>{f.label}</div>
                  <input type="number" value={f.key} onChange={e => f.set(e.target.value)} placeholder="0" style={mis} />
                </div>
              ))}
            </div>
            <div style={{ background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 8, padding: "10px 12px",
              fontFamily: "'Share Tech Mono',monospace", fontSize: 12, color: C.cyan }}>
              = {Math.round((parseFloat(manualKcal) || 0) * (parseFloat(manualWeight) || 100) / 100)} ккал</div>
            <button onClick={addManual} className="tap" disabled={!manualName || !manualKcal}
              style={{ background: manualName && manualKcal ? C.cyan : C.border, border: "none", borderRadius: 10, padding: 14,
                color: manualName && manualKcal ? "#000" : "#5A7A96", fontSize: 13, fontWeight: 700, cursor: manualName && manualKcal ? "pointer" : "default", letterSpacing: 1 }}>ДОБАВИТЬ</button>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultBlock({ C, result, onAdd }) {
  return (
    <div style={{ marginTop: 12, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 12, padding: 14 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 8 }}>{result.name}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 12 }}>
        {[["ККАЛ", result.total_calories, C.cyan], ["БЕЛ", result.protein + "г", C.success], ["ЖИР", result.fat + "г", C.warn], ["УГЛ", result.carbs + "г", C.silverBright]].map(x => (
          <div key={x[0]} style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2 }}>{x[0]}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: x[2] }}>{x[1]}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 10, color: C.textMuted, fontFamily: "'Share Tech Mono',monospace", marginBottom: 10 }}>
        ~{result.estimated_weight_g}г / {result.calories_per_100g} ккал/100г</div>
      <button onClick={onAdd} className="tap"
        style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 10, padding: 13,
          color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>ДОБАВИТЬ В ДНЕВНИК</button>
    </div>
  );
}

export function EditFoodModal({ C, item, onSave, onDelete, onClose }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState({
    name: item.name || "",
    weight: String(item.estimated_weight_g || 100),
    kcalPer100: String(item.calories_per_100g || Math.round((item.total_calories || 0) / (item.estimated_weight_g || 100) * 100)),
    proteinPer100: String(Math.round((item.protein || 0) / (item.estimated_weight_g || 100) * 10000) / 10),
    fatPer100: String(Math.round((item.fat || 0) / (item.estimated_weight_g || 100) * 10000) / 10),
    carbsPer100: String(Math.round((item.carbs || 0) / (item.estimated_weight_g || 100) * 10000) / 10),
  });
  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const w = parseFloat(form.weight) || 100;
  const kp = parseFloat(form.kcalPer100) || 0;
  const pp = parseFloat(form.proteinPer100) || 0;
  const fp = parseFloat(form.fatPer100) || 0;
  const cp = parseFloat(form.carbsPer100) || 0;
  const totalKcal = Math.round(kp * w / 100);
  const totalP = Math.round(pp * w / 100) / 10;
  const totalF = Math.round(fp * w / 100) / 10;
  const totalC = Math.round(cp * w / 100) / 10;
  const save = () => {
    onSave({ ...item, name: form.name, estimated_weight_g: Math.round(w), calories_per_100g: Math.round(kp),
      total_calories: totalKcal, protein: totalP, fat: totalF, carbs: totalC });
    onClose();
  };
  const mis = { width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8,
    padding: "11px 12px", fontFamily: "'Share Tech Mono',monospace", fontSize: 13, color: C.text, outline: "none", textAlign: "center" };
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <Header title="РЕДАКТИРОВАТЬ ПОРЦИЮ" onClose={onClose} C={C} />
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <input value={form.name} onChange={e => upd("name", e.target.value)} placeholder="Название"
            style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "11px 12px",
              fontFamily: "'Rajdhani',sans-serif", fontSize: 14, fontWeight: 600, color: C.text, outline: "none" }} />
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: C.cyan, marginBottom: 3 }}>ВЕС (г)</div>
              <input type="number" value={form.weight} onChange={e => upd("weight", e.target.value)} style={mis} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: C.textMuted, marginBottom: 3 }}>ККАЛ/100г</div>
              <input type="number" value={form.kcalPer100} onChange={e => upd("kcalPer100", e.target.value)} style={mis} />
            </div>
          </div>
          <div style={{ background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 8, padding: "10px 12px",
            fontFamily: "'Share Tech Mono',monospace", fontSize: 14, color: C.cyan, textAlign: "center" }}>{totalKcal} ккал</div>
          <div style={{ display: "flex", gap: 8 }}>
            {[{label:"Б/100г", key:form.proteinPer100, set:v=>upd("proteinPer100",v), color:C.success},
              {label:"Ж/100г", key:form.fatPer100, set:v=>upd("fatPer100",v), color:C.warn},
              {label:"У/100г", key:form.carbsPer100, set:v=>upd("carbsPer100",v), color:C.silverBright}].map(f => (
              <div key={f.label} style={{ flex: 1 }}>
                <div style={{ fontSize: 9, fontFamily: "'Share Tech Mono',monospace", color: f.color, marginBottom: 3 }}>{f.label}</div>
                <input type="number" value={f.key} onChange={e => f.set(e.target.value)} style={mis} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.textMuted, justifyContent: "space-around" }}>
            <span style={{ color: C.success }}>Б: {totalP}г</span>
            <span style={{ color: C.warn }}>Ж: {totalF}г</span>
            <span style={{ color: C.silverBright }}>У: {totalC}г</span>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button onClick={() => { if (confirmDelete) { onDelete(item._id); onClose(); } else setConfirmDelete(true); }} className="tap"
              style={{ flex: 1, background: confirmDelete ? C.danger : C.dangerPale, border: "1px solid " + C.danger + "40",
                borderRadius: 10, padding: 13, color: confirmDelete ? "#fff" : C.danger, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              {confirmDelete ? "ПОДТВЕРДИТЬ" : "УДАЛИТЬ"}</button>
            <button onClick={save} className="tap"
              style={{ flex: 2, background: C.cyan, border: "none", borderRadius: 10, padding: 13, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>СОХРАНИТЬ</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RepeatYesterdayModal({ C, yesterdayItems, onAdd, onClose }) {
  const [selected, setSelected] = useState({});
  const toggle = id => setSelected(s => ({ ...s, [id]: !s[id] }));
  const addSelected = () => {
    let idx = 0;
    yesterdayItems.filter(item => selected[item._id]).forEach(item => {
      onAdd({ ...item, _id: Date.now() + '-' + idx++ + '-' + Math.random().toString(36).slice(2), date: todayKey(),
        time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }) });
    });
    onClose();
  };
  const hasSel = Object.values(selected).filter(Boolean).length;
  if (!yesterdayItems?.length) {
    return (
      <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal" style={{ textAlign: "center", padding: 24 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 10, color: C.textMuted, letterSpacing: 2 }}>ВЧЕРАШНИХ ЗАПИСЕЙ НЕТ</div>
          <button onClick={onClose} style={{ marginTop: 16, background: C.cyan, border: "none", borderRadius: 8, padding: "10px 24px", color: "#000", fontWeight: 700, cursor: "pointer" }}>ЗАКРЫТЬ</button>
        </div>
      </div>
    );
  }
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <Header title="ПОВТОРИТЬ ВЧЕРАШНИЙ ДЕНЬ" sub="Выбери что повторить" onClose={onClose} C={C} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {yesterdayItems.map(item => (
            <button key={item._id} onClick={() => toggle(item._id)} className="tap"
              style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, background: selected[item._id] ? C.cosmicPale : C.bgAlt,
                border: "1px solid " + (selected[item._id] ? C.cosmic : C.border), borderRadius: 8, cursor: "pointer", textAlign: "left", width: "100%" }}>
              <div style={{ width: 18, height: 18, borderRadius: 4, border: "1.5px solid " + (selected[item._id] ? C.cosmic : C.border),
                background: selected[item._id] ? C.cosmic : "transparent", display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0, color: "#fff", fontSize: 10, fontWeight: 700 }}>{selected[item._id] ? "✓" : ""}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{item.name}</div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{item.meal} / {item.total_calories} ккал</div>
              </div>
            </button>
          ))}
        </div>
        <button onClick={addSelected} disabled={!hasSel} className="tap"
          style={{ width: "100%", marginTop: 16, background: hasSel ? C.cyan : C.border, border: "none", borderRadius: 12, padding: 14,
            color: hasSel ? "#000" : "#5A7A96", fontSize: 14, fontWeight: 700, cursor: hasSel ? "pointer" : "default", letterSpacing: 1 }}>ДОБАВИТЬ ВЫБРАННОЕ</button>
      </div>
    </div>
  );
}

export function RecipesModal({ C, onAdd, premium, onClose }) {
  const [showPlans, setShowPlans] = useState(false);
  const [addMeal, setAddMeal] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const canUse = r => !r.pro || (premium && premium.active);
  const addRecipe = (r, meal) => {
    onAdd({
      name: r.name, calories_per_100g: Math.round(r.kcal / r.weight * 100), protein: r.protein, fat: r.fat, carbs: r.carbs,
      estimated_weight_g: r.weight, total_calories: r.kcal, meal: meal || r.meal,
      time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }),
    });
    setAddMeal(null);
  };
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <Header title="РЕЦЕПТЫ / ПЛАНЫ" sub="БИБЛИОТЕКА" onClose={onClose} C={C} />
        <TabBar tabs={[["recipes", "РЕЦЕПТЫ"], ["plans", "ПЛАНЫ"]]} active={showPlans ? "plans" : "recipes"} onChange={v => setShowPlans(v === "plans")} C={C} />
        {!showPlans ? (
          <div>
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Поиск рецепта..."
              style={{ width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "10px 12px",
                fontFamily: "'Rajdhani',sans-serif", fontSize: 13, fontWeight: 600, color: C.text, outline: "none", marginBottom: 10 }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {RECIPES.filter(r => !searchQ || r.name.toLowerCase().includes(searchQ.toLowerCase())).map(r => {
                const locked = !canUse(r);
                return (
                  <div key={r.id} style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: 12, opacity: locked ? 0.5 : 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                        {r.name}{locked && <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.gold, marginLeft: 6, border: "1px solid " + C.gold, padding: "1px 5px", borderRadius: 3 }}>PRO</span>}
                      </div>
                      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: C.cyan }}>{r.kcal}</div>
                    </div>
                    <div style={{ fontSize: 10, color: C.textMuted, marginBottom: 6 }}>{r.desc}</div>
                    <div style={{ display: "flex", gap: 10, fontFamily: "'Share Tech Mono',monospace", fontSize: 9 }}>
                      <span style={{ color: C.success }}>Б:{r.protein}г</span>
                      <span style={{ color: C.warn }}>Ж:{r.fat}г</span>
                      <span style={{ color: C.silverBright }}>У:{r.carbs}г</span>
                      <span style={{ color: C.textMuted }}>{r.weight}г</span>
                    </div>
                    {!locked && <button onClick={() => setAddMeal(r)} className="tap"
                      style={{ marginTop: 8, background: C.cyan, border: "none", borderRadius: 6, padding: "6px 12px", color: "#000", fontSize: 10, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>+ ДОБАВИТЬ</button>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {MEAL_PLANS.map(plan => (
              <div key={plan.id} style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{plan.name}</div>
                    <div style={{ fontSize: 10, color: C.textMuted }}>{plan.desc}</div>
                  </div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: C.cyan }}>{plan.kcal} ккал</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {plan.meals.map((m, i) => {
                    const r = RECIPES.find(x => x.id === m.ri);
                    return r ? <div key={i} style={{ fontSize: 10, color: C.textMuted }}>{m.meal}: {r.name} ({r.kcal} ккал)</div> : null;
                  })}
                </div>
                <button onClick={() => { plan.meals.forEach(m => { const r = RECIPES.find(x => x.id === m.ri); if (r) addRecipe(r, m.meal); }); onClose(); }} className="tap"
                  style={{ marginTop: 8, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 6, padding: "8px 12px", color: C.cosmic, fontSize: 10, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>ПРИМЕНИТЬ ПЛАН НА СЕГОДНЯ</button>
              </div>
            ))}
          </div>
        )}
        {addMeal && <MealPicker C={C} addMeal={addMeal} onSelect={(r, m) => addRecipe(r, m)} onClose={() => setAddMeal(null)} />}
      </div>
    </div>
  );
}

function MealPicker({ C, addMeal, onSelect, onClose }) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 210 }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ padding: "16px" }}>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 2, marginBottom: 10 }}>В КАКУЮ КАТЕГОРИЮ?</div>
        <div style={{ display: "flex", gap: 8 }}>
          {MEALS.map(m => (
            <button key={m} onClick={() => onSelect(addMeal, m)} className="tap"
              style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "10px 6px", color: C.text, fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{m}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FoodSearchModal({ C, onAdd, onClose }) {
  const [q, setQ] = useState("");
  const [w, setW] = useState("100");
  const [sel, setSel] = useState(null);
  const [pickMeal, setPickMeal] = useState(false);
  const [apiResults, setApiResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [apiError, setApiError] = useState(null);
  const timerRef = useRef(null);

  const local = !q.trim() ? [] : FOOD_DB.filter(f => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 15);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!q.trim() || q.trim().length < 2) {
      setApiResults([]); setSearching(false); setApiError(null);
      return;
    }
    const query = q.trim();
    const cacheKey = "off_" + query.toLowerCase().replace(/\s+/g, "_");
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const { data, ts } = JSON.parse(cached);
        if (Date.now() - ts < 86400000) { setApiResults(data); return; }
      }
    } catch {}
    setSearching(true);
    setApiError(null);
    timerRef.current = setTimeout(async () => {
      try {
        const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&json=1&lc=ru&page_size=25`;
        const resp = await fetchWithTimeout(url, {}, 8000);
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        const json = await resp.json();
        const items = (json.products || [])
          .filter(p => p.product_name && p.nutriments)
          .map(p => ({
            name: p.product_name_ru || p.product_name || "Продукт",
            cal: Math.round(p.nutriments["energy-kcal_100g"] || 0),
            pa: Math.round((p.nutriments.proteins_100g || 0) * 10) / 10,
            fa: Math.round((p.nutriments.fat_100g || 0) * 10) / 10,
            ca: Math.round((p.nutriments.carbohydrates_100g || 0) * 10) / 10,
            source: "off",
          }))
          .filter(item => item.cal > 0 || item.pa > 0 || item.fa > 0 || item.ca > 0)
          .slice(0, 20);
        setApiResults(items);
        try { localStorage.setItem(cacheKey, JSON.stringify({ data: items, ts: Date.now() })); } catch {}
      } catch {
        setApiError("Ошибка сети");
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [q]);

  const localNames = new Set(local.map(f => f.name.toLowerCase()));
  const apiFiltered = apiResults.filter(a => !localNames.has(a.name.toLowerCase()));
  const allResults = q.trim() && q.trim().length >= 2 ? [...local, ...apiFiltered] : local;

  const addSel = meal => {
    if (!sel) return;
    const gw = parseFloat(w) || 100;
    const sp = sel.pa != null ? sel.pa : sel.p;
    const sf = sel.fa != null ? sel.fa : sel.f;
    const sc = sel.ca != null ? sel.ca : sel.c;
    onAdd({
      name: sel.name, source: "search", calories_per_100g: sel.cal,
      protein: Math.round(sp * gw / 10) / 10, fat: Math.round(sf * gw / 10) / 10, carbs: Math.round(sc * gw / 10) / 10,
      estimated_weight_g: Math.round(gw), total_calories: Math.round(sel.cal * gw / 100),
      meal: meal || "Перекус", time: new Date().toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" }),
    });
    onClose();
  };
  if (pickMeal) {
    return (
      <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal">
          <Header title="ВЫБЕРИ ПРИЁМ ПИЩИ" onClose={onClose} C={C} />
          <div style={{ display: "flex", gap: 8 }}>
            {MEALS.map(m => (
              <button key={m} onClick={() => addSel(m)} className="tap"
                style={{ flex: 1, background: C.cyan, border: "none", borderRadius: 10, padding: 14, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>{m}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <Header title="ПОИСК ПРОДУКТА" onClose={onClose} C={C} />
        <input value={q} onChange={e => { setQ(e.target.value); setSel(null); }} placeholder="Название продукта..."
          style={{ width: "100%", background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 10, padding: "12px 14px",
            fontFamily: "'Rajdhani',sans-serif", fontSize: 15, fontWeight: 600, color: C.text, outline: "none", marginBottom: 10 }} />
        {searching && <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, textAlign: "center", padding: "6px 0" }}>Поиск в Open Food Facts...</div>}
        {allResults.length > 0 && !sel && (
          <div style={{ maxHeight: 240, overflowY: "auto", marginBottom: 10, border: "1px solid " + C.border, borderRadius: 10, background: C.bgAlt }}>
            {allResults.map((f, i) => {
              const isApi = f.source === "off";
              const sp = f.pa != null ? f.pa : f.p;
              const sf = f.fa != null ? f.fa : f.f;
              const sc = f.ca != null ? f.ca : f.c;
              return (
                <button key={i} onClick={() => setSel(f)} className="tap"
                  style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px",
                    background: i % 2 === 0 ? "transparent" : C.surface, border: "none", borderBottom: "1px solid " + C.border, cursor: "pointer", textAlign: "left" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
                    <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>Б:{sp} Ж:{sf} У:{sc}{isApi && <span style={{ color: C.cyanDim }}> · OFF</span>}</div>
                  </div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 14, fontWeight: 700, color: C.cyan, flexShrink: 0, marginLeft: 8 }}>{f.cal}</div>
                </button>
              );
            })}
          </div>
        )}
        {apiError && allResults.length === 0 && !sel && (
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.danger, textAlign: "center", padding: "6px 0", marginBottom: 4 }}>{apiError}</div>
        )}
        {sel && (
          <div style={{ background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 12, padding: 14, marginBottom: 12 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 8 }}>{sel.name}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
              {[["ККАЛ/100г", sel.cal, C.cyan], ["БЕЛ", (sel.pa != null ? sel.pa : sel.p) + "г", C.success], ["ЖИР", (sel.fa != null ? sel.fa : sel.f) + "г", C.warn], ["УГЛ", (sel.ca != null ? sel.ca : sel.c) + "г", C.silverBright]].map(x => (
                <div key={x[0]} style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 1 }}>{x[0]}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: x[2] }}>{x[1]}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted }}>ВЕС (г)</div>
              <input type="number" value={w} onChange={e => setW(e.target.value)}
                style={{ flex: 1, background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 8, padding: "8px 10px",
                  fontFamily: "'Share Tech Mono',monospace", fontSize: 16, fontWeight: 700, color: C.text, outline: "none", textAlign: "center" }} />
            </div>
            <div style={{ background: C.bgAlt, borderRadius: 8, padding: "8px 12px", fontFamily: "'Share Tech Mono',monospace", fontSize: 14, color: C.cyan, textAlign: "center", marginBottom: 10 }}>
              = {Math.round((sel.cal || 0) * (parseFloat(w) || 100) / 100)} ккал</div>
            <button onClick={() => setPickMeal(true)} className="tap"
              style={{ width: "100%", background: C.cyan, border: "none", borderRadius: 10, padding: 13, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>ВЫБРАТЬ ПРИЁМ ПИЩИ →</button>
          </div>
        )}
        {q.trim().length >= 2 && allResults.length === 0 && !sel && !searching && (
          <div style={{ textAlign: "center", padding: 20, color: C.textMuted, fontSize: 13 }}>Ничего не найдено</div>
        )}
        {q.trim().length < 2 && (
          <div style={{ textAlign: "center", padding: "20px 0", color: C.textLight, fontSize: 11, fontFamily: "'Share Tech Mono',monospace" }}>-- введи минимум 2 символа --</div>
        )}
      </div>
    </div>
  );
}

// Shared sub-components
function Header({ title, sub, onClose, C }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
      <div>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted, letterSpacing: 2 }}>{title}</div>
        {sub && <div style={{ fontSize: 16, fontWeight: 700, color: C.text, letterSpacing: 1 }}>{sub}</div>}
      </div>
      <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, color: C.textMuted, cursor: "pointer" }}>x</button>
    </div>
  );
}

function TabBar({ tabs, active, onChange, C }) {
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 14, background: C.bgAlt, borderRadius: 10, padding: 4 }}>
      {tabs.map(t => (
        <button key={t[0]} onClick={() => onChange(t[0])}
          style={{ flex: 1, padding: "8px 4px", borderRadius: 7, border: "none", background: active === t[0] ? C.surface : "none",
            fontFamily: "'Rajdhani',sans-serif", fontSize: 11, fontWeight: 700, color: active === t[0] ? C.cyan : C.textMuted, cursor: "pointer" }}>{t[1]}</button>
      ))}
    </div>
  );
}

async function fetchWithTimeout(url, options = {}, timeout = 15000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(id);
  }
}
