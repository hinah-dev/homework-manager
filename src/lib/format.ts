const date = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 日時を日本時間の 2026/12/22 の形にする */
export const formatDate = (iso: string) => date.format(new Date(iso));

/** 日付だけの値 (2026-12-22) を 2026/12/22 の形にする */
export const formatDay = (day: string) => day.replaceAll("-", "/");
