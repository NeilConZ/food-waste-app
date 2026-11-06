import express from "express";

import cors from "cors";

import dataBase from "./database.js";

const app = express();

app.use(cors());

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ ok: true});
});


// WASTE

app.post('/api/waste', (req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate,} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    const savedFoodItem = dataBase.prepare('SELECT foodUnit, foodPrice FROM foodItems WHERE foodItem = ?').get(foodItem);

    if (!savedFoodItem) {
        return res.status(400).json({ error: 'this item has no recorded purchase'});
    }

    dataBase.prepare(
        'INSERT INTO wasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, foodPrice) VALUES (?,?,?,?,?,?)'
    ).run(foodItem, foodQuantity, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.foodPrice);

    res.json({message: 'waste saved.'});
});


app.get('/api/waste', (req, res) => {
    const record = dataBase.prepare('SELECT * FROM wasteRecords ORDER BY wasteDate DESC').all();
    res.json(record);
});


//PURCHASES


app.post('/api/purchases', (req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    dataBase.prepare(
        'INSERT INTO foodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate) VALUES (?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate);


    const foodPrice = totalPrice / foodQuantity;

    dataBase.prepare(
        'INSERT INTO foodItems (foodItem, foodUnit, foodPrice) VALUES (?,?,?) ON CONFLICT(foodItem) DO UPDATE SET foodUnit = excluded.foodUnit, foodPrice = excluded.foodPrice'
    ).run(foodItem, foodUnit, foodPrice);

    res.json({ message: 'Purchase saved.'});
});

app.get('/api/purchases', (req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM foodPurchases ORDER BY purchaseDate DESC').all();
    res.json(purchases);
});

app.get('/api/items', (req, res) => {
    const items = dataBase.prepare('SELECT * FROM foodItems ORDER BY foodItem').all();
    res.json(items);
});


app.listen(3001, () => {
    console.log("Server running on http://localhost:3001");
});
