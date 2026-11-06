import { DatabaseSync } from 'node:sqlite';

const dataBase = new DatabaseSync('CashCrumb.db');

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS wasteRecords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL,
        foodQuantity REAL NOT NULL,
        foodUnit TEXT NOT NULL,
        wasteReason TEXT NOT NULL,
        wasteDate TEXT NOT NULL,
        unitPrice REAL NOT NULL
    )
`);


dataBase.exec(`
    CREATE TABLE IF NOT EXISTS foodItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL UNIQUE COLLATE NOCASE,
        foodUnit TEXT NOT NULL,
        unitPrice REAL NOT NULL
    )
`);

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS foodPurchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    foodItem  TEXT NOT NULL,
    foodQuantity REAL NOT NULL,
    foodUnit TEXT NOT NULL,
    totalPrice REAL NOT NULL,
    purchaseDate TEXT NOT NULL
    )
`);

export default dataBase;