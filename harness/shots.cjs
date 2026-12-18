#!/usr/bin/env node
/*
 * Headless screenshot sweep of SL Auto against the seeded emulators.
 *
 *   node harness/shots.cjs <baseUrl> <outDir> [filter]
 *   node harness/shots.cjs http://localhost:3200 harness/shots/baseline
 *   node harness/shots.cjs http://localhost:3200 harness/shots/after dashboard
 *
 * [filter] is a regular expression (case-insensitive) matched against each
 * output file name, e.g. `dashboard`, `__1366`, `__gestionnaire__`, `dark`.
 *
 * Files: <page>__<role>__<width>[__dark].png, plus _report.json (what was
 * captured, skipped and failed, with the reason).
 *
 * Env: HARNESS_PROJECT (demo-sl-auto), FIRESTORE_EMULATOR_HOST (127.0.0.1:8080)
 *      HARNESS_ROLES=directeur,gestionnaire,chiffreur,terrain (subset)
 *      HARNESS_WIDTHS=1366,1920,390 (subset)
 *
 * Never waits for `networkidle`: Firestore keeps a long-poll open forever.
 * Readiness = the page's own selector + no visible spinner/aria-busy.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('playwright is not installed. Run: npm --prefix harness install  (see harness/README.md)');
  process.exit(1);
}

const [, , BASE_ARG, OUT_ARG, FILTER_ARG] = process.argv;
if (!BASE_ARG || !OUT_ARG) {
  console.error('Usage: node harness/shots.cjs <baseUrl> <outDir> [filter]');
  process.exit(1);
}
const BASE = BASE_ARG.replace(/\/$/, '');
const OUT = path.resolve(OUT_ARG);
const FILTER = FILTER_ARG ? new RegExp(FILTER_ARG, 'i') : null;
const PROJECT = process.env.HARNESS_PROJECT || 'demo-sl-auto';
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const EXTRA_CSS = (process.env.HARNESS_CSS || '').split(',').filter(Boolean).map((f) => require('fs').readFileSync(f, 'utf8')).join('\n');
const NO_DARK = process.env.HARNESS_NO_DARK === '1';
const ACCOUNTS = Object.fromEntries(require('./accounts.json').map((a) => [a.key, a]));

// ── Viewports ───────────────────────────────────────────────────────────────
// `screen` is pinned to the viewport: the app derives html{zoom} from the
// physical screen height (1080 → 0.9), so 1920×1080 renders like a real 1080p
// monitor, and resizing the viewport for tall captures never changes the zoom.
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const VIEWPORTS = [
  { width: 1366, height: 768, phone: false },
  { width: 1920, height: 1080, phone: false },
  { width: 390, height: 844, phone: true },
].filter((v) => !process.env.HARNESS_WIDTHS || process.env.HARNESS_WIDTHS.split(',').includes(String(v.width)));

const ROLES = ['directeur', 'gestionnaire', 'chiffreur', 'terrain'].filter(
  (r) => !process.env.HARNESS_ROLES || process.env.HARNESS_ROLES.split(',').includes(r),
);

// ── Seeded ids (harness/seed.cjs) ───────────────────────────────────────────
const RECORD_DOSSIER = 'dossier-15'; // « Accord », every step filled
const ATG_DOSSIER = 'dossier-04'; // Omar Idrissi's « Planification programmée avant »
const CHIFFRAGE = 'chiffrage-01'; // pending, assigned to Hamza Alaoui, structured devis

// ── Pages ───────────────────────────────────────────────────────────────────
// roles: who gets it. full: tall capture. ready: selector proving the page
// rendered. then: interaction before the capture. scrolls: extra captures at
// N viewports down the main scroll container. dark: also captured in dark.
const D = 'directeur', G = 'gestionnaire', C = 'chiffreur', T = 'terrain';
const PAGES = [
  { name: 'dashboard', path: '/dashboard', roles: [D, G, C, T], dark: true },
  { name: 'suivi-equipe', path: '/monitoring', roles: [D] },
  // Rappels before the record page: opening a record marks its rappels read.
  { name: 'rappels', path: '/mes-rappels', roles: [D, G], full: true },
  { name: 'dossiers', path: '/dossiers', roles: [D, G], full: true, dark: true, ready: 'text=SL-2026-0101' },
  { name: 'nouveau-dossier', path: '/dossiers', roles: [D, G], ready: 'text=SL-2026-0101',
    then: async (page) => {
      await clickFirstVisible(page, ['[data-tour="dos-create"]', '[data-tour="shell-create"]']);
      await page.waitForSelector('[role="dialog"] [data-tour="dos-create-reference"], [role="dialog"]', { timeout: 10_000 });
    } },
  { name: 'dossier', path: `/dossiers/${RECORD_DOSSIER}`, roles: [D, G], ready: 'text=SL-2026-0115', scrolls: 2 },
  { name: 'consultation', path: '/consultation', roles: [D, G], full: true },
  { name: 'chiffrage-queue', path: '/assignations-chiffrage', roles: [D, C], full: true, ready: 'text=SL-2026-01' },
  { name: 'chiffrage-detail', path: `/assignations-chiffrage/${CHIFFRAGE}`, roles: [D, C], ready: 'text=SL-2026-0111' },
  { name: 'chiffrage-editor', path: `/devis-editor?chiffrageId=${CHIFFRAGE}&docType=${encodeURIComponent('Devis Garage')}`, roles: [D, C],
    ready: 'text=/Éditer les devis|Édition sur ordinateur/' },
  { name: 'assignations-atg', path: '/assignations-atg', roles: [D, T], full: true },
  { name: 'assignation-atg-detail', path: `/assignations-atg/${ATG_DOSSIER}`, roles: [T] },
  { name: 'utilisateurs', path: '/utilisateurs', roles: [D], full: true, ready: 'text=Salma Bennani' },
  // The creation form: a dialog on desktop (inline before the redesign), a sheet on a phone.
  { name: 'jours-feries-ajout', path: '/jours-feries', roles: [D], ready: 'text=Jours fériés',
    then: async (page) => {
      await clickFirstVisible(page, ['[data-tour="jf-add"]']);
      await page.waitForSelector('[role="dialog"]', { timeout: 10_000 }).catch(() => {});
    } },
  { name: 'nouvel-utilisateur', path: '/utilisateurs', roles: [D], ready: 'text=Salma Bennani',
    then: async (page) => {
      await clickFirstVisible(page, ['[data-tour="usr-create"]']);
      await page.waitForSelector('[role="dialog"]', { timeout: 10_000 }).catch(() => {});
    } },
  // There is no /profil route on main: the account card is /utilisateurs/<uid>.
  { name: 'profil', path: '/utilisateurs/u-directeur', roles: [D], ready: 'text=Youssef El Amrani' },
  { name: 'compagnies', path: '/compagnies', roles: [D], ready: 'text=Wafa Assurance' },
  { name: 'tampons', path: '/tampons', roles: [D] },
  { name: 'jours-feries', path: '/jours-feries', roles: [D] },
  { name: 'menu-utilisateur', path: '/dashboard', roles: [D, G, C, T],
    then: async (page) => {
      await clickFirstVisible(page, ['[data-tour="shell-user-menu"]', '[data-tour="shell-more"]']);
      await page.waitForSelector('[role="menu"], [role="dialog"]', { timeout: 10_000 });
    } },
];

// ── Storage set before any app script runs ──────────────────────────────────
// localStorage prefix of the app: sl-auto (SL Auto) or sl-assistance (Allo SL).
const STORAGE_PREFIX = process.env.HARNESS_STORAGE_PREFIX || 'sl-auto';
const TOUR_KEYS = ['assignations-atg', 'assignations-chiffrage', 'atg-detail', 'chiffrage-detail', 'compagnies', 'consultation',
  'dashboard', 'devis-editor', 'dossier-detail', 'dossiers', 'editor', 'jours-feries', 'login', 'mes-rappels', 'monitoring',
  'sidebar-intro', 'signaler-bug', 'tampons', 'utilisateur-detail', 'utilisateurs', 'viewer'];

function initScript({ theme, phone, tourKeys, prefix }) {
  try {
    const ls = window.localStorage;
    ls.setItem(prefix + '.tour.disabled', '1');
    ls.setItem(prefix + '.tour.welcomed', '1');
    ls.setItem(prefix + '.tour.helpBtns', '1');
    for (const k of tourKeys) { ls.setItem(`${prefix}.tour.${k}`, '1'); ls.setItem(`${prefix}.tour.${k}.pointed`, '1'); }
    ls.removeItem('sl-auto.tour.pending');
    ls.setItem('sl-auto-ios-install-hint-dismissed', '1');
    // The theme of THIS pass (shots.cjs flips it between passes).
    const forced = window.sessionStorage.getItem('harness.theme') || theme;
    ls.setItem('theme', forced);
    window.sessionStorage.removeItem('sl-auto.tour.justLoggedIn');
  } catch { /* storage blocked: ignore */ }
  if (phone) {
    // An Android phone browser reports userAgentData.mobile = true; the app's
    // phone check (lib/phone-device.ts) reads it before the user agent.
    try {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        configurable: true,
        get: () => ({ mobile: true, platform: 'Android', brands: [{ brand: 'Chromium', version: '131' }] }),
      });
    } catch { /* ignore */ }
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────────
const report = { base: BASE, startedAt: new Date().toISOString(), shots: [], skipped: [], failed: [] };
const want = (file) => !FILTER || FILTER.test(file);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fileName = (page, role, width, dark) => `${page}__${role}__${width}${dark ? '__dark' : ''}.png`;

