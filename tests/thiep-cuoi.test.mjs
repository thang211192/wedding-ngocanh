import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { startServer } from './server.mjs';

let server, browser;
before(async () => {
  server = await startServer();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

for (const [name, options] of [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['mobile', devices['iPhone 13']],
  ['small mobile', { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' }],
]) {
  test('fixed invitation works on ' + name, async () => {
    const page = await browser.newPage(options);
    await page.route("https://www.google.com/maps/embed?**", route => route.fulfill({ body: "Map" }));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    try {
      assert.equal((await page.goto(server.origin + '/moi?groom=Ignored#legacy')).status(), 200);
      assert.match(await page.locator('h1').innerText(), /Văn Thắng\s*&\s*Ngọc Anh/);
      assert.equal(await page.locator('form, #studio, #templates, textarea').count(), 0);
      assert.equal(await page.locator('#bia-thiep').isVisible(), true);
      assert.equal(await page.locator('#loi-moi').isVisible(), false);
      await page.getByRole('link', { name: 'Mở thiệp' }).focus();
      await page.keyboard.press('Enter');
      await page.waitForURL('**/moi?groom=Ignored#loi-moi');
      assert.equal(await page.locator('#bia-thiep').isVisible(), false);
      assert.equal(await page.locator('#loi-moi').isVisible(), true);
      assert.equal(await page.locator('#invitation-title').evaluate(node => node === document.activeElement), true);
      assert.equal(await page.evaluate(() => scrollY), 0);
      const art = page.locator('.invitation-art img');
      assert.equal(await art.isVisible(), true);
      await art.evaluate(image => image.decode());
      assert.equal(await art.evaluate(image => image.naturalWidth), 1000);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), await page.evaluate(() => innerWidth));
      const sheet = await page.locator('#loi-moi').boundingBox();
      assert(sheet.width <= 640);
      assert(Math.abs(sheet.x * 2 + sheet.width - (await page.evaluate(() => innerWidth))) < 2);
      assert.equal(await page.locator('.wedding-calendar .wedding-day').getAttribute('datetime'), '2027-01-02');
      assert.equal(await page.locator('.wedding-calendar tbody td').count(), 35);
      const calendar = await page.request.get(await page.locator('.calendar-link').evaluate(link => link.href));
      assert.equal(calendar.status(), 200);
      assert.match(await calendar.text(), /DTSTART;VALUE=DATE:20270102\r?\nDTEND;VALUE=DATE:20270103/);
      const map = page.locator('iframe[title="Bản đồ địa điểm cưới"]');
      await map.scrollIntoViewIfNeeded();
      assert.match(await map.getAttribute('src'), /^https:\/\/www\.google\.com\/maps\/embed\?pb=/);
      const bounds = await map.boundingBox();
      assert(bounds.width <= (await page.evaluate(() => innerWidth)));
      assert(Math.abs(bounds.width / bounds.height - 4 / 3) < 0.02);
      const directions = page.getByRole('link', { name: 'Xem đường đi' });
      assert.equal(new URL(await directions.getAttribute('href')).searchParams.get('destination'), '20.261139,106.239500');
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('#loi-moi').hidden);
      assert.equal(await page.locator('#bia-thiep').isVisible(), true);
      await page.goForward();
      await page.waitForFunction(() => document.querySelector('#bia-thiep').hidden);
      await page.reload();
      assert.equal(await page.locator('#loi-moi').isVisible(), true);
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });
}

test('old invitation link leads to the short link', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(server.origin + '/thiep-cuoi.html?v=old#moi=old');
    await page.waitForURL('**/moi');
    assert.equal(await page.locator('h1').count(), 1);
  } finally {
    await page.close();
  }
});

test('wedding album loads real photos and wraps when using buttons or arrow keys', async () => {
  for (const [viewport, deviceScaleFactor, quality] of [
    [{ width: 1440, height: 900 }, 1, 'standard'],
    [{ width: 390, height: 844 }, 4, 'high'],
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor, reducedMotion: 'reduce' });
    try {
      await page.route('https://www.google.com/maps/embed?**', route => route.fulfill({ body: 'Map' }));
      await page.goto(server.origin + '/moi');
      assert.equal(await page.locator('.photos').isVisible(), false);
      await page.getByRole('link', { name: 'Mở thiệp' }).click();
      assert.equal(await page.locator('.photos').isVisible(), true);
      const current = page.locator('.slides [data-position=active] img');
      const verifySlide = async number => {
        await current.scrollIntoViewIfNeeded();
        const src = await current.evaluate(async image => {
          await image.decode();
          return image.currentSrc;
        });
        assert(src.endsWith('/slide-0' + number + '-' + quality + '.webp'));
        assert.equal(await page.locator('.slide-controls output').textContent(), number + ' / 5');
      };
      await verifySlide(1);
      assert.equal(await page.locator('.slides li:visible').count(), 3);
      const stage = await page.locator('.slides').boundingBox();
      const photo = await current.boundingBox();
      assert(Math.abs(stage.height - photo.height) < 1);
      await page.getByRole('button', { name: 'Ảnh trước' }).click();
      await verifySlide(5);
      await page.keyboard.press('ArrowRight');
      await verifySlide(1);
      await page.getByRole('button', { name: 'Ảnh tiếp theo' }).click();
      await verifySlide(2);
    } finally {
      await page.close();
    }
  }
});

test('wedding album handles horizontal touch swipes and allows vertical scrolling', async () => {
  const page = await browser.newPage({ ...devices['iPhone 13'], reducedMotion: 'reduce' });
  try {
    await page.route('https://www.google.com/maps/embed?**', route => route.fulfill({ body: 'Map' }));
    await page.goto(server.origin + '/moi#loi-moi');
    const stage = page.locator('.slides');
    await stage.scrollIntoViewIfNeeded();
    const bounds = await stage.boundingBox();
    const session = await page.context().newCDPSession(page);
    const swipe = async (dx, dy) => {
      const x = Math.round(bounds.x + bounds.width / 2);
      const y = Math.round(bounds.y + bounds.height / 2);
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const fraction of [0.25, 0.5, 0.75, 1]) {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + dx * fraction, y: y + dy * fraction }],
        });
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };

    const position = page.locator('.slide-controls output');
    await swipe(100, 0);
    assert.equal(await position.textContent(), '5 / 5');
    await swipe(-100, 0);
    assert.equal(await position.textContent(), '1 / 5');
    const scrollBefore = await page.evaluate(() => scrollY);
    await swipe(0, -120);
    await page.waitForFunction(initialScroll => scrollY > initialScroll, scrollBefore);
    assert.equal(await position.textContent(), '1 / 5');
  } finally {
    await page.close();
  }
});
