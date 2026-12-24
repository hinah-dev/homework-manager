import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Browser } from "puppeteer-core";
import {
  ASSET_ORIGIN,
  buildPdfHtml,
  CONTENT_HEIGHT_PX,
  CONTENT_WIDTH_PX,
  ContentError,
  type PdfInput,
  type PdfKind,
} from "./document";
import { fitMath } from "./fit-math";
import { keepTogether } from "./keep-together";

type LoadImage = (name: string) => Promise<{ body: Uint8Array; contentType: string } | null>;

// 同梱するファイルは next.config.ts の outputFileTracingIncludes で指定する
const modules = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules");
const CONTENT_TYPE: Record<string, string> = {
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

async function launch(): Promise<Browser> {
  const { default: puppeteer } = await import("puppeteer-core");
  // Mac や Windows で開発するときは、手元の Chrome の場所を CHROME_PATH に書く
  if (process.env.CHROME_PATH) {
    return puppeteer.launch({ executablePath: process.env.CHROME_PATH });
  }
  const { default: chromium } = await import("@sparticuz/chromium");
  return puppeteer.launch({
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

async function readAsset(pathname: string) {
  const font = pathname.match(
    /^\/fonts\/(noto-(?:serif|sans)-jp|source-code-pro)\/((?:files\/)?[\w-]+\.(?:css|woff2|woff))$/,
  );
  const katex = pathname.match(/^\/katex\/((?:fonts\/)?[\w.-]+\.(?:css|woff2|woff|ttf))$/);
  const file = font
    ? path.join(modules, "@fontsource", font[1], font[2])
    : katex
      ? path.join(modules, "katex/dist", katex[1])
      : null;
  if (!file) return null;
  return { body: await readFile(file), contentType: CONTENT_TYPE[path.extname(file)] };
}

export async function generatePdfs(
  input: PdfInput,
  kinds: readonly PdfKind[],
  loadImage: LoadImage,
): Promise<Record<string, Uint8Array>> {
  const pages = kinds.map((kind) => ({ kind, html: buildPdfHtml(kind, input) }));
  const browser = await launch();
  try {
    const result: Record<string, Uint8Array> = {};
    for (const { kind, html } of pages) {
      const page = await browser.newPage();
      const missing: string[] = [];
      await page.setJavaScriptEnabled(false);
      // 数式の幅を測れるよう、印刷するときと同じ幅と見た目にしておく
      await page.setViewport({ width: CONTENT_WIDTH_PX, height: 900 });
      await page.emulateMediaType("print");
      await page.setRequestInterception(true);
      // 用意した素材だけを返し、外部への通信はすべて止める
      page.on("request", async (request) => {
        const url = new URL(request.url());
        try {
          if (url.origin !== ASSET_ORIGIN) return await request.abort();
          if (url.pathname === "/") {
            return await request.respond({ contentType: "text/html; charset=utf-8", body: html });
          }
          const asset = url.pathname.startsWith("/images/")
            ? await loadImage(url.pathname.slice("/images/".length))
            : await readAsset(url.pathname);
          if (!asset) throw new Error("not found");
          await request.respond({
            contentType: asset.contentType,
            headers: { "Access-Control-Allow-Origin": "*" },
            body: asset.body,
          });
        } catch {
          missing.push(url.pathname);
          await request.abort().catch(() => {});
        }
      });
      await page.goto(`${ASSET_ORIGIN}/`, { waitUntil: "networkidle0" });
      const overflowing = await page.evaluate(fitMath);
      if (overflowing.length > 0) {
        throw new ContentError(
          `${overflowing.join("、")}に、用紙の幅に収まらない部分があります。式や表を分けてください。`,
        );
      }
      await page.evaluate(keepTogether, CONTENT_HEIGHT_PX);
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
      if (missing.length > 0) {
        throw new Error(`PDFの素材を読み込めませんでした: ${missing.join(", ")}`);
      }
      result[kind] = pdf;
      await page.close();
    }
    return result;
  } finally {
    await browser.close();
  }
}
