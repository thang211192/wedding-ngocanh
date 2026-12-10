import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { startServer } from "./server.mjs";

let server;
let browser;

before(async () => {
  server = await startServer();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

/** Mở trang chủ sạch (context mới ⇒ localStorage rỗng). */
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(server.origin + "/index.html", { waitUntil: "load" });
  return { page, errors, close: () => ctx.close() };
}

test("hiển thị đúng các ngày đã chốt", async () => {
  const { page, errors, close } = await open();
  try {
    assert.equal(await page.locator("#weddingDate").inputValue(), "2027-01-02");
    assert.ok((await page.locator("body").textContent()).includes("28/11/2026"));
    assert.ok((await page.locator("body").textContent()).includes("01/01/2027"));
    assert.ok((await page.locator("body").textContent()).includes("02/01/2027"));
    assert.deepEqual(errors, []);
  } finally {
    await close();
  }
});

test("trang chủ chỉ còn bốn khối và menu chỉ dẫn tới thiệp mời", async () => {
  const { page, errors, close } = await open();
  try {
    const sections = await page.locator("main > section").evaluateAll(items => items.map(item => item.id));
    assert.deepEqual(sections, ["trang-chu", "nghi-le", "trap", "kieng-ky"]);

    for (const menu of [".nav", "#menuSheet"]) {
      const links = page.locator(menu + " a");
      assert.deepEqual(await links.allTextContents(), ["Thiệp mời"]);
      assert.equal(await links.getAttribute("href"), "/moi");
    }

    const missingAnchors = await page.locator('a[href^="#"]').evaluateAll(links =>
      links.map(link => link.hash).filter(hash => !document.getElementById(hash.slice(1)))
    );
    assert.deepEqual(missingAnchors, []);
    assert.deepEqual(errors, []);
  } finally {
    await close();
  }
});
