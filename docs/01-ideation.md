# 01 — Ideation

## The problem
Chefs running a high-volume catering kitchen (500+ employees, lunch and dinner, 5 days a week) spend hours every week on work that is repetitive and error-prone:

- Inventing a fresh, varied menu across six stations without repeating proteins or cuisines.
- Writing recipes and scaling every ingredient to 500+ servings by hand.
- Tracking calories and allergens so employees with restrictions can eat safely.
- Totalling ingredients across 60 dishes into one purchase order, then subtracting what is already in the walk-in.

Mistakes cost money (over-ordering, waste) and can hurt people (missed allergen labels).

## Who it is for
| User | Need |
|---|---|
| Executive chef / sous chef | Plan the week fast, swap dishes, trust the numbers |
| Purchasing / receiving | One accurate shopping list, already net of inventory |
| Station cooks | Clear recipe at the right quantity for their station |
| Employees (indirect) | Accurate calorie and allergen info |

## The idea
**ChefOps**: a dashboard where a chef clicks *Generate*, gets a full week menu from an LLM, edits any dish, and every recipe, nutrition label and shopping line updates automatically. An *Inventory Mode* subtracts what is on hand so the final list is only what must be bought.

## Brainstorm — what could it do
Core (in the MVP):
- AI weekly menu by station (SE Asian, Salad, Mexican, Italian, International, Sandwich)
- AI recipe per dish scaled to N servings, with calories and allergens
- Aggregated shopping list, inventory deduction, CSV export
- Manual edit / swap / regenerate per dish

Later:
- Cost per dish and weekly budget using supplier prices
- Waste and leftover tracking to feed the next week's quantities
- Dietary filters (vegan, halal, gluten-free) applied at generation time
- Multi-user roles and sign-in
- Prep schedule and station task sheets
- Supplier ordering integration
- Employee-facing menu display with allergen icons

## Why an LLM
Menu ideation and recipe drafting are generative and benefit from variety. The LLM drafts; the chef reviews and edits. Nutrition and allergen output are **estimates the chef must verify**. The product treats them as drafts, not certified labels.

## Key risks and answers
| Risk | Answer |
|---|---|
| LLM nutrition/allergen errors | Label as estimates; chef review step before service; allergen list shown prominently |
| Unit mismatches break the shopping total (lb vs kg) | Normalize units before summing (planned for v1.1) |
| API key leaked from the browser | Key lives only in the backend `.env`; browser calls `/api/ai` |
| Lost work on refresh | State saved to SQLite via the backend, with browser storage as a fallback |

## Success looks like
- A full week menu generated in under 2 minutes
- Planning time per week drops from hours to ~30 minutes
- Shopping list matches what a chef would build by hand, minus the arithmetic
- Zero allergen surprises because every dish is reviewed
