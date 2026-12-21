export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <path d="M6 9h20v3H6zM6 20h20v3H6z" fill="var(--primary-foreground)" opacity=".35" />
      <path d="M13 11.5v9l8-4.5z" fill="var(--primary-foreground)" />
    </svg>
  );
}
