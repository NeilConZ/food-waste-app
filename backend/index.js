import express from "express";

import cors from "cors";

import dataBase from "./database.js";

import bcrypt from "bcryptjs";

import jwt from "jsonwebtoken";

process.loadEnvFile();
const secretToken = process.env.JWT_SECRET;
const app = express();

app.use(cors());

app.use(express.json());

function tokenCheck(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Please log in.'});
    }

    const token = header.split(' ')[1];

    try {
        req.user = jwt.verify(token, secretToken);
        next();
    } catch {
        return res.status(401).json({ error: 'Your session has expired, please log in again.'});
    }
}


function onlyManager(req, res, next) {
    if (req.user.userRole !== 'manager') {
        return res.status(403).json({ error: 'this feature is only for managers.'});
    }
    next();
}

function onlyHousehold(req, res, next) {
    if (req.user.userRole !== 'household') {
         return res.status(403).json({ error: 'this feature is only for household accounts.'});

    }
    next();
}

function onlyRestaurant(req,res,next) {
     if (req.user.userRole !== 'manager' && req.user.userRole !== 'staff' ) {
         return res.status(403).json({ error: 'this feature is only for restaurant accounts.'});

    }
    next();
}

app.get('/api/health', (req, res) => {
    res.json({ ok: true});
});


// WASTE
app.post('/api/waste', tokenCheck, onlyRestaurant, (req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }
      
   
    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM foodItems WHERE foodItem = ? AND restaurantId = ?').get(foodItem, req.user.restaurantId);

    if (!savedFoodItem) {
        return res.status(400).json({ error: 'this item has no recorded purchase'});
    }

    let quantityConverted = Number(foodQuantity);

    if (wasteUnit && wasteUnit !==savedFoodItem.foodUnit) {
        if(wasteUnit === 'g' && savedFoodItem.foodUnit === 'kg') {
            quantityConverted = quantityConverted / 1000;
        }   else if (wasteUnit === 'kg' && savedFoodItem.foodUnit === 'g') {
            quantityConverted = quantityConverted * 1000;
        } else {
            return res.status(400).json({error: ` ${foodItem} can only be logged in ${savedFoodItem.foodUnit}. `});
        }
    }

    const stock = dataBase.prepare(`
        SELECT

            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
          - (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
            AS remainingStock
    `).get(foodItem, req.user.restaurantId, foodItem,  req.user.restaurantId); 

     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${stock.remainingStock} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    dataBase.prepare(
        'INSERT INTO wasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice, restaurantId) VALUES (?,?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.unitPrice, req.user.restaurantId);

    res.json({message: 'waste saved.'});
});

app.get('/api/waste', tokenCheck, onlyManager, (req, res) => {
    const record = dataBase.prepare('SELECT * FROM wasteRecords WHERE restaurantId = ? ORDER BY wasteDate DESC').all(req.user.restaurantId);
    res.json(record);
});

app.get('/api/waste/trends', tokenCheck, onlyManager, (req, res) => {
    const wasteReason = req.query.wasteReason || '';

    const trends = dataBase.prepare(`
        SELECT
            date(wasteDate, '-6 days', 'weekday 1') AS weekStart,
            ROUND(SUM(foodQuantity * unitPrice), 2) AS totalCost,
            COUNT(*) AS totalRecords
        FROM wasteRecords
        WHERE restaurantId = ? AND (? = '' OR wasteReason = ?)
        GROUP BY weekStart
        ORDER BY weekStart
    `).all(req.user.restaurantId, wasteReason, wasteReason);

    res.json(trends);
});

// HOUSEHOLDWASTE
app.post('/api/houseWaste', tokenCheck, onlyHousehold,(req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }
      
   
    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM houseFoodItems WHERE foodItem = ? AND userId = ?').get(foodItem, req.user.id);

    if (!savedFoodItem) {
        return res.status(400).json({ error: 'this item has no recorded purchase'});
    }

    let quantityConverted = Number(foodQuantity);

    if (wasteUnit && wasteUnit !==savedFoodItem.foodUnit) {
        if(wasteUnit === 'g' && savedFoodItem.foodUnit === 'kg') {
            quantityConverted = quantityConverted / 1000;
        }   else if (wasteUnit === 'kg' && savedFoodItem.foodUnit === 'g') {
            quantityConverted = quantityConverted * 1000;
        } else {
            return res.status(400).json({error: ` ${foodItem} can only be logged in ${savedFoodItem.foodUnit}. `});
        }
    }

    const stock = dataBase.prepare(`
        SELECT

            (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ?)
          - (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseWasteRecords WHERE foodItem = ? COLLATE NOCASE AND userId = ?)
            AS remainingStock
    `).get(foodItem, req.user.id, foodItem, req.user.id); 

     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${stock.remainingStock} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    dataBase.prepare(
        'INSERT INTO houseWasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice, userId) VALUES (?,?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.unitPrice, req.user.id);

    res.json({message: 'waste saved.'});
});

