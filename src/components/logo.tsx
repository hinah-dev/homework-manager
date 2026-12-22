export const SITE_NAME = "Homework Manager";

/** 宿題のプリントと、済みのチェック。src/app/icon.svg と同じ絵 */
export function Logo({ className = "size-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden>
      <rect width="64" height="64" rx="14" fill="#03787c" />
      <path d="M16 10h23l10 10v34H16z" fill="#fff" />
      <path d="M39 10v10h10z" fill="#a9d3d4" />
      <path d="M23 27h18M23 35h9" stroke="#03787c" strokeWidth="4" strokeLinecap="round" />
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 45l7 7 17-19" stroke="#fff" strokeWidth="13" />
        <path d="M28 45l7 7 17-19" stroke="#f08a00" strokeWidth="7" />
      </g>
    </svg>
  );
}
