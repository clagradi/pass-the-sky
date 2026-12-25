// Testing clock for a *local* browser. Only schedules animation frames.
// The game receives real keyboard/pointer events, never an edited score.
export async function preciseClock(page) {
  await page.addInitScript(() => {
    let ms = 0, id = 0;
    const queue = new Map();
    performance.now = () => ms;
    window.requestAnimationFrame = cb => {
      queue.set(++id, cb);
      return id;
    };
    window.cancelAnimationFrame = key => queue.delete(key);
    window.testFrame = delta => {
      ms += delta;
      const current = [...queue.values()];
      queue.clear();
      current.forEach(cb => cb(ms));
    };
  });
}

export async function advancePage(page, ticks) {
  await page.evaluate(n => {
    while (n > 0) {
      const moved = Math.min(24, n);
      window.testFrame(moved * 1000 / 120);
      n -= moved;
    }
  }, ticks);
}

export async function pilot(page, input, before = 0, after = 2880) {
  let prev = before;
  for (const [i, t] of input.entries()) {
    if (t < before || t >= after) continue;
    await advancePage(page, t - prev);
    await page.keyboard[i % 2 ? 'up' : 'down']('Space');
    prev = t;
  }
  await advancePage(page, after - prev);
  if (after >= 2880) await page.keyboard.up('Space');
}