async function clickFirstVisible(page, selectors) {
  for (const sel of selectors) {
    const loc = page.locator(sel);
    const n = await loc.count();
    for (let i = 0; i < n; i++) {
      if (await loc.nth(i).isVisible().catch(() => false)) { await loc.nth(i).click(); return; }
    }
  }
  throw new Error(`none visible: ${selectors.join(', ')}`);
}

/** Wait until no spinner / aria-busy / « Chargement » is visible (best effort). */
async function settle(page, timeout = 20_000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const busy = await page.evaluate(() => {
      const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const spin = [...document.querySelectorAll('[aria-busy="true"], .animate-spin')].filter(vis).length;
      const txt = /Chargement…|Initialisation\.\.\./.test(document.body?.innerText || '');
      return spin > 0 || txt;
    }).catch(() => true);
    if (!busy) break;
    await sleep(300);
  }
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await sleep(900);
}

/** Main vertical scroller: the document, or the largest scrollable element. */
async function scrollerInfo(page) {
  return page.evaluate(() => {
    const se = document.scrollingElement;
    if (se && se.scrollHeight > se.clientHeight + 40) return { kind: 'doc', scrollHeight: se.scrollHeight, clientHeight: se.clientHeight };
    let best = null;
    for (const el of document.querySelectorAll('*')) {
      const s = getComputedStyle(el);
      if (!/(auto|scroll)/.test(s.overflowY) || el.scrollHeight <= el.clientHeight + 40) continue;
      const area = el.clientWidth * el.clientHeight;
      if (!best || area > best.area) best = { el, area };
    }
    if (!best) return { kind: 'none' };
    document.querySelectorAll('[data-harness-scroller]').forEach((e) => e.removeAttribute('data-harness-scroller'));
    best.el.setAttribute('data-harness-scroller', '1');
    return { kind: 'el', scrollHeight: best.el.scrollHeight, clientHeight: best.el.clientHeight };
  });
}

