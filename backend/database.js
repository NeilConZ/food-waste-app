import { DatabaseSync } from 'node:sqlite';

// opens the database file, or makes it if it is not there yet
// CREATE TABLE IF NOT EXISTS will not change a table that is already there
// so if you change a table below you need to delete CashCrumb.db and restart
const dataBase = new DatabaseSync('CashCrumb.db');

// business data
// every bit of food a restaurant throws away
// the price is copied from the purchase so the cost does not change later
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS wasteRecords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        foodItem TEXT NOT NULL,
        foodQuantity REAL NOT NULL,
        foodUnit TEXT NOT NULL,
        wasteReason TEXT NOT NULL,
        wasteDate TEXT NOT NULL,
        unitPrice REAL NOT NULL,
        restaurantId INTEGER NOT NULL,
        userId INTEGER NOT NULL
    )
`);

// one row for each item a restaurant has bought, with its unit and newest price
// two restaurants can both have the same item, but one restaurant can only have it once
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

// every purchase a restaurant makes, used for the history and for working out stock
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
// the same three tables again but for households, linked by user id instead of restaurant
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
    useByDate TEXT,
    dateType TEXT,
    category TEXT,
    quantityLeft REAL NOT NULL,
    userId INTEGER NOT NULL
    )
`);

//users
// everyone who signs up, passwords are only ever saved scrambled
// restaurantId is only filled in for managers and staff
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

// each restaurant a manager makes, staff type the invite code to join
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurantName TEXT NOT NULL,
    restaurantType TEXT NOT NULL,
    currency TEXT NOT NULL,
    inviteCode TEXT NOT NULL UNIQUE
    )
`);

// extra details from the household sign up step, one row for each household
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS households (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    householdName TEXT NOT NULL,
    householdPeople INTEGER NOT NULL,
    useByReminder INTEGER NOT NULL,
    userId INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// the waste less goal a household picks, like 25% less than a usual week
// its own table so old databases get it without being deleted
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseGoals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goalPercent INTEGER NOT NULL,
    userId INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (userId) REFERENCES users(id)
    )
`);


// the restaurant waste less goal, the same idea as houseGoals but for the whole team
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS teamGoals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goalPercent INTEGER NOT NULL,
    restaurantId INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (restaurantId) REFERENCES restaurants(id)
    )
`);

// what a restaurant serves, like "Burgers, fries and milkshakes", typed in Settings
// the recipe assistant uses it so its ideas fit the menu
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS restaurantMenus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    menu TEXT NOT NULL,
    restaurantId INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (restaurantId) REFERENCES restaurants(id)
    )
`);

// how many days before a use-by date a household wants reminding, 1, 2 or 3
// its own table so old databases get it, households without a row use 2 days
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS reminderSettings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    daysBefore INTEGER NOT NULL,
    userId INTEGER NOT NULL UNIQUE,
    FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// forgot password links, we only keep a hash of the link code
// each one works once and runs out after 30 minutes
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS passwordResets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tokenHash TEXT NOT NULL UNIQUE,
    expiresAt INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    userId INTEGER NOT NULL,
    FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// the getting started checklist and tips each person has closed, so they only show once
// kept here and not in the browser because signing out clears the browser storage
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS seenTips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tip TEXT NOT NULL,
    userId INTEGER NOT NULL,
    UNIQUE (tip, userId),
    FOREIGN KEY (userId) REFERENCES users(id)
    )
`);

// an optional note on a household waste record, like "Bag was open too long" (figma H12b)
// its own table so the waste table does not change for everyone else
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseWasteNotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    note TEXT NOT NULL,
    wasteId INTEGER NOT NULL UNIQUE,
    userId INTEGER NOT NULL,
    FOREIGN KEY (wasteId) REFERENCES houseWasteRecords(id)
    )
`);

// food the household put in the freezer, with the date it had before so it is not lost
// while it is frozen the pack gets a new best-before 3 months away
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS frozenPacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    frozenOn TEXT NOT NULL,
    oldUseByDate TEXT,
    oldDateType TEXT,
    packId INTEGER NOT NULL UNIQUE,
    userId INTEGER NOT NULL,
    FOREIGN KEY (packId) REFERENCES houseFoodPurchases(id)
    )
`);

// which packs each household waste record came out of and how much from each
// so deleting or shrinking a record puts the food back in the same packs
// its own table so the waste and pack tables do not change for everyone else
dataBase.exec(`
    CREATE TABLE IF NOT EXISTS houseWastePacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    wasteId INTEGER NOT NULL,
    packId INTEGER NOT NULL,
    userId INTEGER NOT NULL,
    FOREIGN KEY (wasteId) REFERENCES houseWasteRecords(id),
    FOREIGN KEY (packId) REFERENCES houseFoodPurchases(id)
    )
`);

export default dataBase;