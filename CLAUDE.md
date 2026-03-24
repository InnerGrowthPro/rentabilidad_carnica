# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase + Recharts

## Commands

```bash
npm install             # Install dependencies
cp .env.example .env.local  # Then fill in Supabase credentials
npm run dev             # Start dev server at http://localhost:3000
npm run build           # Production build
npm run lint            # ESLint
```

## Architecture

### Data Flow

```
Supabase DB → app/lib/supabase.ts (queries) → Components / API Routes
                         ↓
              app/lib/calculos.ts (pure functions for profitability)
```

All Supabase access goes through `app/lib/supabase.ts`. Never call `supabase` directly from components except in edge cases—use the exported query functions.

### Navigation

The app is a **single-page SPA** using state (`useState<Vista>`) in `app/page.tsx`. There is no Next.js router navigation between views—each section is a component rendered conditionally. Every component receives `onBack: () => void` to return to home.

### Business Logic (`app/lib/calculos.ts`)

All profitability calculations are pure functions here. Key formula:

```
Utilidad Neta = Ingreso Bruto - Costo Compra - Mermas (valor) - Gastos PDV (16%) + Recuperaciones
Rentabilidad % = (Utilidad Neta / Ingreso Bruto) × 100
```

Mermas percentages are constants in `MERMAS` object. `FACTOR_GASTO_PDV = 0.16` is the PDV operational expense factor.

`calcularRentabilidad()` is the main entry point. `desposteToInput()` converts Supabase rows to the format it expects.

### API Routes

- `GET/POST /api/lotes` — list or create lotes
- `GET/POST /api/rentabilidad/[loteId]` — get or trigger profitability calculation
  - `POST` with a pre-calculated body (from frontend) saves directly
  - `POST` with empty body recalculates from DB
- `GET/POST /api/precios` — list cortes or update a price

### Database Schema

Core tables and their relationships:
- `lotes` → central entity (one purchase batch of cattle)
- `desposte` → `lote_id` + `corte_id` (many-to-many with weight and price per cut)
- `canales_res` → individual canal weights per lote (used for rendimiento %)
- `rentabilidad` → one-to-one with `lote`, stores final calculated result
- `cortes` → belongs to `categorias_corte` (Carnes Primera / Populares / Producción Ósea)

Run `supabase/schema.sql` in Supabase SQL editor to initialize the schema and seed data (25 cortes, 3 categories, 2 sample proveedores).

### Business Rules

- `HBC` (Hueso Blanco Canilla) always has price $0 and is excluded from income calculations
- Prices in desposte are per-lote (saved at time of desposte), not from the reference price
- Lote states: `activo` (desposte in progress) → `finalizado` (ready to calculate)
- Profitability calculation is triggered manually (button "Calcular" in Dashboard)
- Merma refrigeración = peso_caliente - peso_frio (stored in canales_res, input by user)

### Styling

Global CSS classes defined in `app/globals.css`: `.card`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.input`, `.label`, `.badge-*`. Use these instead of raw Tailwind for consistent UI.

Color palette: blue (#3b82f6) primary, green (#10b981) positive/success, red (#ef4444) alerts/negative.

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
```