app.get('/api/houseWaste',tokenCheck, onlyHousehold, (req, res) => {
    const record = dataBase.prepare('SELECT * FROM houseWasteRecords WHERE userId = ? ORDER BY wasteDate DESC').all(req.user.id);
    res.json(record);
});

app.get('/api/houseWaste/trends',tokenCheck, onlyHousehold, (req, res) => {
    const wasteReason = req.query.wasteReason || '';

    const trends = dataBase.prepare(`
        SELECT
            date(wasteDate, '-6 days', 'weekday 1') AS weekStart,
            ROUND(SUM(foodQuantity * unitPrice), 2) AS totalCost,
            COUNT(*) AS totalRecords
        FROM houseWasteRecords
        WHERE userId = ? AND (? = '' OR wasteReason = ?)
        GROUP BY weekStart
        ORDER BY weekStart
    `).all(req.user.id, wasteReason, wasteReason);

    res.json(trends);
});

//HOUSEHLODPURCHASES
app.post('/api/housePurchases', tokenCheck, onlyHousehold,(req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }



    const existingItem = dataBase.prepare('SELECT foodUnit FROM houseFoodItems WHERE foodItem = ? AND userId = ?').get(foodItem, req.user.id);

    if (existingItem && existingItem.foodUnit !== foodUnit) {
        return res.status(400).json({error : `${foodItem} is already recorded in ${existingItem.foodUnit}. please use ${existingItem.foodUnit}.`});
    }

    dataBase.prepare(
        'INSERT INTO houseFoodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, userId) VALUES (?,?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, req.user.id);




    const unitPrice = totalPrice / foodQuantity;

    dataBase.prepare(
        'INSERT INTO houseFoodItems (foodItem, foodUnit, unitPrice, userId) VALUES (?,?,?,?) ON CONFLICT(foodItem, userId) DO UPDATE SET foodUnit = excluded.foodUnit, unitPrice = excluded.unitPrice'
    ).run(foodItem, foodUnit, unitPrice, req.user.id);

    res.json({ message: 'Purchase saved.'});
});

app.get('/api/housePurchases', tokenCheck, onlyHousehold,(req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM houseFoodPurchases WHERE userId = ? ORDER BY purchaseDate DESC').all(req.user.id);
    res.json(purchases);
});


//PURCHASES
app.post('/api/purchases', tokenCheck, onlyManager, (req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }



    const existingItem = dataBase.prepare('SELECT foodUnit FROM foodItems WHERE foodItem = ? AND restaurantId = ?').get(foodItem, req.user.restaurantId);

    if (existingItem && existingItem.foodUnit !== foodUnit) {
        return res.status(400).json({error : `${foodItem} is already recorded in ${existingItem.foodUnit}. please use ${existingItem.foodUnit}.`});
    }

    dataBase.prepare(
        'INSERT INTO foodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, restaurantId) VALUES (?,?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, req.user.restaurantId);




    const unitPrice = totalPrice / foodQuantity;

    dataBase.prepare(
        'INSERT INTO foodItems (foodItem, foodUnit, unitPrice, restaurantId) VALUES (?,?,?,?) ON CONFLICT(foodItem, restaurantId) DO UPDATE SET foodUnit = excluded.foodUnit, unitPrice = excluded.unitPrice'
    ).run(foodItem, foodUnit, unitPrice, req.user.restaurantId);

    res.json({ message: 'Purchase saved.'});
});

app.get('/api/purchases', tokenCheck, onlyManager, (req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM foodPurchases WHERE restaurantId = ? ORDER BY purchaseDate DESC').all(req.user.restaurantId);
    res.json(purchases);
});

//ITEMS
app.get('/api/items',tokenCheck, onlyRestaurant,(req, res) => {
    const items = dataBase.prepare(`
        SELECT foodItems.*,
            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = foodItems.foodItem COLLATE NOCASE AND restaurantId = foodItems.restaurantId)
        -   (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = foodItems.foodItem COLLATE NOCASE AND restaurantId = foodItems.restaurantId)
            AS remainingStock
        FROM foodItems
        WHERE restaurantId = ?
        ORDER BY foodItem
    `).all(req.user.restaurantId);
    res.json(items);
});

