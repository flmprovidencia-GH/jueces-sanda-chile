// Combate completo sin celulares: la mesa ingresa a mano los puntajes de los 3 jueces.
const { chromium } = require('playwright');
const OUT = process.argv[2] || '/tmp', BASE = 'http://127.0.0.1:8766/?emu=1';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1300, height: 1300 } }); const A = await c.newPage();
  const errs = []; A.on('pageerror', (e) => errs.push(e.message)); A.on('dialog', (d) => d.accept());
  await A.goto(BASE + '#/'); await A.waitForSelector('text=Configuración inicial');
  await A.fill('input[name=nombre]', 'Jefe de Jueces'); await A.fill('input[name=u]', 'jefe.jueces'); await A.fill('input[name=pin]', '111111'); await A.click('button[type=submit]');
  await A.waitForSelector('#nt', { timeout: 15000 }); await A.fill('#nt input[name=nombre]', 'Sin conexión'); await A.selectOption('#nt select[name=plataformas]', '1'); await A.click('#nt button[type=submit]');
  await A.waitForFunction(() => location.hash.startsWith('#/torneo/')); const tid = (await A.evaluate(() => location.hash)).split('/')[2];
  await A.waitForSelector('#paste'); await A.fill('#paste', 'Plataforma,Categoría,Duración round,Rojo,Azul\n1,Juvenil,1:30,Ana Rojas,Bea Soto');
  await A.waitForSelector('[data-import=add]:not([disabled])'); await A.click('[data-import=add]'); await A.waitForTimeout(500);
  await A.goto(BASE + `#/plataforma/${tid}/1`); await A.waitForSelector('#prog [data-load]'); await A.click('#prog [data-load]');
  const manualRound = async (vals, shot) => {
    await A.click('[data-a=start]'); await A.click('[data-a=endRound]'); await A.click('[data-a=manualOpen]');
    for (const [j, ro, az] of vals) { await A.fill(`[data-mj="${j}"][data-ms=rojo]`, String(ro)); await A.fill(`[data-mj="${j}"][data-ms=azul]`, String(az)); }
    if (shot) await A.screenshot({ path: `${OUT}/manual_ingreso.png`, clip: await A.locator('#mesa .grid2 >> nth=0').boundingBox() });
    await A.click('[data-a=manualSave]'); await A.waitForSelector('text=✍️ a mano');
    if (shot) await A.screenshot({ path: `${OUT}/manual_guardado.png`, clip: await A.locator('#mesa .grid2 >> nth=0').boundingBox() });
    console.log('parcial:', (await A.locator('text=Resultado parcial').locator('..').innerText()).replace(/\s+/g, ' '));
    await A.click('[data-a=announce]'); await A.waitForTimeout(400);
  };
  await A.waitForSelector('[data-a=start]');
  await manualRound([[1, 5, 3], [2, 4, 4], [3, 2, 6]], true);    // J2 empata → desempate por peso/advertencias
  await A.click('[data-a=nextRound]');
  await manualRound([[1, 7, 2], [2, 6, 3], [3, 5, 1]], false);
  console.log('rounds tras R2:', (await A.locator('#mesa .grid2 >> nth=0 >> .card >> nth=0').innerText()).replace(/\s+/g, ' ').slice(0, 120));
  if (await A.locator('[data-a=nextRound]').count()) { await A.click('[data-a=nextRound]'); await manualRound([[1, 6, 1], [2, 6, 2], [3, 3, 1]], false); }
  await A.click('[data-a=confirmFinal]'); await A.waitForSelector('text=Ver acta');
  await A.click('text=Ver acta'); await A.waitForSelector('text=Firmas'); await A.waitForTimeout(400);
  console.log('acta:', (await A.locator('.acta > .card >> nth=1').innerText()).replace(/\s+/g, ' ').slice(0, 220));
  console.log('ERR', errs); await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
