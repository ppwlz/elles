export default function NavIcon({ C, id, active }) {
  const color = active ? (id === "premium" ? C.gold : C.cyan) : C.textMuted;
  const svg = (children) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
  switch (id) {
    case "home": return svg(<><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>);
    case "fasting": return svg(<><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>);
    case "progress": return svg(<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>);
    case "premium": return svg(<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>);
    default: return null;
  }
}
