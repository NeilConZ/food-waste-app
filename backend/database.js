import { DatabaseSync } from 'node:sqlite';

const dataBase = new DatabaseSync('CashCrumb.db');

// business data
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS wasteRecords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL,
        foodQuantity REAL NOT NULL,
        foodUnit TEXT NOT NULL,
        wasteReason TEXT NOT NULL,
        wasteDate TEXT NOT NULL,
        unitPrice REAL NOT NULL,
        restaurantId INTEGER NOT NULL
    )
`);

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS foodItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL COLLATE NOCASE,
        foodUnit TEXT NOT NULL,
        unitPrice REAL NOT NULL,
        restaurantId INTEGER NOT NULL,
        UNIQUE (foodItem, restaurantId)
    )
`);

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS foodPurchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    foodItem  TEXT NOT NULL,
    foodQuantity REAL NOT NULL,
    foodUnit TEXT NOT NULL,
    totalPrice REAL NOT NULL,
    purchaseDate TEXT NOT NULL,
    restaurantId INTEGER NOT NULL
    )
`);

//home data
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseWasteRecords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL,
        foodQuantity REAL NOT NULL,
        foodUnit TEXT NOT NULL,
        wasteReason TEXT NOT NULL,
        wasteDate TEXT NOT NULL,
        unitPrice REAL NOT NULL,
        userId INTEGER NOT NULL
    )
`);


dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseFoodItems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL COLLATE NOCASE,
        foodUnit TEXT NOT NULL,
        unitPrice REAL NOT NULL,
        userId INTEGER NOT NULL,
        UNIQUE (foodItem, userId)
    )
`);

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseFoodPurchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    foodItem  TEXT NOT NULL,
    foodQuantity REAL NOT NULL,
    foodUnit TEXT NOT NULL,
    totalPrice REAL NOT NULL,
    purchaseDate TEXT NOT NULL,
    userId INTEGER NOT NULL
    )
`);

//users
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userName TEXT NOT NULL,
        userEmail TEXT NOT NULL UNIQUE COLLATE NOCASE,
        hashPassword TEXT NOT NULL,
        userRole TEXT NOT NULL CHECK (userRole IN ('household', 'manager', 'staff')),
        restaurantId INTEGER,
        workArea TEXT, 
        FOREIGN KEY (restaurantId) REFERENCES restaurants(id)
        )
`);

dataBase.exec(`
    CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurantName TEXT NOT NULL,
    restaurantType TEXT NOT NULL,
    currency TEXT NOT NULL,
    inviteCode TEXT NOT NULL UNIQUE
    )
`);

export default dataBase;