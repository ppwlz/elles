import { useState } from 'react';
import TriBg from './TriBg';
import { AddFoodModal, EditFoodModal, RepeatYesterdayModal } from './FoodModals';
import { daysAgo, todayKey } from '../utils';
import { MEALS } from '../constants';

export default function FoodScreen({ C, foodLog, allFoodLog, onAddFood, onDeleteFood, onUpdateFood, photoCount, premium, favorites, onToggleFav, profile, macros, goalKcal }) {
  const [modal, setModal] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showRepeat, setShowRepeat] = useState(false);
  const [viewDate, setViewDate] = useState(0);
  const yesterday = daysAgo(1);
  const yesterdayItems = Array.isArray(allFoodLog) ? allFoodLog.filter(f => f && f.date === yesterday) : [];
  const favItems = Array.isArray(favorites) ? favorites : [];
  const isFav = name => favItems.some(f => f.name === name);
  const viewDateKey = viewDate === 0 ? todayKey() : daysAgo(-viewDate);
  const viewFoodLog = Array.isArray(allFoodLog) ? allFoodLog.filter(f => f && f.date === viewDateKey) : [];
  const displayLog = viewDate === 0 ? foodLog : viewFoodLog;
  const dateLabel = viewDate === 0 ? "Сегодня" : viewDate === -1 ? "Вчера" : new Date(Date.now() + viewDate * 86400000).toLocaleDateString("ru", { day: "numeric", month: "short" });

  return (
    <div className="screen-enter" style={{ padding: "0 16px 100px" }}>
      <div style={{ position: "relative", height: 150, marginBottom: 8, overflow: "hidden" }}>
        <TriBg C={C} opacity={0.8} />
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "50px 0 0", zIndex: 2 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 3, marginBottom: 4 }}>ЭЛЛЕС / ДНЕВНИК</div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 2, color: C.text }}>ЕДА</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: 10, marginBottom: 8 }}>
        <button onClick={() => setViewDate(d => d - 1)} className="tap"
          style={{ background: C.bgAlt, border: "1px solid " + C.border, borderRadius: 6, padding: "5px 10px", color: C.text, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>◀</button>
        <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: C.cyan }}>{dateLabel}</div>
        <button onClick={() => setViewDate(d => Math.min(d + 1, 0))} disabled={viewDate >= 0} className="tap"
          style={{ background: viewDate < 0 ? C.bgAlt : C.border, border: "1px solid " + C.border, borderRadius: 6, padding: "5px 10px", color: viewDate < 0 ? C.text : C.textLight, cursor: viewDate < 0 ? "pointer" : "default", fontSize: 12, fontWeight: 700 }}>▶</button>
      </div>



      {favItems.length > 0 && (
        <div style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 10, padding: 10, marginBottom: 8 }}>
          <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 7, color: C.textMuted, letterSpacing: 2, marginBottom: 6 }}>ИЗБРАННОЕ</div>
          <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
            {favItems.map((f, i) => (
              <button key={i} onClick={() => { onAddFood({ ...f, source: "favorite" }); }} className="tap"
                style={{ flexShrink: 0, background: C.cosmicPale, border: "1px solid " + C.cosmicDim, borderRadius: 8, padding: "6px 10px", cursor: "pointer", whiteSpace: "nowrap" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.cosmic }}>{f.name}</div>
                <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{f.total_calories} ккал</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {MEALS.map(meal => {
        const items = displayLog.filter(f => f.meal === meal);
        let mk = 0;
        items.forEach(f => mk += f.total_calories || 0);
        return (
          <div key={meal} style={{ background: C.surface, border: "1px solid " + C.border, borderRadius: 12, padding: 14, marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{meal}</div>
              <button onClick={() => setModal(meal)} className="tap"
                style={{ background: C.cyanPale, border: "none", borderRadius: 6, padding: "4px 10px", color: C.cyan, fontSize: 10, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>+ ДОБАВИТЬ</button>
            </div>
            {items.length > 0 && (
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.cyan, textAlign: "right", marginBottom: 6 }}>{mk} ккал</div>
            )}
            {items.length === 0 ? (
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textLight, textAlign: "center", padding: "12px 0" }}>-- пусто --</div>
            ) : (
              items.map((item, i) => (
                <div key={item._id || i} onClick={() => setEditItem(item)}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: i > 0 ? "1px solid " + C.border : "none", cursor: "pointer" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{item.name}</div>
                    <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 8, color: C.textMuted }}>{item.time} / {item.estimated_weight_g}г</div>
                  </div>
                  <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, fontWeight: 700, color: C.cyan }}>{item.total_calories}</div>
                  <button onClick={e => { e.stopPropagation(); onToggleFav(item); }} className="tap"
                    style={{ background: "none", border: "none", fontSize: 14, cursor: "pointer", marginLeft: 8, color: isFav(item.name) ? C.gold : C.textLight }}>
                    {isFav(item.name) ? "★" : "☆"}
                  </button>
                </div>
              ))
            )}
          </div>
        );
      })}

      {modal && <AddFoodModal C={C} meal={modal} onAdd={onAddFood} onClose={() => setModal(null)} photoCount={photoCount} premium={premium} />}
      {editItem && <EditFoodModal C={C} item={editItem} onSave={onUpdateFood} onDelete={onDeleteFood} onClose={() => setEditItem(null)} />}
      {showRepeat && <RepeatYesterdayModal C={C} yesterdayItems={yesterdayItems} onAdd={onAddFood} onClose={() => setShowRepeat(false)} />}
    </div>
  );
}