async function scrollTo(page, y) {
  await page.evaluate((top) => {
    const el = document.querySelector('[data-harness-scroller]') || document.scrollingElement;
    el.scrollTo({ top, behavior: 'instant' });
  }, y);
  await sleep(700);
}

/** Tall capture: fullPage when the document scrolls, else grow the viewport to fit the inner scroller. */
async function tallShot(page, file, vp) {
  let info = await scrollerInfo(page);
  if (info.kind === 'doc') return page.screenshot({ path: file, fullPage: true });
  if (info.kind === 'none') return page.screenshot({ path: file });
  const cap = vp.phone ? 4000 : 6000;
  // Grow until nothing scrolls any more: nested scrollers (page → table)
  // reveal their own overflow only once the outer one has room.
  let h = vp.height;
  for (let i = 0; i < 6 && info.kind === 'el' && h < cap; i++) {
    const extra = info.scrollHeight - info.clientHeight;
    if (extra <= 40) break;
    h = Math.min(cap, h + extra);
    await page.setViewportSize({ width: vp.width, height: h });
    await sleep(900);
    info = await scrollerInfo(page);
    if (info.kind === 'doc') break;
  }
  try {
    await page.screenshot({ path: file, fullPage: info.kind === 'doc' });
  } finally {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await sleep(400);
  }
}

