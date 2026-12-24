import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  // PDF を作る処理は、これらのファイルを実行時に読む
  outputFileTracingIncludes: {
    "/assignments/{new,*/edit}": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./node_modules/katex/dist/katex.min.css",
      "./node_modules/katex/dist/fonts/*.woff2",
      "./node_modules/@fontsource/noto-serif-jp/{400,700}.css",
      "./node_modules/@fontsource/noto-serif-jp/files/*-{400,700}-normal.woff2",
      "./node_modules/@fontsource/noto-sans-jp/{400,700}.css",
      "./node_modules/@fontsource/noto-sans-jp/files/*-{400,700}-normal.woff2",
      "./node_modules/@fontsource/source-code-pro/latin-{400,700}.css",
      "./node_modules/@fontsource/source-code-pro/files/source-code-pro-latin-{400,700}-normal.woff2",
    ],
  },
};

export default nextConfig;
