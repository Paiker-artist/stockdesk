export default function ShopBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden" aria-hidden>
      <svg className="absolute -right-8 top-0 h-64 w-64 text-primary/20" viewBox="0 0 200 200" fill="none">
        <circle cx="160" cy="40" r="28" stroke="currentColor" strokeWidth="10" />
        <path d="M40 160h70a18 18 0 0 0 18-18V70" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
        <rect x="22" y="148" width="28" height="24" rx="4" fill="currentColor" opacity="0.7" />
      </svg>
      <svg className="absolute -left-10 bottom-24 h-72 w-72 text-accent/25" viewBox="0 0 200 200" fill="none">
        <path d="M20 40h90a20 20 0 0 1 20 20v90" stroke="currentColor" strokeWidth="16" strokeLinecap="round" />
        <circle cx="40" cy="40" r="14" fill="currentColor" />
        <circle cx="130" cy="150" r="18" stroke="currentColor" strokeWidth="8" />
      </svg>
    </div>
  );
}
