import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => console.error(e));
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 880 });
    await page.goto("http://127.0.0.1:5173/");
    await page.getByText("17,880").waitFor();
    await page.screenshot({ path: "home" + width + ".png" });
    if (width === 390) {
      await page.getByLabel("Menu", { exact: true }).click();
      await page.getByText("Scan Job", { exact: true }).waitFor();
      await page.getByLabel("Menu", { exact: true }).click();
    }
    await page.getByText("Try Live Demo").click();
    await page.getByText("Analyze Job", { exact: true }).click();
    await page.getByText("Download PDF Report").waitFor();
    const file = page.waitForEvent("download");
    await page.getByText("Download PDF Report").click();
    assert.equal(await (await file).failure(), null);
    for (const path of ["/result", "/research", "/scan", "/login"]) {
      if (path != "/result") await page.goto("http://127.0.0.1:5173" + path);
      await page.waitForTimeout(650);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " overflow",
      );
    }
    console.log(width, "passed");
  }
  const password=crypto.randomUUID()
  await page.goto("http://127.0.0.1:5173/register")
  await page.getByLabel("Email").fill(crypto.randomUUID()+"@example.com")
  await page.getByLabel("Password").fill(password)
  await page.getByText("Continue").click()
  await page.getByText("Your saved reports will appear here").waitFor()
  await page.getByText("Scan Job",{exact:true}).click()
  await page.getByText("Sample genuine job").click()
  await page.getByRole("checkbox").check()
  await page.getByText("Analyze Job",{exact:true}).click()
  await page.getByText("Download PDF Report").waitFor()
  await page.getByText("Dashboard",{exact:true}).click()
  await page.getByText("View details").click()
  await page.getByText("Download PDF Report").waitFor()
  await page.getByText("Profile",{exact:true}).click()
  await page.getByLabel("Current password").fill(password)
  page.once('dialog',d=>d.accept())
  await page.getByText("Delete account").click()
  await page.getByText("Try Live Demo").waitFor()
  console.log("Account and dashboard passed")
} finally {
  await browser.close();
}
