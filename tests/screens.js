import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
await mkdir('test-output', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const p = await b.newPage();
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.log(m.text());
  });
  p.on('pageerror', console.error);
  p.setDefaultTimeout(3500);
  const shot = async (name, width = 1440, height = 900) => {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(450);
    await p.screenshot({ path: 'test-output/' + name + '.jpg', quality: 87 });
    console.log(
      name,
      await p.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
        document.querySelectorAll('.tile').length,
      ]),
    );
  };
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/');
  await shot('home');
  await shot('mobile', 390, 844);
  await shot('laptop', 1366, 768);
  await p.click('[data-do=local]');
  await shot('lobby');
  await p.click('[data-do=fast]');
  await shot('fast', 320, 568);
  await p.click('[data-do="preset:5"]');
  await p.click('[data-do=applyFast]');
  await shot('fast-lobby', 390, 844);
  await p.click('[data-do=start]');
  await shot('board');
  await shot('phone', 390, 844);
  await p.click('[data-do="tile:1"]');
  await shot('property', 390, 844);
} finally {
  await b.close();
}
