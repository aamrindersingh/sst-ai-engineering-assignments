import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fakeAgent } from '../shared/fakeAgent.js';
import { startApp } from '../shared/testing.js';
import { createApp } from './app.js';
import { checkStock, filterProducts, searchProduct } from './data.js';
import { checkStockTool, filterProductsTool, searchProductTool, shoppingTools } from './tools.js';

const names = (result) => result.products.map((p) => p.name);

test('price lookup', () => {
  assert.equal(searchProduct('MacBook Air').products[0].price, 90000);
  assert.equal(searchProduct('macbook').products[0].name, 'MacBook Air');
  assert.equal(searchProduct('iPhone').found, false);
});

test('laptops up to 60000 include the boundary price and show stock', () => {
  const result = filterProducts({ category: 'laptop', maxPrice: 60000 });
  assert.deepEqual(names(result), ['Lenovo IdeaPad', 'ASUS Vivobook', 'Dell Inspiron']);
  assert.equal(result.products.find((p) => p.name === 'Dell Inspiron').inStock, false);
});

test('ram filter combined with budget', () => {
  const result = filterProducts({ category: 'laptop', maxPrice: 60000, minRamGB: 16 });
  assert.deepEqual(names(result), ['ASUS Vivobook', 'Dell Inspiron']);
  const available = result.products.filter((p) => p.inStock);
  assert.deepEqual(available.map((p) => p.name), ['ASUS Vivobook']);
});

test('accessories without ram never match a ram filter', () => {
  assert.equal(filterProducts({ category: 'accessories', minRamGB: 4 }).count, 0);
  assert.equal(filterProducts({ category: 'accessories', maxPrice: 3500 }).count, 2);
});

test('stock check', () => {
  assert.equal(checkStock('Dell Inspiron').products[0].available, false);
  assert.equal(checkStock('Logitech Mouse').products[0].stock, 20);
  assert.equal(checkStock('toaster').found, false);
});

test('tool wrappers use the contract names and validate input', async () => {
  assert.deepEqual(shoppingTools.map((t) => t.name), ['search_product', 'filter_products', 'check_stock']);
  assert.equal(JSON.parse(await searchProductTool.invoke({ productName: 'Mouse' })).found, true);
  assert.equal(JSON.parse(await filterProductsTool.invoke({ category: 'laptop', maxPrice: 50000 })).count, 1);
  assert.equal(JSON.parse(await checkStockTool.invoke({ productName: 'Keyboard' })).products[0].available, true);
  await assert.rejects(() => filterProductsTool.invoke({ category: 'laptop', maxPrice: -1 }));
});

test('endpoint validates and returns the final text only', async () => {
  const api = await startApp(createApp({ agent: fakeAgent('The ASUS Vivobook fits.') }));
  assert.equal((await api.post('/shopping/chat', { prompt: '' })).status, 400);
  const { status, body } = await api.post('/shopping/chat', { prompt: 'laptop under 60000?' });
  await api.close();
  assert.equal(status, 200);
  assert.deepEqual(body, { response: 'The ASUS Vivobook fits.' });
});
