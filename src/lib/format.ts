const date = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日時を日本時間の 2026/12/22 の形にする */
export const formatDate = (iso: string) => date.format(new Date(iso));

const dateTime = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  dateStyle: "medium",
  timeStyle: "short",
});

/** 日時を日本時間の 2026/12/22 21:05 の形にする */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** 日本時間の今日を、2026-12-22 の形で返す */
export const today = () => formatDate(new Date().toISOString()).replaceAll("/", "-");

/** 日付だけの値 (2026-12-22) を 2026/12/22 の形にする */
export const formatDay = (day: string) => day.replaceAll("-", "/");
