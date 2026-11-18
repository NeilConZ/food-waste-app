import express from "express";

import cors from "cors";

import dataBase from "./database.js";

import bcrypt from "bcryptjs";

import jwt from "jsonwebtoken";


const secretToken = "this-is-a-test";

const app = express();

app.use(cors());

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ ok: true});
});


// WASTE
app.post('/api/waste', (req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }
      
   
    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM foodItems WHERE foodItem = ?').get(foodItem);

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

            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = ? COLLATE NOCASE)
          - (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = ? COLLATE NOCASE)
            AS remainingStock
    `).get(foodItem, foodItem); 

     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${stock.remainingStock} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    dataBase.prepare(
        'INSERT INTO wasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice) VALUES (?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.unitPrice);

    res.json({message: 'waste saved.'});
});

app.get('/api/waste', (req, res) => {
    const record = dataBase.prepare('SELECT * FROM wasteRecords ORDER BY wasteDate DESC').all();
    res.json(record);
});

app.get('/api/waste/trends', (req, res) => {
    const wasteReason = req.query.wasteReason || '';

    const trends = dataBase.prepare(`
        SELECT
            date(wasteDate, '-6 days', 'weekday 1') AS weekStart,
            ROUND(SUM(foodQuantity * unitPrice), 2) AS totalCost,
            COUNT(*) AS totalRecords
        FROM wasteRecords
        WHERE (? = '' OR wasteReason = ?)
        GROUP BY weekStart
        ORDER BY weekStart
    `).all(wasteReason, wasteReason);

    res.json(trends);
});

// HOUSEHOLDWASTE
app.post('/api/houseWaste', (req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }
      
   
    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM houseFoodItems WHERE foodItem = ?').get(foodItem);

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

            (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE)
          - (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseWasteRecords WHERE foodItem = ? COLLATE NOCASE)
            AS remainingStock
    `).get(foodItem, foodItem); 

     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${stock.remainingStock} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    dataBase.prepare(
        'INSERT INTO houseWasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice) VALUES (?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.unitPrice);

    res.json({message: 'waste saved.'});
});

app.get('/api/houseWaste', (req, res) => {
    const record = dataBase.prepare('SELECT * FROM houseWasteRecords ORDER BY wasteDate DESC').all();
    res.json(record);
});

app.get('/api/houseWaste/trends', (req, res) => {
    const wasteReason = req.query.wasteReason || '';

    const trends = dataBase.prepare(`
        SELECT
            date(wasteDate, '-6 days', 'weekday 1') AS weekStart,
            ROUND(SUM(foodQuantity * unitPrice), 2) AS totalCost,
            COUNT(*) AS totalRecords
        FROM houseWasteRecords
        WHERE (? = '' OR wasteReason = ?)
        GROUP BY weekStart
        ORDER BY weekStart
    `).all(wasteReason, wasteReason);

    res.json(trends);
});

//HOUSEHLODPURCHASES
app.post('/api/housePurchases', (req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }



    const existingItem = dataBase.prepare('SELECT foodUnit FROM houseFoodItems WHERE foodItem = ?').get(foodItem);

    if (existingItem && existingItem.foodUnit !== foodUnit) {
        return res.status(400).json({error : `${foodItem} is already recorded in ${existingItem.foodUnit}. please use ${existingItem.foodUnit}.`});
    }

    dataBase.prepare(
        'INSERT INTO houseFoodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate) VALUES (?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate);




    const unitPrice = totalPrice / foodQuantity;

    dataBase.prepare(
        'INSERT INTO houseFoodItems (foodItem, foodUnit, unitPrice) VALUES (?,?,?) ON CONFLICT(foodItem) DO UPDATE SET foodUnit = excluded.foodUnit, unitPrice = excluded.unitPrice'
    ).run(foodItem, foodUnit, unitPrice);

    res.json({ message: 'Purchase saved.'});
});

app.get('/api/housePurchases', (req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM houseFoodPurchases ORDER BY purchaseDate DESC').all();
    res.json(purchases);
});


//PURCHASES
app.post('/api/purchases', (req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }



    const existingItem = dataBase.prepare('SELECT foodUnit FROM foodItems WHERE foodItem = ?').get(foodItem);

    if (existingItem && existingItem.foodUnit !== foodUnit) {
        return res.status(400).json({error : `${foodItem} is already recorded in ${existingItem.foodUnit}. please use ${existingItem.foodUnit}.`});
    }

    dataBase.prepare(
        'INSERT INTO foodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate) VALUES (?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate);




    const unitPrice = totalPrice / foodQuantity;

    dataBase.prepare(
        'INSERT INTO foodItems (foodItem, foodUnit, unitPrice) VALUES (?,?,?) ON CONFLICT(foodItem) DO UPDATE SET foodUnit = excluded.foodUnit, unitPrice = excluded.unitPrice'
    ).run(foodItem, foodUnit, unitPrice);

    res.json({ message: 'Purchase saved.'});
});

app.get('/api/purchases', (req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM foodPurchases ORDER BY purchaseDate DESC').all();
    res.json(purchases);
});

//ITEMS
app.get('/api/items', (req, res) => {
    const items = dataBase.prepare(`
        SELECT foodItems.*,
            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = foodItems.foodItem COLLATE NOCASE)
        -   (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = foodItems.foodItem COLLATE NOCASE)
            AS remainingStock
        FROM foodItems
        ORDER BY foodItem
    `).all();
    res.json(items);
});

//HOUSEHOLFDITEMS
app.get('/api/houseItems', (req, res) => {
    const items = dataBase.prepare(`
        SELECT houseFoodItems.*,
            (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseFoodPurchases WHERE foodItem = houseFoodItems.foodItem COLLATE NOCASE)
        -   (SELECT IFNULL(SUM(foodQuantity), 0) FROM houseWasteRecords WHERE foodItem = houseFoodItems.foodItem COLLATE NOCASE)
            AS remainingStock
        FROM houseFoodItems
        ORDER BY foodItem
    `).all();
    res.json(items);
});


//SIGNUP
app.post('/api/signup', (req,res) =>{
    const {userName, userEmail, userPassword, userRole} = req.body;

    if (!userName || !userEmail || !userPassword || !userRole) {
        return res.status(400).json({ error: 'Please fill in all fields.'});

    }

    if (userRole !== 'manager' && userRole !== 'staff') {
        return res.status(400).json({ error: 'Role must be manager or staff.'});
    }

        if (userPassword.length <8){
        return res.status(400).json({ error: 'Password must be atleast 8 characters.'});
    }

    const userExists = dataBase.prepare('SELECT id FROM users WHERE userEmail = ?').get(userEmail);

    if (userExists){
        return res.status(400).json({ error: 'An account with this email already exists.'});
    }


    const hashPassword = bcrypt.hashSync(userPassword,  10);


    dataBase.prepare(
        'INSERT INTO users (userName, userEmail, hashPassword, userRole) VALUES (?,?,?,?)'
    
    ).run(userName,userEmail,hashPassword,userRole);

    res.json({message: 'Account successfully created.'});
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
        { id :user.id, userName: user.userName, userRole: user.userRole},
        secretToken,
        { expiresIn: '8h'}
    );

    res.json({ token, userName: user.userName, userRole: user.userRole});

});

app.listen(3001, () => {
    console.log("Server running on http://localhost:3001");
});
