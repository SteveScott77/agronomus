# Agronomus (farmapp)

Magyar nyelvű **gazdaságirányítási rendszer** — az eredeti Agronomus alkalmazás
újraépítése React + Vite + **Supabase** alapokon, modernizált UI/UX-szel.

Digitális munkalap gazdaságoknak: területek, partnerek, gépek, anyagok és
munkatípusok nyilvántartása, 5 lépéses munkalap-varázsló dózis-szétosztással,
státusz-életciklus, nyomtatható munkalap és KPI dashboard — több cég (multi-tenant)
kezelésével.

## Funkciók

- **Bejelentkezés / regisztráció / jelszó-visszaállítás** (Supabase Auth)
- **Több cég** — cégválasztó, cégváltás, új cég létrehozása demó adatokkal
- **Dashboard** — összes terület, munkák száma és státusz-megoszlása (diagram),
  kiadások, üzemanyag, üzemóra, teljesített terület, input anyagok értéke
- **Területek** — lista + **térkép nézet** (OpenStreetMap/Leaflet, nem kell API kulcs),
  szűrés (állapot, termény, méret), blokk azonosító és topográfiai szám
- **Törzsadatok** — partnerek, eszköz kategóriák, eszközök (rendszám, alvázszám,
  tulajdonos/üzemeltető), anyagok (egységár az értékszámításhoz), munkatípusok
- **Munkalapok** — 5 lépéses varázsló:
  1. Alap információk (munkavégző, eszköz, dátumok, üzemóra, üzemanyag)
  2. Jellemzők (munkatípus, input anyagok, keverék kapcsoló, területválasztás
     listából vagy térképről)
  3. Keverékek (max 3, anyagonkénti dózissal)
  4. Munkasorok (területenkénti státusz és elvégzett munka + **automatikus
     dózis-szétosztás** terület-arányosan, különbözet kijelzéssel)
  5. Összegzés
  - Piszkozat mentés, státusz-életciklus (piszkozat → kiadva → folyamatban →
    befejezett → jóváhagyott → lezárt), **nyomtatható munkalap** aláírás-mezőkkel
- Sötét mód, reszponzív felület, üres állapotok, keresés/szűrés mindenhol

## Beüzemelés

1. **Supabase projekt**: hozz létre egy projektet a [supabase.com](https://supabase.com)
   oldalon (ingyenes tier elég).
2. **Adatbázis séma** — a migrációk a [`supabase/migrations/`](supabase/migrations)
   mappában vannak, és a Supabase CLI-vel tolhatod fel őket:
   ```bash
   npx supabase login                                  # egyszeri bejelentkezés
   npx supabase link --project-ref <PROJEKT-REF>       # a projekt URL-jéből: https://<PROJEKT-REF>.supabase.co
   npx supabase db push                                # migrációk alkalmazása
   ```
   A migrációk **idempotensek**: olyan adatbázisra is biztonságosan rátolhatók,
   amin a sémát korábban kézzel (SQL editorból) hoztad létre.
   *Alternatíva CLI nélkül:* másold be a migrációs fájl tartalmát az SQL Editorba
   és futtasd le.
3. **Környezeti változók**: másold a `.env.example` fájlt `.env` néven, és töltsd ki
   a *Settings → API* oldalról:
   ```
   VITE_SUPABASE_URL=https://<projekt>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon kulcs>
   ```
4. **Indítás**:
   ```bash
   npm install
   npm run dev
   ```
5. Regisztrálj egy fiókot, majd hozd létre az első céget — a *„Demó adatok
   betöltése"* opcióval mintaadatokat kapsz (területek, gépek, minta munkalap).

> Tipp: fejlesztéshez a Supabase *Authentication → Providers → Email* alatt
> kikapcsolhatod az email megerősítést, így azonnal be tudsz lépni regisztráció után.

## Architektúra

| Réteg | Technológia |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite |
| UI | Mantine v9 (egyedi zöld/arany témával), Tabler ikonok, Recharts |
| Térkép | Leaflet + OpenStreetMap (react-leaflet) |
| Backend | Supabase: Postgres + Auth + RLS |
| Jogosultság | Row Level Security — minden tábla cégtagsághoz kötött (`is_company_member`) |

### Adatmodell

`companies` ⇄ `company_members` (tagság, tulajdonos szerep) — minden törzsadat
(`fields`, `partners`, `asset_categories`, `assets`, `materials`, `work_types`)
és a `worksheets` cég-szintű. A munkalaphoz tartoznak: `mixtures` →
`mixture_items` (keverékek), `work_rows` (területenkénti munkasorok) →
`work_row_materials` (kijuttatott anyagok dózissal).

### Parancsok

```bash
npm run dev      # fejlesztői szerver (http://localhost:5173)
npm run build    # produkciós build (dist/)
npm run preview  # produkciós build helyi kiszolgálása
```
