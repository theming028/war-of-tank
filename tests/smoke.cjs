const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.on("pageerror", (e) => console.log("ERROR", e));
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type()))
        console.log(m.text().slice(0, 400));
    });
    await page.goto("http://127.0.0.1:5173/");
    await page.waitForSelector("#start button", { timeout: 20000 });
    await page.screenshot({ path: "title.png" });
    await page.locator("#start button").first().click();
    await page.keyboard.down("j");
    await page.waitForTimeout(1400);
    await page.keyboard.up("j");
    await page.keyboard.down("w");
    await page.waitForTimeout(620);
    await page.keyboard.up("w");
    await page.waitForFunction(
      () => document.querySelector("#notice").textContent === "",
    );
    await page.waitForTimeout(1400);
    await page.screenshot({ path: "level1.png" });
    await page.keyboard.press("Escape");
    await page.getByText("重新出车").click();
    await page.keyboard.press("Escape");
    await page.getByText("返回车站").click();
    console.log("retry to menu ok");
    await page.getByText(/选站/).click();
    await page.getByText(/双闸口/).click();
    await page.getByText("双人出车").click();
    await page.locator('#station').filter({hasText:/06\s+双闸口/}).waitFor();
    await page.locator('#p2').filter({hasText:/2P/}).waitFor();
    await page.locator('#notice:empty').waitFor({state:'attached'});
    await page.screenshot({path:'level6.png'});
    await page.keyboard.press('Escape');
    await page.getByText('重新出车').click();
    await page.keyboard.press('Escape');
    await page.getByText('返回车站').click();
    console.log('station 06 co-op and retry ok');
  } finally {
    await browser.close();
  }
})();
