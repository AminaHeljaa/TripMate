import { randomUUID } from 'node:crypto';
import { pool } from '../config/db.js';

async function readTrip(id, connection = pool) {
  const [rows] = await connection.execute('SELECT * FROM trips WHERE id = ?', [id]);
  if (!rows.length) return null;
  const [members] = await connection.execute(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.avatar_color,
            u.avatar_url, u.cover_image, u.created_at
       FROM users u JOIN trip_members tm ON tm.user_id = u.id
      WHERE tm.trip_id = ? ORDER BY u.id`, [id]);
  const row = rows[0];
  return { ...row, planned_budget: Number(row.planned_budget), members,
    cover_image: row.cover_image || '', cover_author: row.cover_author || '',
    cover_license: row.cover_license || '', cover_source_url: row.cover_source_url || '' };
}

async function summary(id) {
  const trip = await readTrip(id);
  if (!trip) return null;
  const [[expenses]] = await pool.execute(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM trip_expenses WHERE trip_id = ?', [id]);
  return { ...trip, total_spent: Number(expenses.total),
    packing_ready: 0, packing_total: 0 };
}

export const tripModel = {
  getById: summary,

  async getForMember(id, userId) {
    const [rows] = await pool.execute('SELECT id FROM trip_members WHERE trip_id = ? AND user_id = ?', [id, userId]);
    return rows.length ? summary(id) : null;
  },

  async listForMember(userId) {
    const [rows] = await pool.execute(
      `SELECT t.id FROM trips t JOIN trip_members tm ON tm.trip_id = t.id
        WHERE tm.user_id = ? ORDER BY t.id DESC`, [userId]);
    return Promise.all(rows.map(({ id }) => summary(id)));
  },

  async create(userId, data) {
    const connection = await pool.getConnection();
    let id;
    try {
      await connection.beginTransaction();
      const inviteCode = randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
      const [result] = await connection.execute(
        `INSERT INTO trips (title, destination, start_date, end_date, planned_budget, invite_code,
          created_by, cover_image, cover_author, cover_license, cover_source_url)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.title, data.destination, data.start_date, data.end_date, data.planned_budget,
          inviteCode, userId, data.cover_image || null, data.cover_author || null,
          data.cover_license || null, data.cover_source_url || null]);
      id = result.insertId;
      await connection.execute('INSERT INTO trip_members (trip_id, user_id) VALUES (?, ?)', [id, userId]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return summary(id);
  },

  async joinByCode(userId, code) {
    const [rows] = await pool.execute('SELECT id FROM trips WHERE invite_code = ?', [code.trim()]);
    if (!rows.length) return null;
    await pool.execute('INSERT INTO trip_members (trip_id, user_id) VALUES (?, ?)', [rows[0].id, userId]);
    return summary(rows[0].id);
  },

  async update(id, data) {
    await pool.execute(
      `UPDATE trips SET title = ?, destination = ?, start_date = ?, end_date = ?,
        planned_budget = ?, cover_image = ?, cover_author = ?, cover_license = ?,
        cover_source_url = ? WHERE id = ?`,
      [data.title, data.destination, data.start_date, data.end_date, data.planned_budget,
        data.cover_image || null, data.cover_author || null, data.cover_license || null,
        data.cover_source_url || null, id]);
  },

  async remove(id) {
    await pool.execute('DELETE FROM trips WHERE id = ?', [id]);
  },
};
