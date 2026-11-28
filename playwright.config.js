// Tests sur Chromium en simulant un iPhone et un Android.
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  outputDir: "test-results",
  use: { baseURL: "http://localhost:8080", screenshot: "on" },
  webServer: {
    command: "npx http-server web -p 8080 -c-1 -s",
    url: "http://localhost:8080",
    reuseExistingServer: true
  },
  projects: [
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" } },
    { name: "android", use: { ...devices["Pixel 7"] } }
  ]
});
