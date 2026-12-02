// The posters under the live previews on /work/o2: 1920 × 1200 stills (1280 × 800 at 1.5x, the
// SiteWindow iframe's own size) of each O2 product as it is today, into public/assets/o2/live/.
//
//   node scripts/o2/stills.cjs
const puppeteer = require("puppeteer-core");
const SITES = {
  "bom-o2tech": "https://bom.o2tech.ai/welcome",
  ohub: "https://net.ui.o2tech.ai/",
  dfm: "https://dfm.ui.o2tech.ai/#/",
  bestek: "https://bestek.ui.o2tech.ai/client/#workbench",
  crm: "https://crm.ui.o2tech.ai/",
  erp: "https://erp.ui.o2tech.ai/",
};
(async () => {
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--hide-scrollbars"] });
  for (const [name, url] of Object.entries(SITES)) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1.5 });
    try {
      const res = await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });
      await new Promise((r) => setTimeout(r, 6000));
      await page.screenshot({ path: `${__dirname}/../../public/assets/o2/live/${name}-still.jpg`, type: "jpeg", quality: 88 });
      console.log(name, res.status(), page.url(), "| xfo:", res.headers()["x-frame-options"] || "-", "| csp:", (res.headers()["content-security-policy"] || "-").slice(0, 80), "|", await page.title());
    } catch (e) { console.log(name, "FAILED", e.message.slice(0, 120)); }
    await page.close();
  }
  await browser.close();
  process.exit(0);
})();
