import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateDebts, toCents } from '../backend/services/debtCalculator.js';

const members = [{ id: 1, first_name: 'Amel' }, { id: 2, first_name: 'Sara' }, { id: 3, first_name: 'Dženan' }];
const expense = (paid_by_user_id, amount, is_settled = false) => ({ paid_by_user_id, amount, is_settled });
const payment = (from_user_id, to_user_id, amount) => ({ from_user_id, to_user_id, amount });
const sample = [expense(1, 300), expense(2, 90), expense(3, 60)];
const simplify = result => result.debts.map(debt => [debt.fromUser.id, debt.toUser.id, debt.amount]);

test('450 KM: svakome 150 KM, Dženan duguje 90, Sara 60', () => {
  const result = calculateDebts(members, sample);
  assert.equal(result.totalUnsettled, 450);
  assert.deepEqual(simplify(result), [[3, 1, 90], [2, 1, 60]]);
  assert.deepEqual(result.balances.map(b => b.amount), [150, -60, -90]);
});
test('prva uplata trajno umanjuje samo odgovarajući dug', () => {
  assert.deepEqual(simplify(calculateDebts(members, sample, [payment(3, 1, 90)])), [[2, 1, 60]]);
});
test('djelimična uplata ostavlja preostali iznos', () => {
  assert.deepEqual(simplify(calculateDebts(members, sample, [payment(3, 1, 30)])), [[2, 1, 60], [3, 1, 60]]);
});
test('sve uplate zatvaraju krug', () => {
  assert.deepEqual(calculateDebts(members, sample, [payment(3, 1, 90), payment(2, 1, 60)]).debts, []);
});
test('poravnati troškovi ne ulaze u novi obračun', () => {
  assert.deepEqual(simplify(calculateDebts(members, [expense(1, 300, true), expense(2, 30)])), [[1, 2, 10], [3, 2, 10]]);
});
test('fening se ne gubi kod podjele', () => {
  assert.deepEqual(simplify(calculateDebts(members, [expense(2, 0.01)])), [[1, 2, 0.01]]);
  assert.equal(toCents(0.29), 29);
});
test('nejednako djeljiv iznos: zbroj salda je 0 u feningu', () => {
  const result = calculateDebts(members, [expense(1, 10)]);
  assert.equal(result.balances.reduce((sum, balance) => sum + toCents(balance.amount), 0), 0);
  assert.deepEqual(simplify(result), [[2, 1, 3.33], [3, 1, 3.33]]);
});
test('više dužnika i povjerilaca', () => {
  const result = calculateDebts([...members, { id: 4 }], [expense(1, 60), expense(2, 40)]);
  assert.deepEqual(simplify(result), [[3, 1, 25], [4, 1, 10], [4, 2, 15]]);
});
test('jedan član ili prazan skup ne proizvode dug', () => {
  assert.deepEqual(calculateDebts([members[0]], [expense(1, 100)]).debts, []);
  assert.deepEqual(calculateDebts([], []).debts, []);
});
test('jednako plaćeni troškovi nemaju dug', () => {
  assert.deepEqual(calculateDebts(members, [expense(1, 10), expense(2, 10), expense(3, 10)]).debts, []);
});
