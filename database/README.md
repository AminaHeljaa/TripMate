# Lokalna MySQL baza

Potrebni su MySQL Server 8.0.16 ili noviji i MySQL Workbench. Workbench služi za povezivanje na server.

1. U Workbenchu otvori svoju lokalnu konekciju.
2. Odaberi File → Open SQL Script i otvori `database/001_schema.sql`.
3. Pokreni cijelu skriptu dugmetom s munjom (Execute).
4. Osvježi Schemas i proširi `tripsquad` → Tables.

Za vlastite naslovne fotografije na već postojećoj bazi pokreni i
`database/002_trip_cover_image.sql`. Skripta povećava kapacitet kolone
`trips.cover_image` i čuva postojeće podatke.

Svaka članica pokreće istu skriptu na svom lokalnom serveru. Skripta ne briše podatke. Ako se struktura kasnije promijeni, potrebna je nova migracija jer `CREATE TABLE IF NOT EXISTS` ne mijenja postojeće tabele.

Skripta kreira strukturu bez demo podataka. React trenutno koristi localStorage, pa tabele neće biti popunjene korištenjem aplikacije dok se ne poveže backend.

## Pokretanje Express API-ja

1. U folderu projekta pokreni `npm install`.
2. Kopiraj `backend/.env.example` u `backend/.env`.
3. U `backend/.env` upiši podatke svoje lokalne MySQL konekcije. Lozinka se razlikuje za svaku članicu. Ova datoteka se ne šalje na GitHub.
4. Pokreni `npm run dev:api` i otvori http://localhost:5000/api/health.

Uspješna provjera prikazuje `{"status":"ok","database":"connected"}`.

Ovo provjerava konekciju. Frontend još koristi localStorage i nije povezan s API rutama.
