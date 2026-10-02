// The Ndini mark: a person held inside an open circle of care.
export function Logo({ className, tile = true }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden focusable="false">
      {tile && <rect width="512" height="512" rx="116" fill="#642B38" />}
      <circle cx="256" cy="256" r="150" fill="none" stroke={tile ? "#F6F2EA" : "currentColor"} strokeWidth="34" strokeLinecap="round" strokeDasharray="760 182" transform="rotate(-62 256 256)" />
      <circle cx="256" cy="226" r="46" fill={tile ? "#E9C9CD" : "currentColor"} />
      <path d="M176 352a80 80 0 0 1 160 0z" fill={tile ? "#E9C9CD" : "currentColor"} />
    </svg>
  );
}

// Mark and wordmark together, used across the public preview.
export function Brand({ size = "md", inverse = false }: { size?: "sm" | "md" | "lg"; inverse?: boolean }) {
  return (
    <span className={`ndini-brand ndini-brand-${size}${inverse ? " ndini-brand-inverse" : ""}`}>
      <Logo className="ndini-brand-mark" tile={!inverse} />
      <span className="ndini-brand-word">Ndini</span>
    </span>
  );
}
