import { pool } from '../config/db.js';

const toCents = (value) => Math.round(Number(value) * 100);
const fromCents = (value) => Number((value / 100).toFixed(2));

async function isTripMember(tripId, userId, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT 1 FROM trip_members WHERE trip_id = ? AND user_id = ? LIMIT 1',
    [tripId, userId],
  );
  return rows.length > 0;
}

async function readDebts(tripId, connection = pool) {
  const [members] = await connection.execute(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.avatar_color,
            u.avatar_url, u.cover_image, u.created_at
       FROM users u
       JOIN trip_members tm ON tm.user_id = u.id
      WHERE tm.trip_id = ? ORDER BY u.id`,
    [tripId],
  );

  if (members.length === 0) return [];

  const [expenseRows] = await connection.execute(
    `SELECT paid_by_user_id, amount
       FROM trip_expenses
      WHERE trip_id = ? AND is_settled = FALSE`,
    [tripId],
  );
  const [settlements] = await connection.execute(
    `SELECT from_user_id, to_user_id, amount
       FROM trip_settlements WHERE trip_id = ?`,
    [tripId],
  );

  const totalCents = expenseRows.reduce((sum, row) => sum + toCents(row.amount), 0);
  const baseShare = Math.floor(totalCents / members.length);
  let remainder = totalCents - baseShare * members.length;
  const balances = new Map();

  // Podjela se radi u centima kako bi se izbjegle greške decimalne aritmetike.
  members.forEach((member) => {
    const share = baseShare + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    balances.set(member.id, -share);
  });

  for (const expense of expenseRows) {
    const payerId = Number(expense.paid_by_user_id);
    if (balances.has(payerId)) {
      balances.set(payerId, balances.get(payerId) + toCents(expense.amount));
    }
  }

  // Evidentirana uplata smanjuje dug dužnika i potraživanje povjerioca.
  for (const settlement of settlements) {
    const fromId = Number(settlement.from_user_id);
    const toId = Number(settlement.to_user_id);
    const amount = toCents(settlement.amount);
    if (balances.has(fromId) && balances.has(toId)) {
      balances.set(fromId, balances.get(fromId) + amount);
      balances.set(toId, balances.get(toId) - amount);
    }
  }

  const debtors = [];
  const creditors = [];
  for (const member of members) {
    const balance = balances.get(member.id) || 0;
    if (balance < -1) debtors.push({ user: member, amount: Math.abs(balance) });
    if (balance > 1) creditors.push({ user: member, amount: balance });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const debts = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    if (amount > 1) {
      debts.push({
        id: `${debtors[i].user.id}->${creditors[j].user.id}`,
        fromUser: debtors[i].user,
        toUser: creditors[j].user,
        amount: fromCents(amount),
      });
    }
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount <= 1) i += 1;
    if (creditors[j].amount <= 1) j += 1;
  }
  return debts;
}

export const expenseModel = {
  isTripMember,

  async listByTrip(tripId) {
    const [rows] = await pool.execute(
      `SELECT id, trip_id, title, amount, category, expense_date,
              paid_by_user_id, is_settled
         FROM trip_expenses
        WHERE trip_id = ?
        ORDER BY expense_date DESC, id DESC`,
      [tripId],
    );
    return rows.map((row) => ({ ...row, amount: Number(row.amount), is_settled: Boolean(row.is_settled) }));
  },

  async getDashboardData(tripId) {
    const [expenses] = await pool.execute(
      `SELECT id, trip_id, title, amount, category, expense_date,
              paid_by_user_id, is_settled
         FROM trip_expenses
        WHERE trip_id = ?
        ORDER BY expense_date DESC, id DESC`,
      [tripId],
    );
    return {
      expenses: expenses.map((row) => ({ ...row, amount: Number(row.amount), is_settled: Boolean(row.is_settled) })),
      debts: await readDebts(tripId),
    };
  },

  async create(tripId, data) {
    const [result] = await pool.execute(
      `INSERT INTO trip_expenses
        (trip_id, title, amount, category, expense_date, paid_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [tripId, data.title, data.amount, data.category, data.expense_date, data.paid_by_user_id],
    );
    const [rows] = await pool.execute('SELECT * FROM trip_expenses WHERE id = ?', [result.insertId]);
    return { ...rows[0], amount: Number(rows[0].amount), is_settled: Boolean(rows[0].is_settled) };
  },

  async update(id, data) {
    const fields = [];
    const values = [];
    for (const key of ['title', 'amount', 'category', 'expense_date', 'paid_by_user_id', 'is_settled']) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (fields.length) {
      values.push(id);
      await pool.execute(`UPDATE trip_expenses SET ${fields.join(', ')} WHERE id = ?`, values);
    }
    const [rows] = await pool.execute('SELECT * FROM trip_expenses WHERE id = ?', [id]);
    if (!rows.length) return null;
    return { ...rows[0], amount: Number(rows[0].amount), is_settled: Boolean(rows[0].is_settled) };
  },

  async getById(id) {
    const [rows] = await pool.execute('SELECT * FROM trip_expenses WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async remove(id) {
    await pool.execute('DELETE FROM trip_expenses WHERE id = ?', [id]);
  },

  async settleTransfer(tripId, data, currentUserId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const debts = await readDebts(tripId, connection);
      const matchingDebt = debts.find(
        (debt) => debt.fromUser.id === data.from_user_id && debt.toUser.id === data.to_user_id,
      );
      if (!matchingDebt || data.amount > matchingDebt.amount + 0.01) {
        const error = new Error('Dugovanje više nije aktuelno. Osvježite prikaz.');
        error.status = 409;
        throw error;
      }

      await connection.execute(
        `INSERT INTO trip_settlements
          (trip_id, from_user_id, to_user_id, amount, settled_by_user_id)
         VALUES (?, ?, ?, ?, ?)`,
        [tripId, data.from_user_id, data.to_user_id, data.amount, currentUserId],
      );

      const remainingDebts = await readDebts(tripId, connection);
      const allSettled = remainingDebts.length === 0;
      if (allSettled) {
        await connection.execute('UPDATE trip_expenses SET is_settled = TRUE WHERE trip_id = ?', [tripId]);
        await connection.execute('DELETE FROM trip_settlements WHERE trip_id = ?', [tripId]);
      }
      await connection.commit();
      return { allSettled };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },
};
