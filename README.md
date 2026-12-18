# TripMate — Planer grupnih putovanja

**TripMate** je moderna web aplikacija za grupno planiranje putovanja, organizaciju plana puta po danima, zajedničko praćenje troškova i obračun dugova ("ko kome duguje"), kao i raspodjelu opreme i zadataka za ekipu.

---

## Glavne funkcionalnosti

- **Prijava i registracija** — boarding-pass forma za prijavu i registraciju korisnika, uključujući **Demo ulaz** bez unaprijed ubačenih testnih putovanja.
- **Moja putovanja (Dashboard)** — pregled svih putovanja, pretraga, filteri (*Sva putovanja*, *Nadolazeća*, *U toku / Završena*), kreiranje novih putovanja, uređivanje, brisanje i pridruživanje putem pozivnog koda.
- **Slike destinacija (Wikimedia Commons)** — pretraga stvarnih fotografija za bilo koje uneseno mjesto uz prikaz autora, licence i linka na izvor, kao i mogućnost učitavanja vlastite slike.
- **Radni prostor putovanja (`/trips/:tripId`)**:
  - **Pregled**: odbrojavanje do polaska, napredak budžeta, boarding-pass pozivni kod i lista članova ekipe.
  - **Troškovi**: evidencija troškova po kategorijama, grafikon potrošnje (Recharts) i automatski izračun dugova između članova uz poravnanje.
  - **Plan puta**: vremenska linija aktivnosti po danima s lokacijama, cijenama ulaznica i statusom posjete.
  - **Oprema i zaduženja**: praćenje spremnosti opreme i zadataka po članovima ekipe.
- **Profil korisnika (`/profil`)** — uređivanje imena, prezimena, email adrese, avatara, naslovne fotografije, pregled lične statistike i prebacivanje između svijetle i tamne teme.

---

## Tehnologije

- **React 19** + **TypeScript**
- **Vite** (razvojni server i produkcijski build)
- **Tailwind CSS v4**
- **React Router DOM**
- **Framer Motion** (animacije i prijelazi uz podršku za `prefers-reduced-motion`)
- **Lucide React** (ikonice)
- **Recharts** (grafikoni troškova)
- **canvas-confetti** (vizualne proslave pri poravnanju duga ili spremnoj opremi)

---

## Struktura projekta

```text
├── public/                 # Statički resursi (npr. pozadina.jpg)
├── src/
│   ├── api/
│   │   ├── tripMateApi.ts  # API servisni sloj (localStorage priprema za backend rute)
│   │   └── wikimediaApi.ts # Pretraga slika destinacija preko Wikimedia/Wikipedia API-ja
│   ├── assets/             # Lokalne slike za login razglednice
│   ├── components/         # Višekratne UI komponente i modali
│   ├── constants/          # Kategorije troškova i metapodaci
│   ├── context/            # ThemeContext (svijetla / tamna tema)
│   ├── pages/              # Stranice (Login, Register, MyTrips, TripWorkspace, Profile)
│   ├── styles/             # Dodatni stilovi tema i animacija
│   ├── types/              # TypeScript modeli podataka
│   └── utils/              # Pomoćne funkcije (formatiranje, gradienti, konfete)
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Kako pokrenuti projekat u Visual Studio Code-u (lokalno)

### 1. Šta je potrebno instalirati

1. **Node.js (LTS verzija — preporučeno v20 ili novija)**  
   Preuzmi sa: [https://nodejs.org/](https://nodejs.org/)  
   Instalacijom Node.js-a automatski dobijaš i `npm`.  
   Provjera u terminalu nakon instalacije:
   ```bash
   node -v
   npm -v
   ```
2. **Visual Studio Code**  
   Preuzmi sa: [https://code.visualstudio.com/](https://code.visualstudio.com/)
3. **Preporučene VS Code ekstenzije** (opcionalno, za lakši rad):
   - **ES7+ React/Redux/React-Native snippets**
   - **Tailwind CSS IntelliSense**
   - **Prettier - Code formatter**
   - **ESLint**

---

### 2. Otvaranje i pokretanje projekta u VS Code-u

1. Preuzmi ili raspakuj projekat u folder na računaru (ili kloniraj putem Git-a).
2. Otvori **Visual Studio Code**, klikni na **File → Open Folder...** i odaberi glavni folder projekta (onaj u kojem se nalazi `package.json`).
3. Otvori ugrađeni terminal u VS Code-u:  
   - Meni: **Terminal → New Terminal**  
   - Ili prečica: ``Ctrl + ` `` (Windows/Linux) odnosno ``Cmd + ` `` (macOS)
4. Instaliraj sve potrebne biblioteke (dovoljno je pokrenuti jednom):
   ```bash
   npm install
   ```
5. Pokreni razvojni server:
   ```bash
   npm run dev
   ```
6. Kada se u terminalu pojavi link (npr. `http://localhost:3000`), drži `Ctrl` (`Cmd` na Macu) i klikni na njega — ili otvori u pretraživaču:
   ```text
   http://localhost:3000
   ```

---

## Dostupne npm skripte

| Komanda | Opis |
| :--- | :--- |
| `npm run dev` | Pokreće lokalni Vite razvojni server na portu `3000` |
| `npm run lint` | Provjerava TypeScript tipove (`tsc --noEmit`) |
| `npm run build` | Pravi produkcijski build u folderu `dist/` |
| `npm run preview` | Pokreće lokalni pregled produkcijskog builda |

---

## Napomena za povezivanje s backendom i bazom

- Sav API sloj se nalazi u `src/api/tripMateApi.ts`, a modeli u `src/types/models.ts`.
- Trenutno se podaci čuvaju lokalno u `localStorage`-u pretraživača s potpuno praznom početnom bazom (bez unaprijed unesenih testnih putovanja, troškova ili korisnika).
- Kada backend (Express + baza) bude spreman, dovoljno je zamijeniti metode unutar `src/api/tripMateApi.ts` stvarnim `fetch` / `axios` pozivima prema API rutama.
