import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const previewsDir = path.join(root, 'PREVIEWS');

const sites = [
  ['AURELIA', 'AURELIA/OPEN_AURELIA.html'],
  ['BLOOM', 'BLOOM/OPEN_BLOOM.html'],
  ['REFINE', 'REFINE/OPEN_REFINE.html'],
  ['KORA', 'KORA/OPEN_KORA.html'],
  ['OZERA', 'OZERA/OPEN_OZERA.html'],
];

async function launchBrowser() {
  if (process.env.CHROMIUM_PATH) {
    return chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
  }
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ channel: 'chrome', headless: true });
  }
}

async function captureHeroWebp(page, converterPage, outPath, quality = 0.88) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    document.body.style.scrollBehavior = 'auto';
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    await Promise.all([...document.images].filter((image) => {
      const bounds = image.getBoundingClientRect();
      return bounds.height > 0 && bounds.top < innerHeight && bounds.bottom > 0;
    }).map((image) => image.decode().catch(() => {})));
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });
  await page.waitForTimeout(700);
  const scrollY = await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    return window.scrollY;
  });
  if (scrollY !== 0) {
    throw new Error(`Expected scrollY=0 before screenshot, got ${scrollY}`);
  }

  const pngBuffer = await page.screenshot({ type: 'png' });
  const webpBase64 = await converterPage.evaluate(
    async ({ b64, q }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return canvas.toDataURL('image/webp', q).split(',')[1];
    },
    { b64: pngBuffer.toString('base64'), q: quality }
  );

  await fs.writeFile(outPath, Buffer.from(webpBase64, 'base64'));
}

await fs.mkdir(previewsDir, { recursive: true });

const browser = await launchBrowser();
try {
  const converterPage = await browser.newPage();
  await converterPage.goto('about:blank');

  for (const [name, relPath] of sites) {
    const url = process.env.PREVIEW_BASE_URL
      ? new URL(relPath, process.env.PREVIEW_BASE_URL).href
      : pathToFileURL(path.join(root, relPath)).href;

    const dPage = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await dPage.goto(url, { waitUntil: 'networkidle' });
    await captureHeroWebp(dPage, converterPage, path.join(previewsDir, `${name}_desktop_1440.webp`), 0.88);
    await dPage.close();

    const mPage = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
    });
    await mPage.goto(url, { waitUntil: 'networkidle' });
    await captureHeroWebp(mPage, converterPage, path.join(previewsDir, `${name}_mobile_390.webp`), 0.88);
    await mPage.close();

    console.log(`Captured ${name}`);
  }

  await converterPage.close();
} finally {
  await browser.close();
}
