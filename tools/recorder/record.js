// Records one scene from scene.html frame by frame on a virtual clock,
// then encodes the frames into an animated WebP with ffmpeg.
// Usage: node record.js <scene> <outFile> [fps] [scale]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const [scene, outFile, fpsArg = '20', scaleArg = '2'] = process.argv.slice(2);
const fps = Number(fpsArg);
const frameDir = path.join(__dirname, 'frames', scene);

// Replaces the page clock so animation time only moves when we say so.
const VIRTUAL_CLOCK = () => {
  let now = 0;
  let queue = [];
  let nextId = 1;
  const realDateNow = Date.now.bind(Date);
  const start = realDateNow();
  performance.now = () => now;
  Date.now = () => start + now;
  window.requestAnimationFrame = (cb) => { const id = nextId++; queue.push([id, cb]); return id; };
  window.cancelAnimationFrame = (id) => { queue = queue.filter(([i]) => i !== id); };
  window.__advance = (ms) => {
    now += ms;
    const run = queue; queue = [];
    for (const [, cb] of run) cb(now);
  };
};

(async () => {
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: Number(scaleArg) });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.addInitScript(VIRTUAL_CLOCK);
  await page.goto('file://' + path.join(__dirname, 'scene.html') + '?s=' + scene);
  await page.evaluate(() => document.fonts.ready);

  // Warm up: let models load and textures capture, advancing the clock slowly.
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => window.__advance(16));
    await page.waitForTimeout(50);
  }
  await page.evaluate(() => window.__ready && window.__ready());
  await page.waitForTimeout(600);
  for (let i = 0; i < 10; i++) await page.evaluate(() => window.__advance(16));

  const { duration, events } = await page.evaluate(() => ({
    duration: window.__scene.duration,
    events: window.__scene.at.map(([t]) => t),
  }));
  const stage = await page.$('#win');
  const total = Math.round(duration * fps);
  let fired = 0;
  for (let f = 0; f < total; f++) {
    const t = f / fps;
    while (fired < events.length && events[fired] <= t) {
      const idx = fired;
      await page.evaluate((i) => window.__scene.at[i][1](), idx);
      fired++;
    }
    // Step in small slices so physics-style code sees normal frame times.
    await page.evaluate((ms) => { for (let k = 0; k < 3; k++) window.__advance(ms / 3); }, 1000 / fps);
    await stage.screenshot({ path: path.join(frameDir, `${String(f).padStart(4, '0')}.png`), omitBackground: true });
  }
  await browser.close();

  if (process.env.SKIP_ENCODE) { console.log(`${scene}: ${total} frames recorded`); return; }
  const endFrame = process.env.END_FRAME ? Number(process.env.END_FRAME) : total;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps),
    '-i', path.join(frameDir, '%04d.png'), '-frames:v', String(endFrame),
    '-vcodec', 'libwebp', '-lossless', '0', '-q:v', '78', '-compression_level', '6',
    '-preset', 'picture', '-loop', '0', '-an', outFile]);
  console.log(`${scene}: ${endFrame} frames -> ${outFile} (${(fs.statSync(outFile).size / 1024).toFixed(0)} KB)`);
})();
