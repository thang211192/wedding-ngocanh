// Render the share image from local assets so its fonts and artwork match the invitation.
// Run locally with node tools/render-invitation-og.mjs and commit the JPEG.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { startServer } from '../tests/server.mjs';

const server = await startServer();
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(server.origin + '/moi');
  await page.setContent(`
    <style>
      @font-face { font-family: Playfair; src: url('/assets/fonts/playfair-display-500.ttf'); }
      @font-face { font-family: Be Vietnam; src: url('/assets/fonts/be-vietnam-pro-400.ttf'); }
      @font-face { font-family: Great Vibes; src: url('/assets/fonts/great-vibes-400.ttf'); }
      body { margin: 0; color: #fff0d8; background: radial-gradient(ellipse at 79% 42%, #a85036, #49231c 55%, #371915); }
      main { box-sizing: border-box; display: grid; grid-template-columns: 1.15fr 1fr; align-items: center;
             margin: 27px; padding: 30px 65px; height: 576px; border: 1px solid #ca936b; text-align: center; }
      p { margin: 0; font: 20px Be Vietnam, sans-serif; letter-spacing: .14em; text-transform: uppercase; }
      h1 { margin: 24px 0; font: 67px/1.08 Playfair, Georgia, serif; }
      h1 span { display: block; color: #ffd69f; font: 47px/1 Great Vibes, Georgia, serif; }
      time { font: 22px Be Vietnam, sans-serif; letter-spacing: .2em; }
      img { display: block; justify-self: center; width: 394px; height: auto; }
    </style>
    <main lang="vi">
      <div>
        <p>Thiệp mời cưới</p>
        <h1>Văn Thắng <span>&amp;</span> Ngọc Anh</h1>
        <time datetime="2027-01-01">01 · 01 · 2027</time>
      </div>
      <img alt="" src="/assets/images/wedding/chibi-couple.webp">
    </main>
  `);
  await page.evaluate(async () => {
    await Promise.all([document.fonts.ready, document.querySelector('img').decode()]);
  });
  const output = new URL('../assets/images/og/wedding-moi.jpg', import.meta.url);
  await page.screenshot({ path: fileURLToPath(output), type: 'jpeg', quality: 92 });
} finally {
  await browser?.close();
  await server.close();
}
