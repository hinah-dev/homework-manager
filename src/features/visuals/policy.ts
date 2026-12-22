const CDN = "https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com";

/** 動かせる図に許す読み込み。図を描くライブラリだけを通し、ほかへの通信は止める */
export const VISUAL_POLICY = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'unsafe-eval' blob: ${CDN}`,
  `style-src 'unsafe-inline' https://fonts.googleapis.com ${CDN}`,
  `font-src data: https://fonts.gstatic.com ${CDN}`,
  `img-src data: blob: ${CDN}`,
  `connect-src data: blob: ${CDN}`,
  "worker-src blob:",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** 保存する前のプレビューでも、公開したときと同じ制限をかける */
export function withPolicy(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${VISUAL_POLICY}">`;
  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (head) => head + meta)
    : `<!doctype html>${meta}${html}`;
}
