// Test stvarnog Express routera i JWT middleware-a uz simulirani model (bez MySQL servera).
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { expenseRoutes } from '../backend/routes/expenseRoutes.js';
import { expenseModel } from '../backend/models/expenseModel.js';
import { pool } from '../backend/config/db.js';

test('Expense REST: autorizacija, validacija, kategorija, četiri metode i poravnanje', async t => {
  const oldSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-secret-not-for-deployment';
  const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET);
  const calls = [];
  for (const [method, result] of Object.entries({
    getDashboardData: { expenses: [], debts: [], settlementsPending: false },
    create: { id: 8 }, update: { id: 8 }, remove: undefined, settleTransfer: { allSettled: true },
  })) t.mock.method(expenseModel, method, async (...args) => { calls.push([method, ...args]); return result; });

  const app = express();
  app.use(express.json());
  app.use('/api', expenseRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = (path, method, body, auth = true) => fetch(base + path, {
    method, headers: { ...(auth ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    assert.equal((await call('/trips/3/expenses', 'GET', null, false)).status, 401);
    assert.equal((await call('/trips/3/expenses?category=Wrong', 'GET')).status, 400);
    assert.equal((await call('/trips/3/expenses?category=Hrana', 'GET')).status, 200);
    assert.deepEqual(calls.pop(), ['getDashboardData', 3, 1, 'Hrana']);
    const payload = { title: 'Apartman', amount: 300, category: 'Smještaj', expense_date: '2027-06-01', paid_by_user_id: 1 };
    for (const bad of [{ amount: 0 }, { amount: 0.001 }, { amount: true }, { category: 'Other' }, { expense_date: '2027-02-30' }, { paid_by_user_id: true }]) {
      assert.equal((await call('/trips/3/expenses', 'POST', { ...payload, ...bad })).status, 400);
    }
    assert.equal((await call('/trips/3/expenses', 'POST', payload)).status, 201);
    assert.deepEqual(calls.pop(), ['create', 3, payload, 1]);
    assert.equal((await call('/expenses/8', 'PUT', { is_settled: true })).status, 200);
    assert.deepEqual(calls.pop(), ['update', 8, { is_settled: true }, 1]);
    assert.equal((await call('/expenses/8', 'PUT', { is_settled: 'true' })).status, 400);
    assert.equal((await call('/expenses/8', 'DELETE')).status, 204);
    assert.deepEqual(calls.pop(), ['remove', 8, 1]);
    assert.equal((await call('/trips/3/settlements', 'PUT', { from_user_id: 2, to_user_id: 1, amount: 0.01 })).status, 200);
    assert.deepEqual(calls.pop(), ['settleTransfer', 3, { from_user_id: 2, to_user_id: 1, amount: 0.01 }, 1]);
    assert.equal(calls.length, 0);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret;
    await pool.end();
  }
});
