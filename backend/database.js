import { DatabaseSync } from 'node:sqlite';

const dataBase = new DatabaseSync('CashCrumb.db');

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS waste_record (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        food_item TEXT NOT NULL,
        quantity TEXT NOT NULL,
        unit TEXT NOT NULL,
        reason TEXT NOT NULL,
        waste_date TEXT NOT NULL
    )
`);

export default dataBase;