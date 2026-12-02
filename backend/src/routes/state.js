const express = require('express');
const db = require('../db');
const router = express.Router();

// The frontend keeps one state object { menu, recipes, inventory, notes, settings }.
// These routes map it to/from the normalized tables in database/schema.sql.

router.get('/', (_req, res) => {
  const menu = {}, recipes = {}, inventory = {}, notes = {}, settings = {};

  for (const r of db.prepare('SELECT * FROM menu_items').all()) {
    ((menu[r.day] ??= {})[r.meal] ??= {})[r.station] = r.dish_name;
    if (r.chef_notes) notes[`${r.day}_${r.meal}_${r.station}`] = r.chef_notes;
  }

  const ingStmt = db.prepare('SELECT name, quantity, unit, notes FROM recipe_ingredients WHERE day=? AND meal=? AND station=? ORDER BY id');
  for (const r of db.prepare('SELECT * FROM recipes').all()) {
    recipes[`${r.day}_${r.meal}_${r.station}`] = {
      name: r.name, servings: r.servings, prep_time: r.prep_time, cook_time: r.cook_time,
      nutrition: { calories: r.calories, protein_g: r.protein_g, carbs_g: r.carbs_g, fat_g: r.fat_g, fiber_g: r.fiber_g },
      allergens: JSON.parse(r.allergens), steps: JSON.parse(r.steps),
      plating_notes: r.plating_notes, chef_tip: r.chef_tip,
      ingredients: ingStmt.all(r.day, r.meal, r.station).map(i => ({ ...i, quantity: String(i.quantity ?? '') })),
    };
  }

  for (const r of db.prepare('SELECT * FROM inventory').all()) inventory[r.ingredient] = { qty: r.quantity, unit: r.unit };
  for (const r of db.prepare('SELECT * FROM settings').all()) settings[r.key] = JSON.parse(r.value);

  res.json({ menu, recipes, inventory, notes, settings });
});

const save = db.transaction((s) => {
  db.exec('DELETE FROM recipe_ingredients; DELETE FROM recipes; DELETE FROM menu_items; DELETE FROM inventory; DELETE FROM settings;');

  const insItem = db.prepare('INSERT INTO menu_items (day, meal, station, dish_name, chef_notes) VALUES (?,?,?,?,?)');
  for (const [day, meals] of Object.entries(s.menu || {}))
    for (const [meal, stations] of Object.entries(meals || {}))
      for (const [station, dish] of Object.entries(stations || {}))
        if (dish) insItem.run(day, meal, station, String(dish), (s.notes || {})[`${day}_${meal}_${station}`] || null);

  const insRec = db.prepare(`INSERT INTO recipes (day, meal, station, name, servings, prep_time, cook_time, calories, protein_g, carbs_g, fat_g, fiber_g, allergens, steps, plating_notes, chef_tip)
                             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insIng = db.prepare('INSERT INTO recipe_ingredients (day, meal, station, name, quantity, unit, notes) VALUES (?,?,?,?,?,?,?)');
  for (const [key, r] of Object.entries(s.recipes || {})) {
    if (!r || r === 'loading' || typeof r !== 'object') continue;
    const [day, meal, ...rest] = key.split('_');
    const station = rest.join('_');
    const exists = db.prepare('SELECT 1 FROM menu_items WHERE day=? AND meal=? AND station=?').get(day, meal, station);
    if (!exists) continue;
    const n = r.nutrition || {};
    insRec.run(day, meal, station, r.name || '', r.servings || 500, r.prep_time || null, r.cook_time || null,
      n.calories ?? null, n.protein_g ?? null, n.carbs_g ?? null, n.fat_g ?? null, n.fiber_g ?? null,
      JSON.stringify(r.allergens || []), JSON.stringify(r.steps || []), r.plating_notes || null, r.chef_tip || null);
    for (const i of r.ingredients || [])
      insIng.run(day, meal, station, String(i.name || ''), parseFloat(i.quantity) || 0, i.unit || null, i.notes || null);
  }

  const insInv = db.prepare('INSERT INTO inventory (ingredient, quantity, unit) VALUES (?,?,?)');
  for (const [name, v] of Object.entries(s.inventory || {})) insInv.run(name, Number(v.qty) || 0, v.unit || null);

  const insSet = db.prepare('INSERT INTO settings (key, value) VALUES (?,?)');
  for (const [k, v] of Object.entries(s.settings || {})) insSet.run(k, JSON.stringify(v));
});

router.put('/', (req, res) => {
  try { save(req.body || {}); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});

// Aggregated shopping list straight from the SQL view
router.get('/shopping-list', (_req, res) => {
  res.json(db.prepare('SELECT * FROM shopping_list ORDER BY ingredient').all());
});

module.exports = router;