/** Free the single-session claim (Gestionnaire/Chiffreur/Agent) so a new context may log in. */
async function releaseSession(uid) {
  const url = `http://${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}` +
    '?updateMask.fieldPaths=currentSessionId&updateMask.fieldPaths=currentSessionSeenAt';
  const r = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { currentSessionId: { nullValue: null }, currentSessionSeenAt: { nullValue: null } } }),
  });
  if (!r.ok) throw new Error(`session reset failed (${r.status}) — is the Firestore emulator at ${FIRESTORE}?`);
}

async function newContext(browser, vp, theme) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    screen: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.phone ? 2 : 1,
    isMobile: vp.phone,
    hasTouch: vp.phone,
    userAgent: vp.phone ? ANDROID_UA : undefined,
    locale: 'fr-FR',
    timezoneId: 'Africa/Casablanca',
    colorScheme: theme,
    reducedMotion: 'reduce',
    permissions: vp.phone ? ['geolocation'] : [],
    geolocation: { latitude: 33.5731, longitude: -7.5898 },
  });
  await ctx.addInitScript(initScript, { theme, phone: vp.phone, tourKeys: TOUR_KEYS, prefix: STORAGE_PREFIX });
  if (EXTRA_CSS) {
    // Design mockups: a stylesheet layered over the real app at capture time
    // (HARNESS_CSS=a.css,b.css). It is appended to the app's own CSS bundles
    // as they are served, so it applies from first paint and wins on order.
    // Nothing in the app changes.
    await ctx.route(/\/_next\/static\/(css|chunks)\/.*\.css(\?.*)?$/, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()) + '\n/* harness mockup */\n' + EXTRA_CSS;
      await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/css' } });
    });
  }
  return ctx;
}

async function gotoReady(page, url, ready) {
  await page.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  if (ready) await page.locator(ready).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 30_000 });
  await settle(page);
}

async function login(page, acct) {
  await releaseSession(acct.uid);
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForSelector('#nom', { timeout: 60_000 });
  await page.fill('#nom', acct.nom);
  await page.fill('#password', acct.password);
  await page.click('button[type="submit"]');
  try {
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 45_000 });
  } catch {
    const alert = await page.locator('[role="alert"]').allInnerTexts().catch(() => []);
    throw new Error(`login failed for ${acct.nom}: ${alert.join(' | ') || 'still on /login'}`);
  }
  await page.evaluate(() => window.sessionStorage.removeItem('sl-auto.tour.justLoggedIn'));
  await settle(page);
}

