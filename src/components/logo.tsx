export const SITE_NAME = "テクノゼミ";

/** 根号とチェックを重ねた印。src/app/icon.svg と同じ形 */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="#fff" />
      <path
        d="M11 36l7-4 9 17 12-33h15"
        fill="none"
        stroke="#03787c"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M40 30l12 16M52 30L40 46" stroke="#d97706" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
