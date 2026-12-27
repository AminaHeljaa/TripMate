import { expenseModel } from '../models/expenseModel.js';

const CATEGORIES = ['Smještaj', 'Prevoz', 'Hrana', 'Aktivnosti', 'Ostalo'];
const parseId = value => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 4294967295 ? id : null;
};
const money = value => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(\.\d{1,2})?$/.test(value))) return null;
  const amount = Number(value);
  const cents = Math.round(amount * 100);
  return Number.isFinite(amount) && cents > 0 && cents <= 999999999999 &&
    Math.abs(amount - cents / 100) < 0.000001 ? cents / 100 : null;
};
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value >= '1000-01-01' && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

// POST zahtijeva sva polja; PUT dozvoljava samo odabrana polja.
function expenseValues(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const values = {};
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2 || body.title.trim().length > 200) return null;
    values.title = body.title.trim();
  }
  if (!partial || body.amount !== undefined) {
    const amount = money(body.amount);
    if (amount === null) return null;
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
    if (!partial || typeof body.is_settled !== 'boolean') return null;
    values.is_settled = body.is_settled;
  }
  return values;
}

const handle = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (error) {
    if (error.status) return res.status(error.status).json({ message: error.message });
    console.error('Expense API error:', error.code || error.message);
    res.status(500).json({ message: 'Greška pri radu s troškovima.' });
  }
};

export const expenseController = {
  list: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId);
    const category = req.query.category;
    if (!tripId || (category !== undefined && !CATEGORIES.includes(category))) {
      return res.status(400).json({ message: 'Nevažeći ID putovanja ili kategorija.' });
    }
    res.json(await expenseModel.getDashboardData(tripId, req.user.id, category));
  }),
  create: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId), values = expenseValues(req.body);
    if (!tripId || !values) return res.status(400).json({ message: 'Provjerite naziv, iznos (do 2 decimale), kategoriju, datum i platitelja.' });
    res.status(201).json(await expenseModel.create(tripId, values, req.user.id));
  }),
  update: handle(async (req, res) => {
    const id = parseId(req.params.id), values = expenseValues(req.body, true);
    if (!id || !values || !Object.keys(values).length) return res.status(400).json({ message: 'Provjerite podatke za izmjenu troška.' });
    res.json(await expenseModel.update(id, values, req.user.id));
  }),
  remove: handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Nevažeći ID troška.' });
    await expenseModel.remove(id, req.user.id);
    res.status(204).end();
  }),
  settle: handle(async (req, res) => {
    const tripId = parseId(req.params.tripId), from = parseId(req.body?.from_user_id);
    const to = parseId(req.body?.to_user_id), amount = money(req.body?.amount);
    if (!tripId || !from || !to || from === to || amount === null) {
      return res.status(400).json({ message: 'Podaci za poravnanje duga nisu ispravni.' });
    }
    res.json(await expenseModel.settleTransfer(tripId, { from_user_id: from, to_user_id: to, amount }, req.user.id));
  }),
};