async function capture(page, pg, role, vp, dark) {
  const base = fileName(pg.name, role, vp.width, dark);
  const names = pg.scrolls ? [base.replace(`${pg.name}__`, `${pg.name}-top__`), ...Array.from({ length: pg.scrolls }, (_, k) => base.replace(`${pg.name}__`, `${pg.name}-scroll${k + 1}__`))] : [base];
  if (!names.some(want)) return;
  try {
    await gotoReady(page, pg.path, pg.ready);
    if (pg.then) { await pg.then(page); await settle(page, 8000); }
    if (pg.scrolls) {
      const info = await scrollerInfo(page);
      for (let k = 0; k <= pg.scrolls; k++) {
        if (!want(names[k])) continue;
        if (info.kind !== 'none') await scrollTo(page, Math.round(info.clientHeight * 0.9 * k));
        await page.screenshot({ path: path.join(OUT, names[k]) });
        report.shots.push(names[k]);
        console.log('  ✓', names[k]);
      }
    } else {
      const file = path.join(OUT, base);
      if (pg.full) await tallShot(page, file, vp); else await page.screenshot({ path: file });
      report.shots.push(base);
      console.log('  ✓', base);
    }
    if (/\/login/.test(new URL(page.url()).pathname)) throw new Error('redirected to /login (session lost)');
  } catch (err) {
    const msg = String(err && err.message || err).split('\n')[0];
    for (const n of names) if (want(n)) report.failed.push({ file: n, url: pg.path, error: msg });
    console.log('  ✗', base, '—', msg);
    // Keep a capture of whatever was on screen, for diagnosis.
    await page.screenshot({ path: path.join(OUT, `_failed__${base}`) }).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    // Login page, signed out.
    for (const vp of VIEWPORTS) {
      const file = fileName('login', 'anon', vp.width, false);
      if (!want(file)) continue;
      const ctx = await newContext(browser, vp, 'light');
      const page = await ctx.newPage();
      try {
        await gotoReady(page, '/login', '#nom');
        await page.screenshot({ path: path.join(OUT, file) });
        report.shots.push(file); console.log('  ✓', file);
      } catch (err) { report.failed.push({ file, url: '/login', error: String(err.message).split('\n')[0] }); console.log('  ✗', file, err.message); }
      await ctx.close();
    }

    for (const role of ROLES) {
      const acct = ACCOUNTS[role];
      for (const vp of VIEWPORTS) {
        const pages = PAGES.filter((p) => p.roles.includes(role));
        const files = pages.flatMap((p) => [fileName(p.name, role, vp.width, false), ...(p.dark && !NO_DARK ? [fileName(p.name, role, vp.width, true)] : []),
          ...(p.scrolls ? [fileName(`${p.name}-top`, role, vp.width, false)] : [])]);
        if (!files.some(want)) continue;
        // Agent de terrain: the app refuses this role on anything but a phone
        // (lib/phone-device.ts, owner ruling 2026-09-25) — no desktop shots.
        if (acct.role === 'Agent de Terrain' && !vp.phone) {
          report.skipped.push({ role, width: vp.width, reason: 'Agent de Terrain can only sign in on a phone (by design)' });
          continue;
        }
        console.log(`\n${role} @ ${vp.width}×${vp.height}`);
        const ctx = await newContext(browser, vp, 'light');
        const page = await ctx.newPage();
        try {
          await login(page, acct);
          for (const pg of pages) await capture(page, pg, role, vp, false);
          const darkPages = pages.filter((p) => p.dark && !NO_DARK);
          if (darkPages.some((p) => want(fileName(p.name, role, vp.width, true)))) {
            await page.evaluate(() => window.sessionStorage.setItem('harness.theme', 'dark'));
            await page.emulateMedia({ colorScheme: 'dark' });
            for (const pg of darkPages) await capture(page, pg, role, vp, true);
          }
        } catch (err) {
          const msg = String(err && err.message || err).split('\n')[0];
          for (const f of files.filter(want)) report.failed.push({ file: f, error: msg });
          console.log('  ✗', role, vp.width, '—', msg);
          await page.screenshot({ path: path.join(OUT, `_failed__login__${role}__${vp.width}.png`) }).catch(() => {});
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, '_report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(`\n${report.shots.length} captured, ${report.failed.length} failed, ${report.skipped.length} skipped → ${OUT}`);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
