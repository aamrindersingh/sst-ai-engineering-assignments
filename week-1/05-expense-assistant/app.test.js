import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fakeAgent } from '../shared/fakeAgent.js';
import { startApp } from '../shared/testing.js';
import { createApp } from './app.js';
import { budgetStatus, categoryExpenses, expenseBreakdown, totalExpenses } from './data.js';
import { expenseTools, getBudgetStatus, getCategoryExpenses } from './tools.js';

test('reference values from the brief', () => {
  assert.equal(totalExpenses(), 13500);
  assert.equal(categoryExpenses('food').total, 2200);
  assert.equal(categoryExpenses('Travel').total, 1800);
  assert.equal(categoryExpenses('shopping').total, 5500);
  assert.equal(categoryExpenses('entertainment').total, 2200);
  assert.equal(categoryExpenses('utilities').total, 1800);
  assert.equal(budgetStatus().remaining, 6500);
});

test('breakdown is sorted and names shopping as highest', () => {
  const { breakdown, highestCategory } = expenseBreakdown();
  assert.equal(highestCategory, 'shopping');
  assert.equal(breakdown[0].total, 5500);
  assert.equal(breakdown.length, 5);
});

test('unknown category is reported, not invented', () => {
  const result = categoryExpenses('rent');
  assert.equal(result.found, false);
  assert.equal(result.total, undefined);
});

test('extra spend of 8000 exceeds the budget by 1500', () => {
  const status = budgetStatus(8000);
  assert.equal(status.withinBudget, false);
  assert.equal(status.overBudgetBy, 1500);
  assert.equal(budgetStatus(6500).withinBudget, true);
});

test('four tools with the contract names, wrapped with schemas', async () => {
  assert.deepEqual(expenseTools.map((t) => t.name), [
    'get_total_expenses',
    'get_category_expenses',
    'get_expense_breakdown',
    'get_budget_status',
  ]);
  assert.equal(JSON.parse(await getCategoryExpenses.invoke({ category: 'food' })).total, 2200);
  assert.equal(JSON.parse(await getBudgetStatus.invoke({})).remaining, 6500);
  await assert.rejects(() => getBudgetStatus.invoke({ plannedExtraSpend: -5 }));
});

test('endpoint behaves like the other agent apis', async () => {
  const api = await startApp(createApp({ agent: fakeAgent('You have spent INR 13,500.') }));
  assert.equal((await api.post('/expenses/chat', { prompt: ' ' })).status, 400);
  const { status, body } = await api.post('/expenses/chat', { prompt: 'How much have I spent?' });
  await api.close();
  assert.equal(status, 200);
  assert.match(body.response, /13,500/);
});
