import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  timeout: 45_000,
  use: {
    actionTimeout: 10_000,
    baseURL: "http://127.0.0.1:3000",
    locale: "ja-JP",
    // 日本語のファイル名を扱えるよう、文字コードを指定する
    launchOptions: {
      executablePath: process.env.E2E_CHROME_PATH,
      env: { ...process.env, LC_ALL: "C.UTF-8" },
    },
  },
  webServer: {
    command: "npm run build && npm run start",
    url: "http://127.0.0.1:3000/login",
    timeout: 180_000,
    reuseExistingServer: true,
  },
});
