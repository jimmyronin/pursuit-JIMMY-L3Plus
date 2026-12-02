# 02 — MVP

The smallest version that proves the idea: **a chef can go from nothing to an exportable shopping list in one sitting.**

## The one flow
```
Generate menu → Review/edit → View recipes → Check inventory → Export shopping list
```

## In scope (MVP)
| # | Feature | Done when |
|---|---|---|
| 1 | Weekly menu generator | Click *Generate Week* → 5 days × lunch/dinner × 6 stations filled |
| 2 | Recipe + nutrition | Each dish opens a recipe: ingredients scaled to 500, steps, calories/serving, allergen badges |
| 3 | Shopping list | One aggregated list grouped by category with total quantities |
| 4 | Inventory mode | Enter stock → "to buy" = needed − stock; covered items marked |
| 5 | Manual editing | Edit name, regenerate a single dish; recipe and list refresh |
| 6 | Export | Shopping list downloads as CSV; menu prints cleanly |
| 7 | Persistence | Data survives refresh (SQLite via backend) |
| 8 | UI | Bento dashboard, warm earth tones, works on tablet/phone |

## Out of scope (not in MVP)
- User accounts and roles
- Supplier prices and costing
- Unit conversion (lb ↔ kg ↔ gal)
- Multi-week history and templates
- Prep schedules
- Certified nutrition data (USDA lookups)

## Tech for the MVP
| Layer | Choice | Why |
|---|---|---|
| Frontend | Plain HTML, CSS, JavaScript | No build step, easy to learn and deploy |
| Backend | Node.js + Express | Hides the API key, serves the frontend |
| Database | SQLite (better-sqlite3) | Zero setup, one file, real SQL |
| AI | Anthropic Messages API | Menu and recipe generation |

## MVP acceptance checklist
- [ ] Generate a full week without errors
- [ ] Edit a dish, reload the page, edit is still there
- [ ] Open 3 recipes; each shows 500-serving quantities, calories, allergens
- [ ] Shopping list totals match the sum of recipe ingredients
- [ ] Setting stock for an item reduces its "to buy" amount
- [ ] CSV opens in Excel/Sheets with correct columns
- [ ] Layout usable on a tablet-width screen
- [ ] No API key present in any frontend file or browser storage

## Known MVP limitations (be honest in the demo)
- Quantities of the same ingredient in different units are not combined correctly.
- Nutrition and allergens are AI estimates and need chef verification.
- Recipes load one call per dish; *Load All Recipes* for a whole week takes a few minutes.
