const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', '..', 'database', 'chefops.db');
const SCHEMA = path.join(__dirname, '..', '..', 'database', 'schema.sql');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(fs.readFileSync(SCHEMA, 'utf8'));

module.exports = db;
