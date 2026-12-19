import { pool } from '../config/db.js';

// DOHVAT PODATAKA PRIJAVLJENOG KORISNIKA
export const getProfile = async (req, res) => {
    try {
        const [users] = await pool.query(
            `SELECT id, first_name, last_name, email,
                    avatar_color, avatar_url, cover_image, created_at
             FROM users
             WHERE id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'Korisnik nije pronađen.'
            });
        }

        return res.status(200).json(users[0]);

    } catch (error) {
        console.error('Greška pri dohvatu profila:', error);

        return res.status(500).json({
            message: 'Dohvat profila nije uspio.'
        });
    }
};


// AŽURIRANJE PODATAKA PROFILA
export const updateProfile = async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            avatar_color,
            avatar_url,
            cover_image
        } = req.body;

        if (!first_name?.trim() || !last_name?.trim() || !email?.trim()) {
            return res.status(400).json({
                message: 'Ime, prezime i email su obavezni.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const [existingUsers] = await pool.query(
            'SELECT id FROM users WHERE email = ? AND id != ?',
            [normalizedEmail, req.user.id]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'Ova email adresa već pripada drugom korisniku.'
            });
        }

        await pool.query(
            `UPDATE users
             SET first_name = ?,
                 last_name = ?,
                 email = ?,
                 avatar_color = ?,
                 avatar_url = ?,
                 cover_image = ?
             WHERE id = ?`,
            [
                first_name.trim(),
                last_name.trim(),
                normalizedEmail,
                avatar_color || '#0FA3A3',
                avatar_url || null,
                cover_image || null,
                req.user.id
            ]
        );

        const [users] = await pool.query(
            `SELECT id, first_name, last_name, email,
                    avatar_color, avatar_url, cover_image, created_at
             FROM users
             WHERE id = ?`,
            [req.user.id]
        );

        return res.status(200).json({
            message: 'Profil je uspješno ažuriran.',
            user: users[0]
        });

    } catch (error) {
        console.error('Greška pri ažuriranju profila:', error);

        return res.status(500).json({
            message: 'Ažuriranje profila nije uspjelo.'
        });
    }
};
