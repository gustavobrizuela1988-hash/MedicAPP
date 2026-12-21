export default function BrandMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill="hsl(184 62% 22%)" />
      <circle cx="24" cy="24" r="23" fill="none" stroke="hsl(38 52% 50%)" strokeWidth="1.4" />
      <path d="M24 11.5v25M11.5 24h25" stroke="hsl(38 58% 58%)" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M24 11.5v25" stroke="hsl(38 70% 68%)" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}