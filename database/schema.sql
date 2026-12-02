-- ChefOps database schema (SQLite)
PRAGMA foreign_keys = ON;

-- One row per planned dish: (day, meal, station) is unique
CREATE TABLE IF NOT EXISTS menu_items (
  day        TEXT NOT NULL CHECK (day  IN ('monday','tuesday','wednesday','thursday','friday')),
  meal       TEXT NOT NULL CHECK (meal IN ('lunch','dinner')),
  station    TEXT NOT NULL CHECK (station IN ('southeast_asian','salad','mexican','italian','international','sandwich')),
  dish_name  TEXT NOT NULL,
  chef_notes TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (day, meal, station)
);

-- Full recipe for a menu item, scaled for `servings`
CREATE TABLE IF NOT EXISTS recipes (
  day        TEXT NOT NULL,
  meal       TEXT NOT NULL,
  station    TEXT NOT NULL,
  name       TEXT NOT NULL,
  servings   INTEGER NOT NULL DEFAULT 500,
  prep_time  TEXT,
  cook_time  TEXT,
  calories   INTEGER,
  protein_g  REAL,
  carbs_g    REAL,
  fat_g      REAL,
  fiber_g    REAL,
  allergens  TEXT NOT NULL DEFAULT '[]',   -- JSON array, e.g. ["gluten","dairy"]
  steps      TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  plating_notes TEXT,
  chef_tip   TEXT,
  PRIMARY KEY (day, meal, station),
  FOREIGN KEY (day, meal, station) REFERENCES menu_items(day, meal, station) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  day       TEXT NOT NULL,
  meal      TEXT NOT NULL,
  station   TEXT NOT NULL,
  name      TEXT NOT NULL,
  quantity  REAL,
  unit      TEXT,
  notes     TEXT,
  FOREIGN KEY (day, meal, station) REFERENCES recipes(day, meal, station) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ing_name ON recipe_ingredients(name COLLATE NOCASE);

-- Current stock, keyed by lower-case ingredient name
CREATE TABLE IF NOT EXISTS inventory (
  ingredient TEXT PRIMARY KEY,
  quantity   REAL NOT NULL DEFAULT 0,
  unit       TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Key/value app settings (servings, vegetarian %, active stations...)
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL            -- JSON
);

-- Aggregated shopping list = total needed minus stock
CREATE VIEW IF NOT EXISTS shopping_list AS
SELECT  LOWER(ri.name)                         AS ingredient,
        MIN(ri.unit)                           AS unit,
        ROUND(SUM(ri.quantity), 1)             AS total_needed,
        COALESCE(inv.quantity, 0)              AS in_stock,
        ROUND(MAX(SUM(ri.quantity) - COALESCE(inv.quantity, 0), 0), 1) AS to_buy
FROM recipe_ingredients ri
LEFT JOIN inventory inv ON inv.ingredient = LOWER(ri.name)
GROUP BY LOWER(ri.name);
