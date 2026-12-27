// Pokrenuti NAKON pokretanja API-ja: node tests/expense-api-smoke.js
// Kreira izolovane testne naloge i putovanje; briše SAMO to testno putovanje na kraju.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const api = process.env.TEST_API_URL || 'http://localhost:5000/api';
const suffix = randomUUID().slice(0, 8);
const password = 'TripTest-' + randomUUID();
let tripId, owner;
async function call(path, method = 'GET', body, token, expected = 200) {
  const response = await fetch(api + path, { method, headers: {
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = response.status === 204 ? null : await response.json();
  assert.equal(response.status, expected, method + ' ' + path + ': ' + JSON.stringify(data));
  return data;
}
async function register(first_name) {
  return call('/auth/register', 'POST', { first_name, last_name: 'Test', email: first_name.toLowerCase() + '-' + suffix + '@example.com', password }, undefined, 201);
}
try {
  await call('/health');
  owner = await register('Amel');
  const sara = await register('Sara'), dzenan = await register('Dzenan'), outsider = await register('Outsider');
  const trip = await call('/trips', 'POST', { title: 'API TEST ' + suffix, destination: 'Makarska',
    start_date: '2027-06-01', end_date: '2027-06-05', planned_budget: 700 }, owner.token, 201);
  tripId = trip.id;
  assert.ok(tripId, 'Odgovor kreiranja putovanja mora sadržati ID');
  await call('/trips/join', 'POST', { invite_code: trip.invite_code }, sara.token);
  await call('/trips/join', 'POST', { invite_code: trip.invite_code }, dzenan.token);
  const path = `/trips/${tripId}/expenses`;
  const add = (title, amount, category, paid_by_user_id, expected = 201) =>
    call(path, 'POST', { title, amount, category, expense_date: '2027-06-01', paid_by_user_id }, owner.token, expected);
  await call(path, 'GET', undefined, undefined, 401);
  await call(path, 'GET', undefined, outsider.token, 404);
  await add('Invalid amount', -1, 'Hrana', owner.user.id, 400);
  await add('Invalid member', 1, 'Hrana', outsider.user.id, 400);
  const a = await add('Apartman', 300, 'Smještaj', owner.user.id);
  const b = await add('Gorivo', 90, 'Prevoz', sara.user.id);
  const c = await add('Hrana', 60, 'Hrana', dzenan.user.id);
  const temporary = await add('Za brisanje', 5, 'Ostalo', owner.user.id);
  await call('/expenses/' + temporary.id, 'DELETE', undefined, owner.token, 204);
  await call('/expenses/' + a.id, 'PUT', { title: 'Apartman - ažurirano' }, owner.token);
  await call('/expenses/' + a.id, 'PUT', { amount: 99 }, outsider.token, 404);
  const result = await call(path, 'GET', undefined, sara.token);
  assert.equal(result.expenses.length, 3);
  assert.equal(result.totalUnsettled, 450);
  assert.deepEqual(result.debts.map(d => d.amount).sort((a,b)=>a-b), [60,90]);
  const filtered = await call(path + '?category=Hrana', 'GET', undefined, owner.token);
  assert.equal(filtered.expenses.length, 1);
  assert.equal(filtered.debts.length, 2);
  const pay = (debt) => call(`/trips/${tripId}/settlements`, 'PUT', { from_user_id: debt.fromUser.id,
    to_user_id: debt.toUser.id, amount: debt.amount }, owner.token);
  await pay(result.debts[0]);
  await add('Blokirano poravnanje', 1, 'Hrana', owner.user.id, 409);
  let remaining = await call(path, 'GET', undefined, owner.token);
  assert.equal(remaining.debts.length, 1);
  assert.equal((await pay(remaining.debts[0])).allSettled, true);
  remaining = await call(path, 'GET', undefined, owner.token);
  assert.equal(remaining.debts.length, 0);
  assert.ok(remaining.expenses.every(e=>e.is_settled));
  const manual = await add('Ručni test', 12, 'Hrana', owner.user.id);
  await call('/expenses/' + manual.id, 'PUT', { is_settled: true }, owner.token);
  assert.equal((await call(path, 'GET', undefined, owner.token)).debts.length, 0);
  console.log('PASS: JWT, članstvo, CRUD, filter, obračun, poravnanje i ponovno čitanje iz baze.');
} finally {
  if (tripId && owner) await call('/trips/' + tripId, 'DELETE', undefined, owner.token, 204);
}
