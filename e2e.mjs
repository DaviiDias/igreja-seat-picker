import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const baseURL = 'http://127.0.0.1:5178';
await mkdir('evidence', { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
const expect = (value, message) => { if (!value) throw new Error(message); };
const observeErrors = (page) => {
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
};
const assertRealMobileViewport = async (page, label) => {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    touch: navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches,
  }));
  expect(metrics.innerWidth === 390, `${label}: expected window.innerWidth 390, got ${metrics.innerWidth}`);
  expect(metrics.clientWidth === 390, `${label}: expected clientWidth 390, got ${metrics.clientWidth}`);
  expect(metrics.scrollWidth === 390, `${label}: page overflow ${metrics.scrollWidth}/${metrics.clientWidth}`);
  expect(metrics.touch, `${label}: expected touch-capable mobile context`);
  return metrics;
};

const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
observeErrors(page);
await page.goto(baseURL);
await page.screenshot({ path: 'evidence/desktop-event-playwright.png', fullPage: true });
await page.getByRole('button', { name: 'Escolher lugares' }).click();
await expect(await page.getByRole('button', { name: 'Continuar para confirmação' }).isDisabled(), 'empty selection must block confirmation');
await page.getByRole('button', { name: /Cadeira 1, fileira 1, seção A/ }).click();
await page.screenshot({ path: 'evidence/desktop-ground-playwright.png', fullPage: true });
await page.getByRole('button', { name: 'Superior (Mezanino)' }).click();
await page.getByRole('button', { name: /Cadeira 1, fileira 1, seção K/ }).click();
await page.screenshot({ path: 'evidence/desktop-upper-playwright.png', fullPage: true });
await expect(await page.getByText('2 cadeiras selecionadas').isVisible(), 'cross-floor selection must be retained');
await page.getByRole('button', { name: 'Remover cadeira K-101' }).click();
await expect(await page.getByText('1 cadeira selecionada').isVisible(), 'removal must update summary');
await page.getByRole('button', { name: /Cadeira 1, fileira 1, seção K/ }).click();
await page.getByRole('button', { name: 'Continuar para confirmação' }).click();
await expect(await page.getByText(/Superior \(Mezanino\).*seção K/i).isVisible(), 'confirmation must retain upper seat details');
await page.screenshot({ path: 'evidence/desktop-confirmation-playwright.png', fullPage: true });
await page.reload();
await expect(await page.getByRole('heading', { name: 'Seleção confirmada' }).isVisible(), 'reload must restore selection');
await page.getByRole('button', { name: 'Começar novamente' }).click();
await expect(await page.getByRole('heading', { name: 'Participe do encontro' }).isVisible(), 'reset must return to event');

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
observeErrors(mobile);
await mobile.goto(baseURL);
await assertRealMobileViewport(mobile, 'initial mobile');
await mobile.getByRole('button', { name: 'Escolher lugares' }).click();
await mobile.getByRole('button', { name: /Cadeira 1, fileira 1, seção A/ }).focus();
await mobile.keyboard.press('Enter');
await expect(await mobile.getByText('1 cadeira selecionada').isVisible(), 'keyboard Enter must select focused seat');
await assertRealMobileViewport(mobile, 'ground selection');
await mobile.screenshot({ path: 'evidence/mobile-selection-playwright.png', fullPage: true });
await mobile.getByRole('button', { name: 'Superior (Mezanino)' }).click();
await mobile.getByRole('button', { name: /Seção M/ }).click();
await expect(await mobile.getByRole('heading', { name: 'Seção M' }).isVisible(), 'M13/F14 mobile section must be available');
await expect(await mobile.getByRole('button', { name: /Cadeira 13, fileira 1, seção M/ }).isVisible(), 'M13 must be visible');
await expect(await mobile.getByRole('button', { name: /Cadeira 2, fileira 4, seção M/ }).isVisible(), 'F14 must be visible');
await assertRealMobileViewport(mobile, 'M13/F14 mobile map');
await mobile.screenshot({ path: 'evidence/mobile-upper-M13-F14-playwright.png', fullPage: true });
await mobile.getByRole('button', { name: 'Continuar para confirmação' }).click();
await expect(await mobile.getByText(/seção A/i).isVisible(), 'mobile confirmation must show seat details');
await assertRealMobileViewport(mobile, 'mobile confirmation');
await mobile.screenshot({ path: 'evidence/mobile-confirmation-playwright.png', fullPage: true });

await browser.close();
if (errors.length) throw new Error(`browser console/runtime errors: ${errors.join('; ')}`);
console.log('PASS browser journey: desktop floor switching/removal/reload/reset; real 390px touch mobile (innerWidth/clientWidth/screenshot scale 1); M13/F14 map; keyboard; no page overflow; no console/runtime errors');
