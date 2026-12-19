
import { pool } from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// REGISTRACIJA KORISNIKA
export const register = async (req, res) => {
    try {
        const { first_name, last_name, email, password } = req.body;

        // Provjera obaveznih podataka
        if (!first_name || !last_name || !email || !password) {
            return res.status(400).json({
                message: 'Sva polja su obavezna.'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Lozinka mora imati najmanje 6 karaktera.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Provjera da li korisnik već postoji
        const [existingUsers] = await pool.query(
            'SELECT id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: 'Korisnik s ovom email adresom već postoji.'
            });
        }

        // Hashiranje lozinke
        const passwordHash = await bcrypt.hash(password, 10);

        // Spremanje korisnika u bazu
        const [result] = await pool.query(
            `INSERT INTO users
       (first_name, last_name, email, password_hash, avatar_color)
       VALUES (?, ?, ?, ?, ?)`,
            [
                first_name.trim(),
                last_name.trim(),
                normalizedEmail,
                passwordHash,
                '#0FA3A3'
            ]
        );

        // Dohvatanje novog korisnika
        const [users] = await pool.query(
            `SELECT id, first_name, last_name, email,
              avatar_color, avatar_url, cover_image, created_at
       FROM users WHERE id = ?`,
            [result.insertId]
        );

        const user = users[0];

        // Generisanje JWT tokena
        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(201).json({
            message: 'Registracija je uspješna!',
            user,
            token
        });

    } catch (error) {
        console.error('Greška pri registraciji:', error);

        return res.status(500).json({
            message: 'Došlo je do greške prilikom registracije.'
        });
    }
};


// PRIJAVA KORISNIKA
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Unesite email i lozinku.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Pronalazak korisnika prema email adresi
        const [users] = await pool.query(
            'SELECT * FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Pogrešan email ili lozinka.'
            });
        }

        const user = users[0];

        // Provjera lozinke
        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Pogrešan email ili lozinka.'
            });
        }

        // Generisanje tokena
        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Ne šaljemo hash lozinke frontend-u
        delete user.password_hash;

        return res.status(200).json({
            message: 'Prijava je uspješna!',
            user,
            token
        });

    } catch (error) {
        console.error('Greška pri prijavi:', error);

        return res.status(500).json({
            message: 'Došlo je do greške prilikom prijave.'
        });
    }
};
