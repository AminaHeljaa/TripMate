import { expenseModel } from '../models/expenseModel.js';

const CATEGORIES = ['Smještaj', 'Prevoz', 'Hrana', 'Aktivnosti', 'Ostalo'];

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function expenseValues(body = {}, partial = false) {
  const values = {};
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2 || body.title.trim().length > 200) return null;
    values.title = body.title.trim();
  }
  if (!partial || body.amount !== undefined) {
    const amount = Number(body.amount);
    if (body.amount == null || !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) return null;
    values.amount = amount;
  }
  if (!partial || body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) return null;
    values.category = body.category;
  }
  if (!partial || body.expense_date !== undefined) {
    if (!validDate(body.expense_date)) return null;
    values.expense_date = body.expense_date;
  }
  if (!partial || body.paid_by_user_id !== undefined) {
    const payerId = parseId(body.paid_by_user_id);
    if (!payerId) return null;
    values.paid_by_user_id = payerId;
  }
  if (body.is_settled !== undefined) {
    if (typeof body.is_settled !== 'boolean') return null;
    values.is_settled = body.is_settled;
  }
  return values;
}

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ message: 'Odabrani član ne pripada ovom putovanju.' });
    console.error('Expense API error:', error);
    res.status(500).json({ message: 'Greška pri radu s troškovima.' });
  }
};

export const expenseController = {
  list: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId);
    if (!tripId) return res.status(400).json({ message: 'Nevažeći ID putovanja.' });
    if (!await expenseModel.isTripMember(tripId, req.user.id)) return res.status(404).json({ message: 'Putovanje nije pronađeno.' });
    const result = await expenseModel.getDashboardData(tripId);
    const category = req.query.category;
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Nepoznata kategorija troška.' });
      result.expenses = result.expenses.filter((expense) => expense.category === category);
    }
    res.json(result);
  }),

  create: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId);
    const values = expenseValues(req.body);
    if (!tripId || !values) return res.status(400).json({ message: 'Provjerite unesene podatke troška.' });
    if (!await expenseModel.isTripMember(tripId, req.user.id)) return res.status(404).json({ message: 'Putovanje nije pronađeno.' });
    if (!await expenseModel.isTripMember(tripId, values.paid_by_user_id)) return res.status(400).json({ message: 'Osoba koja je platila mora biti član putovanja.' });
    res.status(201).json(await expenseModel.create(tripId, values));
  }),

  update: handle(async (req, res) => {
    const expenseId = parseId(req.params.id);
    const values = expenseValues(req.body, true);
    if (!expenseId || !values || Object.keys(values).length === 0) return res.status(400).json({ message: 'Provjerite podatke za izmjenu troška.' });
    const existing = await expenseModel.getById(expenseId);
    if (!existing || !await expenseModel.isTripMember(existing.trip_id, req.user.id)) return res.status(404).json({ message: 'Trošak nije pronađen.' });
    if (values.paid_by_user_id && !await expenseModel.isTripMember(existing.trip_id, values.paid_by_user_id)) return res.status(400).json({ message: 'Osoba koja je platila mora biti član putovanja.' });
    res.json(await expenseModel.update(expenseId, values));
  }),

  remove: handle(async (req, res) => {
    const expenseId = parseId(req.params.id);
    if (!expenseId) return res.status(400).json({ message: 'Nevažeći ID troška.' });
    const existing = await expenseModel.getById(expenseId);
    if (!existing || !await expenseModel.isTripMember(existing.trip_id, req.user.id)) return res.status(404).json({ message: 'Trošak nije pronađen.' });
    await expenseModel.remove(expenseId);
    res.status(204).end();
  }),

  settle: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId);
    const fromId = parseId(req.body?.from_user_id);
    const toId = parseId(req.body?.to_user_id);
    const amount = Number(req.body?.amount);
    if (!tripId || !fromId || !toId || fromId === toId || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Podaci za poravnanje duga nisu ispravni.' });
    }
    if (!await expenseModel.isTripMember(tripId, req.user.id) ||
        !await expenseModel.isTripMember(tripId, fromId) ||
        !await expenseModel.isTripMember(tripId, toId)) {
      return res.status(404).json({ message: 'Član ili putovanje nisu pronađeni.' });
    }
    res.json(await expenseModel.settleTransfer(tripId, { from_user_id: fromId, to_user_id: toId, amount }, req.user.id));
  }),
};
