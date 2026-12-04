/* The icon set has no tyre, so this one is drawn to match it (24px grid, rounded strokes). */
export default function TyreIcon() {
  return (
    <svg className="lucide" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 6v4.5M12 13.5V18M6 12h4.5M13.5 12H18" />
    </svg>
  );
}
