// Run with the FE dev server on localhost:8200. Every API request is mocked.
// CHROME_BIN can point to a local Chromium executable.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import puppeteer from 'puppeteer-core';

const cache = path.join(os.homedir(), '.cache/ms-playwright');
const chrome = process.env.CHROME_BIN || fs.readdirSync(cache)
  .filter(name => name.startsWith('chromium_headless_shell-')).sort().reverse()
  .map(name => path.join(cache, name, 'chrome-headless-shell-linux64/chrome-headless-shell'))
  .find(file => fs.existsSync(file));
const origin = 'http://localhost:8200';
const product = { id: 'product', name: 'Fixture Product', unitId: 'unit', categoryId: 'cat', costPrice: 10, sellingPrice: 20, currentStock: 30, minStock: 2 };

async function tapText(page, text, selector = 'button') {
  const point = await page.evaluate((text, selector) => {
    const element = [...document.querySelectorAll(selector)].find(element =>
      element.textContent.trim() === text && element.getBoundingClientRect().width);
    if (!element) throw new Error(`Missing action: ${text}`);
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const rect = element.getBoundingClientRect();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    if (!element.contains(document.elementFromPoint(x, y))) throw new Error(`Action covered: ${text}; ${document.elementFromPoint(x, y)?.outerHTML.slice(0,200)}; ${x},${y}`);
    return { x, y };
  }, text, selector);
  await page.touchscreen.tap(point.x, point.y);
}

