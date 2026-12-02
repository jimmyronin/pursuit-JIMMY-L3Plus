# ChefOps — Catering Command Center

Automation web app for chefs in a high-volume catering kitchen (500+ employees). Generate a weekly menu with AI, review and edit it, get scaled recipes with calories and allergens, track inventory, and export one aggregated shopping list.

```
Generate menu → Review/edit → View recipes → Check inventory → Export shopping list
```

## Project structure
```
pursuit-JIMMY-L3Plus/
├── README.md
├── docs/                 Planning documents
│   ├── 01-ideation.md
│   ├── 02-mvp.md
│   ├── 03-prd.md
│   └── 04-wireframe.md
├── frontend/             HTML + CSS + vanilla JS (bento dashboard)
│   ├── index.html
│   ├── css/styles.css
│   └── js/ api.js (talks to backend) · app.js (UI + logic)
├── backend/              Node + Express API
│   ├── package.json
│   ├── .env.example
│   └── src/ server.js · db.js · seed.js · routes/ (ai.js, state.js)
├── database/             SQLite
│   ├── schema.sql
│   └── seed.sql
└── .vscode/              Editor settings, recommended extensions, debug config
```

## Run it
Requires Node 18+.

```bash
cd backend
npm install
cp .env.example .env      # then put your ANTHROPIC_API_KEY in .env
npm start
```
Open **http://localhost:3001**. The backend serves the frontend, so this is the whole app.

The sidebar shows **● AI online** when the key is configured. Without a key the app still opens; AI buttons explain what is missing.

Optional demo data: `npm run seed`.

## How the pieces connect
- **Frontend** never sees the Anthropic key. It calls `POST /api/ai`.
- **Backend** forwards the prompt to Anthropic and saves/loads app state.
- **Database** (`database/chefops.db`, created on first run from `schema.sql`) stores menu items, recipes, ingredients, inventory and settings. The `shopping_list` view does the aggregation in SQL.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server status and whether the AI key is set |
| POST | `/api/ai` | Claude proxy |
| GET / PUT | `/api/state` | Load / save everything |
| GET | `/api/state/shopping-list` | Aggregated list from the SQL view |

## Security
- `.env` and the `.db` file are git-ignored. Never commit a real key.
- If a key was ever pasted into a browser or committed, revoke it in the Anthropic console and make a new one.

## Known limitations
- Nutrition and allergens are AI estimates; a chef must verify them before service.
- Units are not converted; the same ingredient in lb and kg will not combine.
- No user accounts yet.

## Docs
Start with [`docs/01-ideation.md`](docs/01-ideation.md), then MVP, PRD and wireframes.
