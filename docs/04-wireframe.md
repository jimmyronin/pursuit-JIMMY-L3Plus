# 04 — Wireframes

Low-fidelity layouts for each screen. The built UI follows these: a left sidebar, a bento-style grid of cards, warm earth-tone palette (dark wood `#12100B`, amber `#D4883A`, herb green `#7DAB5E`).

## Navigation flow
```
Dashboard ──► Menu Planner ──► Recipes ──► Inventory ──► Shopping List
                  │                │
                  └─ Edit modal    └─ Recipe modal        Nutrition · Settings (side screens)
```

## Global layout (desktop)
```
┌──────────┬──────────────────────────────────────────────────┐
│ ChefOps  │  Page title                    [action] [action] │
│ Week pill│──────────────────────────────────────────────────│
│          │                                                  │
│ Dashboard│              screen content (bento grid)         │
│ Menu     │                                                  │
│ Recipes  │                                                  │
│ Nutrition│                                                  │
│ Inventory│                                                  │
│ Shopping │                                                  │
│ Settings │                                                  │
│ ─────    │                                                  │
│ 500+ ppl │                                                  │
│ ● AI on  │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```
On phones the sidebar collapses to an icon rail (56 px).

## 1. Dashboard
```
┌─ Good morning, Chef ───────────────[Shopping List][Plan Week]┐
│ ┌ banner: "Backend not ready" / "Ready to generate" ───────┐ │
│ └──────────────────────────────────────────────────────────┘ │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                  │
│ │ Dishes │ │ Served │ │Recipes │ │ Avg cal│   ← stat cards   │
│ │   60   │ │  500+  │ │  42    │ │  540   │                  │
│ └────────┘ └────────┘ └────────┘ └────────┘                  │
│ ┌─ This week's lunch ────────┐ ┌─ Station coverage ────────┐ │
│ │ Mon  Tue  Wed  Thu  Fri    │ │ 🌏 ████████ 100%          │ │
│ │ 🌏…  🌏…  🌏…  🌏…  🌏…    │ │ 🥗 ████████ 100%          │ │
│ │ 🥗…  🥗…  …                │ ├─ Allergen snapshot ───────┤ │
│ └────────────────────────────┘ │ ⚠ gluten 24  ⚠ dairy 18   │ │
│                                └───────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

## 2. Menu Planner
```
┌ Menu Planner ─ [Print][Load All Recipes][☀Lunch|🌙Dinner][✨ Generate Week] ┐
│ ┌ progress (while generating) ─────────────────────── 40% ┐                │
│ │ ▮▮▮▯▯   → Crafting dinner menu…                         │                │
│ └─────────────────────────────────────────────────────────┘                │
│ ┌ Mon ──────┐ ┌ Tue ──────┐ ┌ Wed ──────┐ ┌ Thu ──────┐ ┌ Fri ──────┐      │
│ │ Complete  │ │           │ │           │ │           │ │           │      │
│ │ ●🌏 dish ✏↺👁 │ …                                                         │
│ │ ●🥗 dish  │ │           │ station rows: dot · label · dish name           │
│ │ ●🌮 dish  │ │ hover → [👁 recipe][✏ edit][↺ regenerate]                   │
│ │ ●🍝 dish  │ │           │                                                 │
│ │ ●🌍 dish  │ │           │                                                 │
│ │ ●🥪 dish  │ │           │                                                 │
│ └───────────┘ └───────────┘ └───────────┘ └───────────┘ └───────────┘      │
└────────────────────────────────────────────────────────────────────────────┘
```
Tablet: 3 columns. Phone: 2 columns.

## 3. Recipe modal
```
┌ Pad Thai with Tamarind & Crispy Tofu ─────────[Print][✕]┐
│ 🌏 SE Asian · lunch · Monday · 👥 500 servings           │
│ ── Nutrition per serving ─────────────────────────────── │
│ [ 520 cal ] [ 24g protein ] [ 68g carbs ] [ 16g fat ]    │
│ ⚠ peanuts  ⚠ soy  ⚠ eggs                                 │
│ ⏱ Prep 45 min   🔥 Cook 60 min                           │
│ 💡 Chef's tip …                                          │
│ ── Ingredients (500 servings) ────────────────────────── │
│ Ingredient        Quantity      Notes                    │
│ Rice noodles      60 lb         soak 30 min              │
│ …                                                        │
│ ── Preparation steps ─────────────────────────────────── │
│ ① …  ② …  ③ …                                            │
│ ── Plating & service ─────────────────────────────────── │
└──────────────────────────────────────────────────────────┘
```

## 4. Edit dish modal
```
┌ Edit Dish ───────────────────────[✕]┐
│ 🌮 Mexican · Monday · lunch         │
│ Dish name   [__________________]   │
│ Chef notes  [__________________]   │
│             [__________________]   │
│        [Cancel]  [✓ Save changes]   │
└─────────────────────────────────────┘
```
Saving clears the cached recipe; the next view regenerates it and the shopping list follows.

## 5. Recipes library
```
┌ Recipe Library ─ [All|🌏|🥗|🌮|🍝|🌍|🥪]  [🔍 search] ┐
│ 🌏 SE Asian                      5/10 loaded         │
│ ┌──────────────────────────────────────────────────┐ │
│ │ Pad Thai …   lunch Mon ✓Loaded · 520 cal ⚠soy  ›│ │
│ │  (expanded) nutrition tiles · ingredient chips   │ │
│ │  [📖 Full recipe] [✏ Edit]                        │ │
│ └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