for (const width of [320, 390]) {
  test(`inventory save and POS payment touch flows at ${width}px (isolated API fixtures)`, async () => {
    const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
    try {
      const page = await browser.newPage();
      await page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
      const writes = [], reads = [], errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.setRequestInterception(true);
      page.on('request', request => {
        const url = new URL(request.url());
        const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
        // Fail closed: only the FE documents/assets may reach a real server.
        if (!url.pathname.startsWith('/api/') && url.origin === origin && request.method() === 'GET') return request.continue();
        if (request.method() === 'OPTIONS') return request.respond({ status: 204, headers: {
          ...headers, 'access-control-allow-methods': 'GET,POST,OPTIONS',
          'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'Content-Type',
        } });
        if (request.method() !== 'GET') {
          if (url.pathname.startsWith('/api/')) writes.push({ path: url.pathname, body: JSON.parse(request.postData() || '{}') });
          return request.respond({ status: 400, headers, contentType: 'application/json', body: JSON.stringify({ message: 'Fixture rejection; database untouched' }) });
        }
        reads.push(url);
        let data = [], meta = { page: 1, limit: 10, total: 1, totalPages: 1 };
        if (url.pathname === '/api/units') data = [{ id: 'unit', name: 'Piece', symbol: 'pcs' }];
        if (url.pathname === '/api/items/categories') data = [{ id: 'cat', name: 'Fixture Category' }];
        if (url.pathname === '/api/items') {
          data = [product];
          if (new URL(page.url()).pathname === '/inventory') {
            const catalog = Array.from({ length: 23 }, (_, index) => ({ ...product, id: `p-${index}`, name: `Fixture Product ${index + 1}` }));
            const matching = catalog.filter(item => item.name.includes(url.searchParams.get('search') || ''));
            const current = Number(url.searchParams.get('page') || 1);
            data = matching.slice((current - 1) * 10, current * 10);
            meta = { page: current, limit: 10, total: matching.length, totalPages: Math.ceil(matching.length / 10) };
          }
        }
        if (url.pathname === '/api/items/status') data = { totalItems: 23, totalStock: 690, stockValue: 6900, lowStock: 0 };
        if (url.pathname.endsWith('/batches')) data = { batches: [] };
        if (url.pathname.includes('master')) data = { items: [] };
        if (url.pathname === '/api/payment-methods') data = [
          { id: 'cash', name: 'Fixture Cash', type: 'cash' },
          { id: 'bank', name: 'Fixture Bank', type: 'bank' },
          { id: 'mobile', name: 'Fixture Mobile', type: 'mobile_banking' },
          { id: 'wallet', name: 'Fixture Wallet', type: 'wallet' },
        ];
        return request.respond({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ success: true, data, meta }) });
      });
      await page.evaluateOnNewDocument(() => localStorage.setItem('hello-khata-session', JSON.stringify({ state: {
        user: { id: 'fixture', branchId: 'fixture', name: 'Fixture', role: 'owner' },
        business: { id: 'fixture', name: 'Fixture', currency: 'BDT' }, token: 'fixture', isAuthenticated: true, plan: 'free', features: {},
      }, version: 0 })));

      await page.goto(`${origin}/inventory/new`, { waitUntil: 'networkidle0' });
      await page.type('main main input[type=text]', 'Synthetic Product');
      await page.select('select:nth-of-type(1)', ''); // Category remains unselected.
      const unit = await page.$$('select');
      await unit[1].select('unit');
      const prices = await page.$$('input[type=number]');
      await prices[0].type('10'); await prices[1].type('20');
      await tapText(page, 'পণ্য সংরক্ষণ করুন', 'footer button');
      await page.waitForFunction(() => document.body.innerText.includes('ক্যাটাগরি আবশ্যক'));
      assert.equal(writes.length, 0, 'Missing category must not reach the API');
      await unit[0].select('cat');
      await tapText(page, 'পণ্য সংরক্ষণ করুন', 'footer button');
      await page.waitForFunction(() => document.body.innerText.includes('Fixture rejection'));
      assert.equal(writes.length, 1);
      assert.equal(writes[0].body.categoryId, 'cat');

      await page.goto(`${origin}/inventory`, { waitUntil: 'networkidle0' });
      await tapText(page, '২', 'a');
      await page.waitForFunction(() => document.body.innerText.includes('Fixture Product 11'));
      await page.type('input[placeholder*="SKU"]', 'Fixture Product 23');
      await page.waitForFunction(() => document.body.innerText.includes('Fixture Product 23') && !document.body.innerText.includes('Fixture Product 11'));
      const filtered = reads.filter(url => url.pathname === '/api/items' && url.searchParams.get('search') === 'Fixture Product 23');
      assert.equal(filtered.at(-1).searchParams.get('page'), '1');
      assert.equal(await page.$('a[aria-label="Go to next page"]'), null, 'Filtered single page must not use the summary count');

      await page.goto(`${origin}/sales/new`, { waitUntil: 'networkidle0' });
      await page.locator('button[aria-label="Add product"]').click();
      await page.waitForSelector('button[aria-label="Increase quantity"]');
      await tapText(page, 'বিল ও পেমেন্ট', 'button span');
      const bill = '[role=dialog] button';
      await tapText(page, 'কার্ড', bill);
      await tapText(page, 'অ্যাকাউন্ট নির্বাচন', bill);
      await tapText(page, 'Fixture Bank', '[role=option]');
      await tapText(page, 'মোবাইল', bill);
      const writesBeforeMissingAccount = writes.length;
      await tapText(page, 'বিক্রি সম্পন্ন · ৳২০', bill);
      await page.waitForFunction(() => document.body.innerText.includes('ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্ট নির্বাচন করুন'));
      assert.equal(writes.length, writesBeforeMissingAccount, 'Non-cash payment requires an explicit account');
      await tapText(page, 'অ্যাকাউন্ট নির্বাচন', bill);
      assert.deepEqual(await page.$$eval('[role=option]', elements => elements.map(element => element.textContent)), ['Fixture Mobile', 'Fixture Wallet']);
      await tapText(page, 'Fixture Wallet', '[role=option]');
      await tapText(page, 'বিক্রি সম্পন্ন · ৳২০', bill);
      await page.waitForFunction(() => document.body.innerText.includes('Fixture rejection'));
      assert.deepEqual(writes.at(-1).body.paymentMethods, [{ paymentId: 'wallet', paymentType: 'mobile_banking', amount: 20 }]);
      await page.waitForFunction(() => ![...document.querySelectorAll('[role=dialog] button')].find(element => element.textContent.includes('বিক্রি সম্পন্ন'))?.disabled);
      await tapText(page, 'ক্যাশ', bill);
      const cashResponse = page.waitForResponse(response => response.url().endsWith('/api/sales'));
      await tapText(page, 'বিক্রি সম্পন্ন · ৳২০', bill);
      await cashResponse;
      assert.deepEqual(writes.at(-1).body.paymentMethods, [{ paymentId: 'cash', paymentType: 'cash', amount: 20 }]);
      assert.equal(errors.length, 0, errors.join('\n'));
    } finally { await browser.close(); }
  });
}
