# RePlate — Surplus Food Marketplace

> Good food should be eaten, not wasted.

RePlate is a location-aware **reserve-and-collect** surplus food marketplace connecting restaurants, cafés, bakeries, and university/hostel messes with nearby customers in Pakistan (PKR, English + RTL Urdu).

## Architecture & Stack Baseline

- **Architecture:** Modular monolith (`frontend/` + `backend/`)
- **Frontend:** HTML5, CSS3, Bootstrap 5.3, Vanilla JavaScript (ES modules)
- **Backend:** Python, FastAPI, SQLAlchemy 2.x, Alembic
- **Database:** SQLite (local development) / PostgreSQL (production)
- **Maps:** Google Maps Platform (**mobile-only** map/list toggle; desktop uses location-aware list/grid)

## Repository Structure

```text
replate/
  docs/                 # Product & technical specifications
  frontend/
    pages/              # HTML5 screens (created per phase)
    assets/
      images/
      icons/
    css/                # Design tokens, Bootstrap overrides, layout & responsive styles
    js/                 # Modular ES JavaScript (no monolithic script.js)
  backend/
    app/
      core/             # Config, security, database setup
      models/           # SQLAlchemy 2.x relational models
      schemas/          # Pydantic request/response schemas
      routers/          # Versioned /api/v1 route handlers (kept thin)
      services/         # Business rules & transactional reservation logic
      dependencies/     # Authentication & server-side role/ownership checks
    migrations/         # Alembic schema migrations
    tests/              # Pytest suite
  .env.example          # Environment variable template (never commit .env)
  .gitignore
```

## Naming & Code Conventions

- **HTML pages & CSS files:** `kebab-case` (e.g., `food-details.html`, `tokens.css`)
- **Frontend JS modules:** `kebab-case` files exporting `camelCase` functions (`api.js`, `food-details.js`)
- **Backend Python modules:** `snake_case` files and functions, `PascalCase` SQLAlchemy models & Pydantic schemas
- **API routes:** Versioned under `/api/v1/...`
- **Money values:** Stored as integer minor units (`*_minor`, e.g., paisa) + explicit ISO `currency_code` (`PKR`)
- **Timestamps:** Stored in UTC (`*_at`)

## Local Preview (Frontend Static Server)

From the project root:

```bash
python3 -m http.server 3000 --directory frontend
```