//HOUSEHOLFDITEMS
app.get('/api/houseItems',tokenCheck, onlyHousehold, (req, res) => {
    const items = dataBase.prepare(`
        SELECT houseFoodItems.*,
            (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseFoodPurchases WHERE foodItem = houseFoodItems.foodItem COLLATE NOCASE AND userId = houseFoodItems.userId)
        -   (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseWasteRecords WHERE foodItem = houseFoodItems.foodItem COLLATE NOCASE AND userId = houseFoodItems.userId)
            AS remainingStock
        FROM houseFoodItems
        WHERE userId = ?
        ORDER BY foodItem
    `).all(req.user.id);
    res.json(items);
});

function inviteCodeCreator(restaurantName) {
    const letters = restaurantName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0,2);

    let code;
    do {
        const numbers = Math.floor(1000 + Math.random() * 9000);
        code = `${letters}-${numbers}`;
    } while (dataBase.prepare('SELECT id FROM restaurants WHERE inviteCode = ?').get(code));

    return code;

}

//SIGNUP
app.post('/api/signup', (req,res) =>{
    const {userName, userEmail, userPassword, accountType, userRole, restaurantName, restaurantType, currency, inviteCode, workArea} = req.body;
 
    if (!userName || !userEmail || !userPassword || !accountType) {
        return res.status(400).json({ error: 'Please fill in all fields.'});

    }

    if (userPassword.length <8){
        return res.status(400).json({ error: 'Password must be atleast 8 characters.'});
    }

    let accountRole;
    if (accountType === 'household') {
        accountRole = 'household';
    } else if (accountType === 'restaurant' && (userRole === 'manager' || userRole === 'staff')) {
        accountRole = userRole;
    } else {
        return res.status(400).json({ error: 'Please choose a valid account type'});
        
    }

    const userExists = dataBase.prepare('SELECT id FROM users WHERE userEmail = ?').get(userEmail);

    if (userExists){
        return res.status(400).json({ error: 'An account with this email already exists.'});
    }

    let restaurantId = null;
    let newInviteCode = null;
    let restaurantJoined = null;

    if(accountRole === 'manager') {
        if (!restaurantName || !restaurantType || !currency) {
             return res.status(400).json({ error: 'Please fill in all of your restaurant details'});
        }

        newInviteCode = inviteCodeCreator(restaurantName);

        const newRestaurant = dataBase.prepare('INSERT INTO restaurants (restaurantName, restaurantType, currency, inviteCode) VALUES (?,?,?,?)').run(restaurantName, restaurantType, currency, newInviteCode);

        restaurantId = newRestaurant.lastInsertRowid;
        restaurantJoined = restaurantName;
    }

    if(accountRole === 'staff') {
        if (!inviteCode || !workArea) {
             return res.status(400).json({ error: 'Please enter your invite code and where you work.'});
        }

        const restaurant = dataBase.prepare(
            'SELECT id, restaurantName FROM restaurants WHERE inviteCode = ?'
        ).get(inviteCode.trim().toUpperCase());

        if(!restaurant) {
             return res.status(400).json({ error: 'No restaurant found with that invite code'});
        }

        restaurantId = restaurant.id;
        restaurantJoined = restaurant.restaurantName;
    }

    const hashPassword = bcrypt.hashSync(userPassword,  10);


    dataBase.prepare(
        'INSERT INTO users (userName, userEmail, hashPassword, userRole, restaurantId, workArea) VALUES (?,?,?,?,?,?)'
    
    ).run(userName,userEmail,hashPassword, accountRole, restaurantId, accountRole === 'staff' ? workArea : null);

    res.json({
        message: 'Account successfully created.',
        inviteCode: newInviteCode,
        restaurantName: restaurantJoined,

    });
});

//INVITE CODE CHECK

app.get('/api/restaurants/:inviteCode', (req, res) => {
    const restaurant = dataBase.prepare(
        'SELECT restaurantName FROM restaurants WHERE inviteCode = ?'
    ).get(req.params.inviteCode.trim().toUpperCase());

    if (!restaurant) {
        return res.status(400).json({ error: 'No restaurant found with that invite code'});
    }

    res.json({ restaurantName: restaurant.restaurantName});
});


//LOGIN
app.post('/api/login', (req,res) =>{
    const {userEmail, userPassword} = req.body;

    if (!userEmail || !userPassword) {
        return res.status(400).json({ error: 'Please enter your email and password'});
    }

    const user = dataBase.prepare('SELECT * FROM users WHERE userEmail = ?').get(userEmail)

    if (!user || !bcrypt.compareSync(userPassword, user.hashPassword)){
        return res.status(401).json({error: "email or password is incorrect"});
    }

    const token = jwt.sign(
        { id :user.id, userName: user.userName, userRole: user.userRole, restaurantId: user.restaurantId},
        secretToken,
        { expiresIn: '8h'}
    );

    res.json({ token, userName: user.userName, userRole: user.userRole, restaurantId: user.restaurantId});

});

app.listen(3001, () => {
    console.log("Server running on http://localhost:3001");
});
