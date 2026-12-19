import { tripModel } from '../models/tripModel.js';

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function tripValues(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const destination = typeof body.destination === 'string' ? body.destination.trim() : '';
  const start = body.start_date;
  const end = body.end_date;
  const budget = Number(body.planned_budget);
  const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  if (!title || title.length > 200 || !destination || destination.length > 200 ||
      !validDate(start) || !validDate(end) || end < start || body.planned_budget == null ||
      !Number.isFinite(budget) || budget < 0 || budget > 9999999999.99) return null;
  const optional = {};
  for (const key of ['cover_image', 'cover_author', 'cover_license', 'cover_source_url']) {
    if (body[key] !== undefined && typeof body[key] !== 'string') return null;
    optional[key] = body[key];
  }
  return { title, destination, start_date: start, end_date: end, planned_budget: budget, ...optional };
}

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Zapis već postoji ili ste već član putovanja.' });
    res.status(500).json({ message: 'Greška pri radu s bazom.' });
  }
};

export const tripController = {
  list: handle(async (req, res) => res.json(await tripModel.listForMember(req.user.id))),
  get: handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Nevažeći ID putovanja.' });
    const trip = await tripModel.getForMember(id, req.user.id);
    if (!trip) return res.status(404).json({ message: 'Putovanje nije pronađeno.' });
    res.json(trip);
  }),
  create: handle(async (req, res) => {
    const values = tripValues(req.body);
    if (!values) return res.status(400).json({ message: 'Provjeri podatke putovanja.' });
    res.status(201).json(await tripModel.create(req.user.id, values));
  }),
  join: handle(async (req, res) => {
    const code = req.body?.invite_code;
    if (typeof code !== 'string' || !code.trim()) return res.status(400).json({ message: 'Nedostaje pozivni kod.' });
    const trip = await tripModel.joinByCode(req.user.id, code.toUpperCase());
    if (!trip) return res.status(404).json({ message: 'Pozivni kod nije pronađen.' });
    res.json(trip);
  }),
  update: handle(async (req, res) => {
    const id = parseId(req.params.id);
    const values = tripValues(req.body);
    if (!id || !values) return res.status(400).json({ message: 'Provjeri podatke putovanja.' });
    const trip = await tripModel.getForMember(id, req.user.id);
    if (!trip) return res.status(404).json({ message: 'Putovanje nije pronađeno.' });
    await tripModel.update(id, { ...trip, ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) });
    res.json(await tripModel.getById(id));
  }),
  remove: handle(async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Nevažeći ID putovanja.' });
    if (!await tripModel.getForMember(id, req.user.id)) return res.status(404).json({ message: 'Putovanje nije pronađeno.' });
    await tripModel.remove(id);
    res.status(204).end();
  }),
};
