import { pool } from '../config/db.js';
import { calculateDebts, toCents } from '../services/debtCalculator.js';

const fail = (status, message) => Object.assign(new Error(message), { status });
const mapExpense = row => ({ ...row, amount: Number(row.amount), is_settled: Boolean(Number(row.is_settled)) });

async function isTripMember(tripId, userId, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ? LIMIT 1', [tripId, userId]);
  return rows.length > 0;
}

// Zaključavanje reda putovanja serijalizira istovremene promjene i poravnanja.
async function withTrip(tripId, userId, operation) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [trips] = await connection.execute('SELECT id FROM trips WHERE id = ? FOR UPDATE', [tripId]);
    if (!trips.length || !await isTripMember(tripId, userId, connection)) {
      throw fail(404, 'Putovanje nije pronađeno.');
    }
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listByTrip(tripId, category, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT id, trip_id, title, amount, category, expense_date, paid_by_user_id, is_settled
       FROM trip_expenses WHERE trip_id = ?${category ? ' AND category = ?' : ''}
       ORDER BY expense_date DESC, id DESC`, category ? [tripId, category] : [tripId]);
  return rows.map(mapExpense);
}

async function readPayments(tripId, connection) {
  const [rows] = await connection.execute(
    'SELECT from_user_id, to_user_id, amount FROM trip_settlements WHERE trip_id = ? ORDER BY id', [tripId]);
  return rows;
}

async function readDebts(tripId, connection) {
  const [members] = await connection.execute(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.avatar_color, u.avatar_url, u.created_at
       FROM users u JOIN trip_members tm ON tm.user_id = u.id
       WHERE tm.trip_id = ? ORDER BY u.id`, [tripId]);
  const expenses = await listByTrip(tripId, undefined, connection);
  const payments = await readPayments(tripId, connection);
  return { ...calculateDebts(members, expenses, payments), settlementsPending: payments.length > 0 };
}

async function ensureNoPartialPayments(tripId, connection) {
  if ((await readPayments(tripId, connection)).length) {
    throw fail(409, 'Poravnanje je u toku. Dovršite preostala dugovanja prije promjene aktivnih troškova.');
  }
}

async function getById(id, connection = pool) {
  const [rows] = await connection.execute('SELECT * FROM trip_expenses WHERE id = ?', [id]);
  return rows.length ? mapExpense(rows[0]) : null;
}

async function withExpense(id, userId, operation) {
  const initial = await getById(id);
  if (!initial) throw fail(404, 'Trošak nije pronađen.');
  return withTrip(initial.trip_id, userId, async connection => {
    const expense = await getById(id, connection);
    if (!expense) throw fail(404, 'Trošak nije pronađen.');
    return operation(connection, expense);
  });
}

export const expenseModel = {
  isTripMember,
  listByTrip,
  getById,

  async getDashboardData(tripId, userId, category) {
    return withTrip(tripId, userId, async connection => ({
      expenses: await listByTrip(tripId, category, connection),
      // Filter utiče samo na listu, ne na ukupna dugovanja.
      ...await readDebts(tripId, connection),
    }));
  },

  async create(tripId, data, userId) {
    return withTrip(tripId, userId, async connection => {
      await ensureNoPartialPayments(tripId, connection);
      if (!await isTripMember(tripId, data.paid_by_user_id, connection)) {
        throw fail(400, 'Osoba koja je platila mora biti član putovanja.');
      }
      const [result] = await connection.execute(
        `INSERT INTO trip_expenses (trip_id, title, amount, category, expense_date, paid_by_user_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [tripId, data.title, data.amount, data.category, data.expense_date, data.paid_by_user_id]);
      return getById(result.insertId, connection);
    });
  },

  async update(id, data, userId) {
    return withExpense(id, userId, async (connection, expense) => {
      if (!expense.is_settled || data.is_settled === false) {
        await ensureNoPartialPayments(expense.trip_id, connection);
      }
      if (data.paid_by_user_id && !await isTripMember(expense.trip_id, data.paid_by_user_id, connection)) {
        throw fail(400, 'Osoba koja je platila mora biti član putovanja.');
      }
      const fields = [], values = [];
      for (const key of ['title', 'amount', 'category', 'expense_date', 'paid_by_user_id', 'is_settled']) {
        if (data[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(data[key]);
        }
      }
      await connection.execute(`UPDATE trip_expenses SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
      return getById(id, connection);
    });
  },

  async remove(id, userId) {
    return withExpense(id, userId, async (connection, expense) => {
      if (!expense.is_settled) await ensureNoPartialPayments(expense.trip_id, connection);
      await connection.execute('DELETE FROM trip_expenses WHERE id = ?', [id]);
    });
  },

  async settleTransfer(tripId, data, userId) {
    return withTrip(tripId, userId, async connection => {
      const { debts } = await readDebts(tripId, connection);
      const match = debts.find(debt => debt.fromUser.id === data.from_user_id && debt.toUser.id === data.to_user_id);
      // Dug se provjerava ponovo pod zaključavanjem; nema dvostruke uplate.
      if (!match || toCents(data.amount) > toCents(match.amount)) {
        throw fail(409, 'Dugovanje više nije aktuelno. Osvježite prikaz.');
      }
      await connection.execute(
        `INSERT INTO trip_settlements (trip_id, from_user_id, to_user_id, amount, settled_by_user_id)
         VALUES (?, ?, ?, ?, ?)`, [tripId, data.from_user_id, data.to_user_id, data.amount, userId]);
      const remaining = await readDebts(tripId, connection);
      const allSettled = remaining.debts.length === 0;
      if (allSettled) {
        await connection.execute('UPDATE trip_expenses SET is_settled = TRUE WHERE trip_id = ? AND is_settled = FALSE', [tripId]);
        // Privremene uplate pripadaju završenom krugu; status ostaje u trip_expenses.
        await connection.execute('DELETE FROM trip_settlements WHERE trip_id = ?', [tripId]);
      }
      return { allSettled };
    });
  },
};
