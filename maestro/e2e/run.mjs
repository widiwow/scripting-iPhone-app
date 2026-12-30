// Recorrido completo en navegador contra Supabase local. Uso: npm run e2e
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = process.env.E2E_SHOTS ?? 'test-results'; mkdirSync(OUT, { recursive: true });
const MAIL = 'http://127.0.0.1:54324';
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.png': 'image/png' };
const server = createServer((q, r) => { let f = join('dist', decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!existsSync(f) || !extname(f)) f = 'dist/index.html'; r.setHeader('Content-Type', types[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); }).listen(0);
const URL_ = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
async function open(name, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'es-CL', ...opts });
  const page = await ctx.newPage(); page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|expo-notifications/.test(m.text())) problems.push(`${name}: ${m.text().slice(0, 300)}`); });
  await page.goto(URL_); return page;
}
const id = (p, t) => p.locator(`[data-testid="${t}"]:visible`).last();
const tab = (p, name) => p.locator('[role="tab"], a[role="tab"], [role="tablist"] a').filter({ hasText: name }).first().click();
const text = (p, t) => p.getByText(t, { exact: false }).locator('visible=true').last();
const shot = (p, n) => p.waitForTimeout(350).then(() => p.screenshot({ path: `${OUT}/${n}.png` }));
async function login(p, email) { await id(p, 'go-sign-in').click(); await id(p, 'email').fill(email); await id(p, 'password').fill('Maestro.2026'); await id(p, 'submit').click(); }
const step = async (name, fn) => { const t = Date.now(); try { await fn(); console.log(`✓ ${name} (${Date.now() - t} ms)`); } catch (e) { e.message = `${name}: ${e.message}`; throw e; } };

