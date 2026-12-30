const { chromium } = require("playwright");
async function run() {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage({
      viewport: { width: +process.argv[2] || 1440, height: 960 },
    });
    page.on("pageerror", console.error);
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text().slice(0, 600));
    });
    await page.goto("http://localhost:3040/" + (process.argv[3] || ""), {
      timeout: 120000,
    });
    await page.waitForSelector("main", { timeout: 60000 });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: "checks/screen" + (process.argv[2] || "") + ".png",
    });
  } finally {
    await browser.close();
  }
}
run();
