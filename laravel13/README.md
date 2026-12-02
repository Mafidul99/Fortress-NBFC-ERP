# Fortress NBFC ERP — Laravel 13 Backend Package

This directory contains the complete **Laravel 13 (PHP 8.3+)** backend architecture, migrations, seeders, service classes, CORS setup, and REST API routes connected 1-to-1 with every page in the React/Vite NBFC ERP frontend (`src/lib/api.ts` & `src/types/erp.ts`).

> **Environment Note:** This container runs Node.js (`v22+`) without PHP or Composer, so the live preview server runs on **Express (`server.ts`) + React/Vite (`src/`)** on port 3000. On any PHP 8.3+ host, deploy `/laravel13` and point `VITE_API_BASE_URL` to your Laravel 13 server (or copy `dist/` into Laravel's `public/` directory).

## Included Files

- `composer.json` — Targets `php: ^8.3` and `laravel/framework: ^13.0`
- `bootstrap/app.php` — Laravel 13 routing (`routes/api.php` under `/api` + `routes/web.php` SPA fallback)
- `config/cors.php` — CORS policy for decoupled React/Vite + Laravel 13 development
- `routes/api.php` — Complete REST endpoints for all **46 ERP collections**, Dashboard KPIs & charts, Company Profile, CIBIL, Member Ledgers, CD Interest/Withdrawal, Loans, Deposits (`FD`, `RD`, `DRD`, `MIS`), Maturity, Savings & A/C Transfers, Vouchers & Double-Entry Ledgers, Mobile App Approvals, and Share Allotments
- `routes/web.php` — Serves `public/index.html` for all non-`/api` SPA routes
- `database/migrations/2026_01_01_000001_create_nbfc_erp_tables.php` — Normalized SQL tables for core entities + `erp_collection_records` & `erp_meta`
- `database/seeders/DatabaseSeeder.php` & `app/Services/ErpSeedData.php` — Full demo dataset across all 46 collections
- `app/Services/DepositCalculator.php` — Compounding & payout calculator for FD, RD (Weekly/Monthly), DRD (Daily/Weekly/Monthly), and MIS
- `app/Http/Controllers/NbfcErpController.php` — Complete transactional API controller with exact camelCase DTO parity and double-entry ledger balance updates

## Quick Setup (PHP 8.3+ Host)

### Option A — Serve React SPA directly from Laravel 13
```bash
# 1. Build the frontend in project root
npm run build

# 2. Initialize Laravel 13 project and copy /laravel13 files
laravel new fortress-nbfc-erp
# Copy bootstrap/app.php, config/cors.php, routes/*, database/*, app/* from /laravel13
# Copy dist/* from project root into public/

php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

### Option B — Decoupled Vite Dev / Separate Backend
```bash
# Start Laravel 13 API on port 8000
php artisan migrate --seed
php artisan serve --port=8000

# In project root .env, set:
VITE_API_BASE_URL=http://127.0.0.1:8000
npm run dev
```