## 6. Nutrition analytics
```
┌ [☀ Lunch | 🌙 Dinner | All] ───────────────────────────┐
│ [Avg cal] [Avg protein] [Vegetarian %] [Dishes analysed] │
│ ┌ Calories by dish ─────────┐ ┌ Average macros ───────┐ │
│ │ Dish A ████████ 720       │ │ Protein ███░░ 24g     │ │
│ │ Dish B ██████░░ 540       │ │ Carbs   ████░ 68g     │ │
│ └───────────────────────────┘ ├ Avg cal by station ───┤ │
│ ┌ Allergen matrix ──────────────────────────────────┐   │
│ │ Day/meal   gluten dairy eggs nuts … │ ■ = present │   │
│ └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

## 7. Inventory mode
```
┌ Inventory ─────────[Demo fill][Clear][💾 Save inventory]┐
│ 📦 Enter stock — shopping list updates     12/48 covered │
│ PROTEINS                                                 │
│ ┌ Chicken thigh ┐ ┌ Shrimp ──────┐ ┌ Tofu ────────┐     │
│ │ [ 40 ] lb     │ │ [  0 ] lb    │ │ [ 10 ] lb    │     │
│ │ ▮▮▮▯▯ need 80 │ │ ▯▯▯▯▯ need 30│ │ ▮▮▮▮▯ need 12│     │
│ └───────────────┘ └──────────────┘ └──────────────┘     │
│ PRODUCE …                                                │
└──────────────────────────────────────────────────────────┘
```
Progress bar: red under 50%, amber 50–99%, green when covered.

## 8. Shopping list
```
┌ Shopping List ───────────[Uncheck all][CSV][Print]┐
│ [Total 48] [To purchase 36] [In stock 12]         │
│ ┌ PROTEINS ────────────┐ ┌ PRODUCE ─────────────┐ │
│ │ ☐ Chicken thigh 40 lb│ │ ☐ Yellow onion 25 lb │ │
│ │ ☑ Shrimp   ✓Covered  │ │ ☐ Cilantro  6 bunch  │ │
│ └──────────────────────┘ └──────────────────────┘ │
│ DAIRY & EGGS · GRAINS & BREAD · PANTRY …          │
└───────────────────────────────────────────────────┘
```

## 9. Settings
```
┌ Settings ─────────────────────────[💾 Save]┐
│ 🔌 Backend & AI   API ● Online  AI ● Ready │
│ 👥 Servings  ──●────  500                  │
│    Vegetarian %  ─●──  30%                 │
│ 🏪 Stations  [on] SE Asian [on] Salad …    │
│ 🥗 Dietary   [ ] Gluten-free [ ] Nut-free  │
│ 🗄 Data      [Clear menu] [Clear inventory]│
└────────────────────────────────────────────┘
```

## Interaction rules
- Hover actions on dishes appear on desktop; on touch they are always visible.
- Destructive actions (clear data) ask for confirmation.
- Toasts report success and errors; nothing fails silently.
- Esc closes any modal.
