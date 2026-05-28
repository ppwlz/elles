import { useRef, useState, useEffect, useCallback } from 'react';

export default function DrumPicker({ value, min, max, onChange, unit, C, label }) {
  const ref = useRef(null);
  const scrolling = useRef(false);
  const timer = useRef(null);
  const itemH = 42;
  const padH = itemH * 2;
  const v = parseInt(value) || min;
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = (v - min) * itemH;
  }, []);
  useEffect(() => {
    if (ref.current && !scrolling.current) ref.current.scrollTop = (v - min) * itemH;
  }, [value, min]);
  const onScroll = useCallback(() => {
    scrolling.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (ref.current) {
        const idx = Math.round(ref.current.scrollTop / itemH);
        const nv = Math.min(Math.max(min + idx, min), max);
        onChange(String(nv));
        ref.current.scrollTop = (nv - min) * itemH;
      }
      scrolling.current = false;
    }, 120);
  }, [min, max, onChange]);
  const items = [];
  for (let i = min; i <= max; i++) items.push(i);
  return (
    <div style={{ flex: 1, textAlign: 'center' }}>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, color: C.textMuted, letterSpacing: 2, marginBottom: 6 }}>{label}</div>
      <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid ' + C.border, background: C.surface }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: padH,
          background: 'linear-gradient(to bottom,' + C.bg + 'f0,' + C.bg + '00)', pointerEvents: 'none', zIndex: 3 }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: padH,
          background: 'linear-gradient(to top,' + C.bg + 'f0,' + C.bg + '00)', pointerEvents: 'none', zIndex: 3 }} />
        <div style={{ position: 'absolute', top: padH, left: 3, right: 3, height: itemH,
          borderTop: '2px solid ' + C.cosmic, borderBottom: '2px solid ' + C.cosmic,
          background: C.cosmicPale + '30', borderRadius: 4, pointerEvents: 'none', zIndex: 2 }} />
        <div ref={ref} onScroll={onScroll} className="drum-scroll"
          style={{ height: padH * 2 + itemH, overflowY: 'scroll', scrollSnapType: 'y mandatory',
            WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div style={{ height: padH }} />
          {items.map(i => (
            <div key={i} style={{ height: itemH, scrollSnapAlign: 'center', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontFamily: "'Rajdhani',sans-serif", fontSize: i === v ? 28 : 17,
              fontWeight: i === v ? 700 : 400, color: i === v ? C.cosmic : C.textMuted, userSelect: 'none',
              cursor: 'pointer', transition: 'font-size .15s, color .15s' }}
              onClick={() => { onChange(String(i)); if (ref.current) ref.current.scrollTop = (i - min) * itemH; }}>
              {i}<span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 9, marginLeft: 3, color: C.textLight }}>{unit}</span>
            </div>
          ))}
          <div style={{ height: padH }} />
        </div>
      </div>
    </div>
  );
}
