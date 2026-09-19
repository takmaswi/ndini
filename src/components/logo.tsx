export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden focusable="false">
      <rect width="512" height="512" rx="112" fill="#0E5B58" />
      <path d="M146 396V270c0-61 49-110 110-110s110 49 110 110v126" fill="none" stroke="#FAF6EF" strokeWidth="52" strokeLinecap="round" />
      <circle cx="256" cy="318" r="38" fill="#F0A366" />
    </svg>
  );
}
