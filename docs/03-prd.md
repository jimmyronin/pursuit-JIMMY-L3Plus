# 03 — Product Requirements Document (PRD)

**Product:** ChefOps — Catering Command Center
**Status:** MVP in progress
**Owner:** Jimmy Ong

## 1. Overview
ChefOps automates weekly menu planning, recipe scaling, nutrition/allergen labelling, shopping-list aggregation and inventory deduction for a high-volume corporate catering kitchen serving 500+ employees.

## 2. Goals and non-goals
**Goals**
1. Cut weekly planning time from hours to about 30 minutes.
2. Produce a shopping list the chef trusts without re-adding numbers.
3. Make allergens and calories visible on every dish.
4. Be fast and readable in a busy kitchen, on tablet or phone.

**Non-goals (v1):** costing, accounts, supplier integration, certified nutrition labels.

## 3. Users and stories
| ID | As a… | I want… | So that… |
|---|---|---|---|
| US-1 | chef | to generate a week menu in one click | I do not start from a blank page |
| US-2 | chef | to edit or regenerate one dish | I keep control of the menu |
| US-3 | chef | a recipe scaled to 500 servings | cooks can follow it directly |
| US-4 | chef | calories and allergens per dish | employees can eat safely |
| US-5 | purchaser | one aggregated ingredient list | I can place one order |
| US-6 | chef | to enter current stock | we do not buy what we already have |
| US-7 | purchaser | to export the list as CSV | I can send it to suppliers |
| US-8 | chef | the app to remember my week | a refresh does not lose work |

## 4. Functional requirements
### FR-1 Menu generator
- Stations: Southeast Asian, Salad, Mexican, Italian, International, Sandwich.
- 5 weekdays × lunch and dinner. Station on/off toggles in Settings.
- Server-side LLM call; no same main protein on consecutive days per station; target vegetarian % configurable.
- Progress indicator while generating.

### FR-2 Recipe and nutrition
- Per dish: ingredients (name, quantity, unit, prep note), numbered steps, prep/cook time, plating notes, chef tip.
- Nutrition per serving: calories, protein, carbs, fat, fiber.
- Allergen badges from: gluten, dairy, eggs, nuts, peanuts, soy, shellfish, fish, sesame.
- Quantities scaled to the configured serving count (default 500).

### FR-3 Shopping list
- Sum ingredients across all loaded recipes, case-insensitive by name.
- Group by category (Proteins, Produce, Dairy & Eggs, Grains & Bread, Pantry & Sauces, Other).
- Check-off items; export CSV; print view.

### FR-4 Inventory mode
- Enter stock per ingredient. `to_buy = max(needed − stock, 0)`.
- Shopping list and counters update immediately after saving.

### FR-5 Manual editing
- Edit dish name and chef notes; regenerate a single dish with AI.
- Editing a dish clears its cached recipe so it is regenerated with correct data.

### FR-6 Persistence
- All state stored in SQLite via the backend; browser storage used as fallback if the backend is offline.

### FR-7 Settings
- Servings, vegetarian %, active stations, dietary flags, service times.

## 5. Non-functional requirements
| Area | Requirement |
|---|---|
| Security | Anthropic key only in `backend/.env`; never in frontend or git |
| Performance | UI interactions under 100 ms; a menu generation under 2 minutes |
| Responsive | Usable at 768 px and 375 px widths |
| Reliability | Backend errors surface as readable toasts, never silent failures |
| Accessibility | Sufficient contrast, keyboard-closable modals (Esc) |

## 6. Data model
See `database/schema.sql`: `menu_items`, `recipes`, `recipe_ingredients`, `inventory`, `settings`, and the `shopping_list` view.

## 7. API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Server up? AI key configured? |
| POST | `/api/ai` | `{prompt, system?}` → `{text}` (Claude proxy) |
| GET | `/api/state` | Load full app state |
| PUT | `/api/state` | Save full app state |
| GET | `/api/state/shopping-list` | Aggregated list from SQL view |

## 8. Metrics
- Time from open → exported shopping list.
- Number of manual edits per generated week (lower means better first drafts).
- Recipes loaded per week; failed AI calls per week.

## 9. Risks and open questions
- LLM nutrition accuracy: add a USDA lookup in a later version?
- Should units be normalized automatically, or entered in a fixed unit per ingredient?
- Who verifies allergens before service, and where is sign-off recorded?
- Add sign-in before more than one chef uses it.

## 10. Milestones
| Milestone | Scope |
|---|---|
| M1 | Frontend dashboard, menu + recipes (done) |
| M2 | Backend proxy + SQLite persistence (done) |
| M3 | Unit normalization, dietary filters |
| M4 | Costing, history, sign-in |
