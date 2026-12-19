import jwt from 'jsonwebtoken';

// Provjera da li je korisnik prijavljen
export const authenticateToken = (req, res, next) => {
    try {
        // Preuzimanje tokena iz Authorization zaglavlja
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: 'Pristup nije dozvoljen. Prijavite se.'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: 'Token nije pronađen.'
            });
        }

        // Provjera ispravnosti tokena
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Čuvanje podataka o prijavljenom korisniku
        req.user = decoded;
        next();

    } catch (error) {
        return res.status(403).json({
            message: 'Nevažeća ili istekla sesija.'
        });
    }
};
