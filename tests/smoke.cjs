// Run from the repository root with Playwright Core and Three.js on NODE_PATH.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const three = path.resolve(path.dirname(require.resolve("three")), "..");
async function run() {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ hasTouch: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      const local = url.origin === "http://localhost";
      if (!local && !url.href.startsWith("https://unpkg.com/three@0.179.1/"))
        return route.abort();
      const root = local ? process.cwd() : three;
      const relative = local
        ? url.pathname.slice(1) || "index.html"
        : url.pathname.slice("/three@0.179.1/".length);
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file))
        return route.abort();
      return route.fulfill({
        path: file,
        headers: { "access-control-allow-origin": "*" },
      });
    });
    page.setDefaultTimeout(10000);
    const click = (s) => page.locator(s).first().click();
    await page.goto("http://localhost/#projects/Portfolio");
    await page.waitForSelector("#detail");
    assert.equal(await page.textContent("#detail h2"), "Space Portfolio");
    assert.equal(await page.locator("canvas").count(), 0);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".loaded");
    const arrived = (chapter) =>
      page.waitForSelector(
        `body.guided.loaded[data-chapter="${chapter}"]:not(.moving)`,
      );
    await arrived("origin");
    // A burst of wheel events represents a single gesture.
    await page.evaluate(() => {
      for (let i = 0; i < 20; i++)
        document.body.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 9, bubbles: true }),
        );
    });
    await arrived("about");
    await page.waitForSelector("#shot-about h2");
    await page.mouse.wheel(0, -100);
    await arrived("origin");
    await page.goBack();
    await arrived("about");
    await page.goForward();
    await arrived("origin");
    await page.keyboard.press("End");
    await page.waitForSelector("body.moving");
    await page.setViewportSize({ width: 390, height: 844 });
    await click("[data-planet=projects]");
    await arrived("projects");
    await page.mouse.move(175, 320);
    await page.mouse.wheel(0, 280);
    await page.waitForFunction(
      () => document.querySelector("#shot-projects").scrollTop > 0,
    );
    assert.equal(new URL(page.url()).hash, "#journey/projects");
    await click(".links a");
    await page.waitForSelector("#detail");
    await page.keyboard.press("Escape");
    await arrived("projects");
    await click("#settings");
    await page.check("#motion");
    await click("#settings");
    await page.keyboard.press("ArrowRight");
    await arrived("skills");
    await page.keyboard.press("Home");
    await arrived("origin");
    await page.setViewportSize({ width: 1280, height: 720 });
    await click("#settings");
    await page.uncheck("#motion");
    await click("#settings");
    await click("#switchMode");
    await page.waitForSelector("body:not(.guided):not(.moving)");
    await page.evaluate(() => {
      window.states = [];
      window.addEventListener("flight", (e) =>
        window.states.push(e.detail.state),
      );
    });
    await click("[data-planet=about]");
    await page.waitForFunction(() => window.states.includes("travelling"));
    await click("[data-planet=projects]");
    await click("[data-planet=skills]");
    await page.waitForSelector("#stack");
    assert.deepEqual(
      await page.evaluate(() => [...new Set(window.states)].sort()),
      ["focused", "idle", "returning", "rotating", "travelling", "waiting"],
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => window.states.at(-1) === "idle");
    await page.route(
      "**/projects.html",
      (r) => r.fulfill({ status: 503, body: "Unavailable" }),
      { times: 1 },
    );
    await click("[data-mode=open]");
    await click("[data-planet=projects]");
    await click(".info-panel-body button");
    await page.waitForSelector("#detail");
    await click("#filters button:nth-child(2)");
    assert.equal(await page.locator("#missions button").count(), 2);
    await click("#orbit button:nth-child(2)");
    assert.equal(await page.textContent("#detail h2"), "Space Portfolio");
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1280, 720],
      [768, 1024],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      for (const section of [
        "about",
        "skills",
        "origin",
        "contact",
        "projects",
      ]) {
        await click('#shortcuts [href="#' + section + '"]');
        await page.waitForFunction(
          (s) =>
            document.querySelector("#shortcuts [aria-current=page]").hash ===
              "#" + s && document.querySelector(".info-panel-body h2"),
          section,
        );
        assert(
          await page
            .locator(".info-panel-body")
            .evaluate((b) => b.scrollWidth <= b.clientWidth + 1),
          section + " overflow at " + width,
        );
      }
    }
    await page.keyboard.press("Escape");
    await page.tap("[data-mode=look]");
    await page.tap("[data-planet=skills]");
    await page.waitForFunction(() =>
      document.querySelector("output").textContent.includes("Viewing"),
    );
    await page.route("https://unpkg.com/**", (r) => r.abort());
    await page.reload();
    await page.waitForSelector(".offline .photo");
    assert.deepEqual(errors, []);
    console.log("Portfolio smoke checks passed");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