async function signUp() {
  const p = await open('registro'); const email = `e2e-${Date.now()}@maestro.test`;
  await step('registro con confirmación de correo', async () => {
    await id(p, 'go-sign-up').waitFor(); await shot(p, '01-bienvenida'); await id(p, 'go-sign-up').click(); await shot(p, '02-rol'); await id(p, 'role-client').click();
    await id(p, 'submit').click(); await text(p, 'Ingresa tu nombre').waitFor();
    for (const [k, v] of [['first_name', 'Elena'], ['last_name', 'Paredes'], ['email', email], ['phone', '9 8765 4321'], ['password', 'Segura.2026']]) await id(p, k).fill(v);
    await p.getByRole('button', { name: /^Región/ }).click(); await p.getByRole('button', { name: 'Valparaíso', exact: true }).click();
    await p.getByRole('button', { name: /^Comuna/ }).click(); await p.getByRole('button', { name: 'Viña del Mar', exact: true }).click();
    await id(p, 'terms').click(); await shot(p, '03-registro'); await id(p, 'submit').click(); await id(p, 'code').waitFor();
    let code; for (let i = 0; i < 40 && !code; i++) { const l = await (await fetch(`${MAIL}/api/v1/search?query=to:${email}`)).json(); if (l.messages?.[0]) code = /\b\d{6}\b/.exec((await (await fetch(`${MAIL}/api/v1/message/${l.messages[0].ID}`)).json()).Text)?.[0]; else await p.waitForTimeout(150); }
    await id(p, 'code').fill(code); await id(p, 'submit').click(); await text(p, 'Hola, Elena').waitFor();
    await p.reload(); await text(p, 'Hola, Elena').waitFor(); // la sesión persiste
  });
  await p.context().close();
}
async function journey() {
  const [c, p] = await Promise.all([open('cliente'), open('profesional')]);
  await Promise.all([login(c, 'cliente@maestro.test'), login(p, 'pro1@maestro.test')]);
  await text(c, 'Hola, Camila').waitFor(); await text(p, 'Hola, Rodrigo').waitFor(); await text(c, 'Recomendados').waitFor(); await shot(c, '10-inicio-cliente'); await shot(p, '11-inicio-profesional');
  const stamp = `Fuga en el baño ${Date.now()}`; let bookingUrl;
  await step('búsqueda en lenguaje natural', async () => {
    await id(c, 'home-search').click(); await id(c, 'search-input').fill('necesito un gasfíter'); await text(c, 'Rodrigo Muñoz').waitFor(); await c.waitForTimeout(600); await shot(c, '12-busqueda');
    await id(c, 'open-filters').click(); await shot(c, '13-filtros'); await id(c, 'apply-filters').click(); await c.waitForTimeout(400);
    await c.getByRole('button', { name: 'Perfil de Rodrigo Muñoz' }).locator('visible=true').last().click(); await text(c, 'Servicios y tarifas').waitFor(); await shot(c, '14-perfil');
  });
  await step('solicitud de presupuesto', async () => {
    await id(c, 'ask-quote').click(); await c.getByRole('button', { name: /^Tipo de trabajo/ }).click(); await c.getByRole('button', { name: 'Reparación de filtraciones' }).click();
    await id(c, 'description').fill(stamp); await id(c, 'address').fill('Calle de Prueba 123'); await shot(c, '15-solicitud'); await id(c, 'submit').click(); await text(c, 'Esperando presupuestos').waitFor();
  });
  await step('presupuesto del profesional', async () => {
    await tab(p, 'Solicitudes'); await text(p, stamp).click(); await text(p, 'Verás la dirección exacta').waitFor(); await id(p, 'write-quote').click();
    await id(p, 'description').fill('Cambio de flexible y sellado completo'); await id(p, 'labor').fill('40000'); await id(p, 'materials').fill('12000'); await id(p, 'hours').fill('2,5');
    await p.getByRole('button', { name: /^Fecha estimada/ }).click(); await p.getByRole('button', { name: 'Mes siguiente' }).click(); await p.getByRole('button', { name: /^15 de/ }).click(); await shot(p, '16-presupuesto'); await id(p, 'submit').click(); await text(p, 'Presupuesto enviado').waitFor();
  });
  await step('aceptación y pago de prueba (llega en tiempo real)', async () => {
    await id(c, 'accept-quote').waitFor(); await shot(c, '17-presupuesto-recibido'); await id(c, 'accept-quote').click(); await id(c, 'dialog-confirm').click(); await id(c, 'action-pay').waitFor(); bookingUrl = c.url();
    await id(c, 'action-pay').click(); await id(c, 'pay').click(); await id(c, 'simulate-approved').waitFor(); await shot(c, '18-pago'); await id(c, 'simulate-approved').click(); await text(c, 'Pago confirmado').waitFor();
  });
  await step('ejecución del trabajo', async () => {
    await p.goto(bookingUrl); await text(p, 'Calle de Prueba 123').waitFor(); await id(p, 'action-schedule').click(); await id(p, 'confirm-schedule').click();
    for (const a of ['en_route', 'start', 'finish']) await id(p, `action-${a}`).click(); await id(p, 'dialog-confirm').click(); await text(p, 'Pendiente de aprobación').waitFor();
  });
  await step('chat en tiempo real', async () => {
    await id(c, 'open-chat').click(); await id(c, 'message-input').fill('¡Quedó perfecto, gracias!'); await c.getByRole('button', { name: 'Enviar', exact: true }).click(); await text(c, 'Quedó perfecto').waitFor();
    await p.goto(c.url()); await text(p, 'Quedó perfecto').waitFor(); await id(p, 'message-input').fill('Gracias a ti'); await p.getByRole('button', { name: 'Enviar', exact: true }).click(); await text(c, 'Gracias a ti').waitFor(); await shot(c, '19-chat');
  });
  await step('aprobación, liberación y reseña', async () => {
    await c.goto(bookingUrl); await id(c, 'action-approve').click(); await id(c, 'dialog-confirm').click(); await text(c, 'Pago liberado').waitFor(); await shot(c, '20-liberado'); await id(c, 'action-review').click();
    for (const l of ['Calidad del trabajo', 'Puntualidad', 'Comunicación', 'Relación precio/calidad']) await c.getByRole('button', { name: `${l}: 5 de 5` }).click(); await shot(c, '21-resena'); await id(c, 'submit').click(); await text(c, 'Gracias por tu reseña').waitFor();
    await p.goto(bookingUrl); await text(p, 'Recibes').waitFor(); await shot(p, '22-ingreso');
  });
  await c.context().close(); await p.context().close();
}
async function tour(name, email, hello, routes, opts) {
  const p = await open(name, opts); await login(p, email); await text(p, hello).waitFor();
  await step(`recorrido: ${name}`, async () => { for (const r of routes) { await p.goto(URL_ + r); await p.waitForLoadState('networkidle').catch(() => {}); const loading = p.getByLabel('Cargando').locator('visible=true'); for (let i = 0; i < 40 && await loading.count(); i++) await p.waitForTimeout(200); if (await loading.count()) problems.push(`${name}: ${r} no termina de cargar`); if (await p.getByText('No encontramos esta página').count() || await p.getByText('No pudimos cargar').count()) problems.push(`${name}: falla ${r}`); await shot(p, `${name}${r.replace(/\//g, '-')}`); } });
  await p.context().close();
}
const PRO = '/professional/00000000-0000-4000-8000-000000000012';
const jobs = [signUp(), journey(),
  tour('cliente-oscuro', 'cliente2@maestro.test', 'Hola, Diego', ['/client', '/client/search', '/client/bookings', '/client/messages', '/client/profile', '/map', '/favorites', '/payments', '/notifications', '/settings', '/account', '/phone', '/request/new', PRO, '/legal/privacy'], { colorScheme: 'dark' }),
  tour('pro', 'pro2@maestro.test', 'Hola, Patricia', ['/work', '/work/requests', '/work/jobs', '/work/profile', '/pro/profile', '/pro/services', '/pro/availability', '/pro/portfolio', '/pro/verification', '/payments']),
  tour('admin', 'admin@maestro.test', 'Administración', ['/admin', '/admin/users', '/admin/verifications', '/admin/bookings', '/admin/payments', '/admin/disputes', '/admin/reviews', '/admin/categories', '/admin/config', '/admin/audit'], { viewport: { width: 1100, height: 850 } })];
const results = await Promise.allSettled(jobs);
for (const r of results) if (r.status === 'rejected') problems.push(r.reason.message);
if (problems.length) for (const [i, c] of browser.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `${OUT}/fallo-${i}.png` }).catch(() => {});
await browser.close(); server.close();
if (problems.length) { console.error('\nProblemas:\n' + [...new Set(problems)].join('\n')); process.exit(1); }
console.log('\nTodo correcto.');
