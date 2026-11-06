import express from "express";

import cors from "cors";

import dataBase from "./database.js";

const app = express();

app.use(cors());

app.use(express.json());

app.get('/api/health', (req, res) => {
    res.json({ ok: true});
});

app.post('/api/waste', (req, res) => {
    const { foodItem, foodQuantity, foodUnit, wasteReason, wasteDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ Error: 'Missing fields' });
    }


    dataBase.prepare(
        'INSERT INTO waste_record (food_item, quantity, unit, reason, waste_date) VALUES (?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, wasteReason, wasteDate)

    res.json({message: 'waste saved.'});
});


app.get('/api/waste', (req, res) => {
    const record = dataBase.prepare('SELECT * FROM waste_record ORDER BY waste_date DESC').all();
    res.json(record);
})

app.listen(3001, () => {
    console.log("Server running on http://localhost:3001");
});
