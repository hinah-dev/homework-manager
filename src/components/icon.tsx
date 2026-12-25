// 線画のアイコン。paths は 24x24 の枠に描く
const PATHS = {
  plus: "M12 5v14M5 12h14",
  check: "M5 12l5 5L20 7",
  history: "M12 7v5l3 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4",
  message: "M4 5h16v11H10l-5 4v-4H4z",
  copy: "M9 9h10v11H9zM5 15V4h10",
  back: "M15 5l-7 7 7 7",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  undo: "M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3",
  download: "M12 4v11m0 0l-4-4m4 4l4-4M5 20h14",
  settings:
    "M9.6 3.9c.1-.5.6-.9 1.1-.9h2.6c.5 0 1 .4 1.1.9l.2 1.3c.1.4.3.7.7.9l.2.1c.3.2.7.3 1 .1l1.3-.4c.5-.2 1.1 0 1.4.5l1.3 2.2c.2.5.1 1.1-.3 1.4l-1 .9c-.3.2-.4.6-.4 1v.2c0 .4.1.8.4 1l1 .9c.4.3.5.9.3 1.4l-1.3 2.2c-.3.5-.9.7-1.4.5l-1.3-.4c-.3-.2-.7-.1-1 .1l-.2.1c-.4.2-.6.5-.7.9l-.2 1.3c-.1.5-.6.9-1.1.9h-2.6c-.5 0-1-.4-1.1-.9l-.2-1.3c-.1-.4-.3-.7-.7-.9l-.2-.1c-.3-.2-.7-.3-1-.1l-1.3.4c-.5.2-1.1 0-1.4-.5l-1.3-2.2c-.2-.5-.1-1.1.3-1.4l1-.9c.3-.2.4-.6.4-1v-.2c0-.4-.1-.8-.4-1l-1-.9c-.4-.3-.5-.9-.3-1.4l1.3-2.2c.3-.5.9-.7 1.4-.5l1.3.4c.3.2.7.1 1-.1l.2-.1c.4-.2.6-.5.7-.9zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
