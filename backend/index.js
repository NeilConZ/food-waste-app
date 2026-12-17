// express runs the server, cors lets the react app talk to it
// bcrypt hides passwords and jwt makes the login tokens
import express from "express";

import cors from "cors";

import dataBase from "./database.js";

import bcrypt from "bcryptjs";

import jwt from "jsonwebtoken";

import crypto from "crypto";

import { spawn } from "child_process";

import { existsSync } from "fs";

import { fileURLToPath } from "url";

import { foodInStock, startMessage, suggestRecipes } from "./recipes.js";

// gets the secret from the env file so it is not on github
// the hosted version has no env file, its settings are set on the host instead
try {
    process.loadEnvFile();
} catch {
    console.log("No .env file, using the host's settings.");
}
const secretToken = process.env.JWT_SECRET;

// stop straight away if there is no secret, otherwise every log in fails with a 500
if (!secretToken) {
    console.error("JWT_SECRET is missing from backend/.env - see the README to make one.");
    process.exit(1);
}

const app = express();

// lets the frontend use this server even though it runs on a different port
app.use(cors());

// lets the server read the data the frontend sends
app.use(express.json());

// this runs before every protected route
// it checks the login token and saves who the user is in req.user
function tokenCheck(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Please log in.'});
    }

    const token = header.split(' ')[1];

    // this fails if the token was changed or is more than 8 hours old
    try {
        req.user = jwt.verify(token, secretToken);
    } catch {
        return res.status(401).json({ error: 'Your session has expired, please log in again.'});
    }

    // the token lasts 8 hours, so also check the account is still there and still in the same restaurant
    // this way staff who are removed or deleted lose access straight away
    const account = dataBase.prepare('SELECT restaurantId FROM users WHERE id = ?').get(req.user.id);
    if (!account || (account.restaurantId ?? null) !== (req.user.restaurantId ?? null)) {
        return res.status(401).json({ error: 'You no longer have access to this account, please log in again.'});
    }

    next();
}


// these three run after tokenCheck and decide who is allowed in
// they block anyone who is logged in but has the wrong type of account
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

// true if a date like 2026-12-07 is after today
// you can not throw food away in the future
// tomorrow is still allowed, because the user's day can start before the server's
function isFutureDate(date) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return String(date).slice(0, 10) > tomorrow;
}

// changes an amount into the unit the food was bought in, so everything is saved the same way
// only kg and g can swap, for anything else it sends back null
function theBoughtUnit(amount, fromUnit, boughtUnit) {
    const number = Number(amount);
    if (!fromUnit || fromUnit === boughtUnit) return number;
    if (fromUnit === 'g' && boughtUnit === 'kg') return number / 1000;
    if (fromUnit === 'kg' && boughtUnit === 'g') return number * 1000;
    return null;
}

// a quick check to see if the server is running
app.get('/api/health', (req, res) => {
    res.json({ ok: true});
});


// WASTE
// staff or managers log food that was thrown away
app.post('/api/waste', tokenCheck, onlyRestaurant, (req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit} = req.body;

    // make sure nothing is missing before we use the database
    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }

    if (isFutureDate(wasteDate)) {
        return res.status(400).json({ error: 'The date can not be in the future.' });
    }

    // the same reason list as editing a record
    if (!restaurantReasons.includes(wasteReason)) {
        return res.status(400).json({ error: 'Please choose a reason.' });
    }


    // the item must have been bought first, that is where the unit and price come from
    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM foodItems WHERE foodItem = ? AND restaurantId = ?').get(foodItem, req.user.restaurantId);

    if (!savedFoodItem) {
        return res.status(400).json({ error: 'this item has no recorded purchase'});
    }

    // if someone logs grams for something bought in kg, or the other way round, change it
    // so everything is saved in the same unit as the purchase
    const quantityConverted = theBoughtUnit(foodQuantity, wasteUnit, savedFoodItem.foodUnit);
    if (quantityConverted === null) {
        return res.status(400).json({error: ` ${foodItem} can only be logged in ${savedFoodItem.foodUnit}. `});
    }

    // stock left is everything bought take away everything already wasted
    // this only counts this restaurant
    const stock = dataBase.prepare(`
        SELECT

            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
          - (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
            AS remainingStock
    `).get(foodItem, req.user.restaurantId, foodItem,  req.user.restaurantId); 

     // you cannot waste more than you have
     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${Math.round(stock.remainingStock * 1000) / 1000} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    // save the waste with the price it was bought at so we can work out the cost later
    dataBase.prepare(
        'INSERT INTO wasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice, restaurantId, userId) VALUES (?,?,?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, savedFoodItem.unitPrice, req.user.restaurantId, req.user.id);

    res.json({message: 'waste saved.'});
});

// all waste for the restaurant of this manager, newest first
app.get('/api/waste', tokenCheck, onlyManager, (req, res) => {
    const record = dataBase.prepare('SELECT wasteRecords.*, users.userName FROM wasteRecords LEFT JOIN users ON users.id = wasteRecords.userId WHERE wasteRecords.restaurantId = ? ORDER BY wasteRecords.wasteDate DESC, wasteRecords.id DESC').all(req.user.restaurantId);
    res.json(record);
});




//recent list on staff page
app.get('/api/waste/recent', tokenCheck, onlyRestaurant, (req, res) => {
    const records = dataBase.prepare('SELECT id, foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice FROM wasteRecords WHERE restaurantId = ? ORDER BY wasteDate DESC, id DESC LIMIT 5').all(req.user.restaurantId);
    res.json(records);
});


// my recent list on staff page
app.get('/api/waste/mine', tokenCheck, onlyRestaurant, (req, res) => {
    const records = dataBase.prepare('SELECT id, foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice FROM wasteRecords WHERE userId = ? AND restaurantId = ? ORDER BY wasteDate DESC, id DESC').all(req.user.id, req.user.restaurantId);
    res.json(records);
});


// the restaurant waste reasons, the same list as the record waste form
const restaurantReasons = ['Preparation waste', 'Spoiled', 'Expired', 'Incorrect order', 'Overproduction', 'Customer leftovers'];

// finds a waste record this person is allowed to change
// managers can change any record in their restaurant, staff only their own from today or yesterday
function recordYouCanEdit(req) {
    const record = dataBase.prepare('SELECT * FROM wasteRecords WHERE id = ? AND restaurantId = ?').get(Number(req.params.id), req.user.restaurantId);
    if (!record) return null;
    if (req.user.userRole === 'manager') return record;

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (record.userId === req.user.id && record.wasteDate >= yesterday) return record;
    return null;
}

// changes the amount or reason of a restaurant waste record
// stock is worked out from purchases take away waste, so it updates by itself
app.put('/api/waste/:id', tokenCheck, onlyRestaurant, (req, res) => {
    const { foodQuantity, wasteUnit, wasteReason } = req.body;
    const record = recordYouCanEdit(req);

    if (!record) {
        return res.status(404).json({ error: 'Record not found, or you can not change it any more.' });
    }

    if (!foodQuantity || !Number.isFinite(Number(foodQuantity)) || Number(foodQuantity) <= 0) {
        return res.status(400).json({ error: 'Please enter a quantity above 0.' });
    }

    // old records can have a reason from before, but a change has to use the list
    if (!restaurantReasons.includes(wasteReason)) {
        return res.status(400).json({ error: 'Please choose a reason.' });
    }

    let newQuantity = theBoughtUnit(foodQuantity, wasteUnit, record.foodUnit);
    if (newQuantity === null) {
        return res.status(400).json({ error: `${record.foodItem} can only be logged in ${record.foodUnit}.` });
    }
    newQuantity = Math.round(newQuantity * 1000) / 1000;

    // wasting more than before needs that much more in stock
    const difference = newQuantity - record.foodQuantity;
    if (difference > 0) {
        const stock = dataBase.prepare(`
            SELECT
                (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
              - (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = ? COLLATE NOCASE AND restaurantId = ?)
                AS remainingStock
        `).get(record.foodItem, req.user.restaurantId, record.foodItem, req.user.restaurantId);

        if (difference > stock.remainingStock) {
            return res.status(400).json({ error: `Only ${Math.round(stock.remainingStock * 1000) / 1000} ${record.foodUnit} more left in stock.` });
        }
    }

    dataBase.prepare('UPDATE wasteRecords SET foodQuantity = ?, wasteReason = ? WHERE id = ?').run(newQuantity, wasteReason, record.id);
    res.json({ ...record, foodQuantity: newQuantity, wasteReason });
});

// deletes a restaurant waste record, totals and trends update because they are worked out from the records
app.delete('/api/waste/:id', tokenCheck, onlyRestaurant, (req, res) => {
    const record = recordYouCanEdit(req);

    if (!record) {
        return res.status(404).json({ error: 'Record not found, or you can not change it any more.' });
    }

    dataBase.prepare('DELETE FROM wasteRecords WHERE id = ?').run(record.id);
    res.json({ message: 'Record deleted.' });
});

// the team waste less goal, figma M17, a usual week is the average of the 4 weeks before this one
app.get('/api/teamGoal', tokenCheck, onlyManager, (req, res) => {
    const goal = dataBase.prepare('SELECT goalPercent FROM teamGoals WHERE restaurantId = ?').get(req.user.restaurantId);

    const thisWeek = dataBase.prepare("SELECT date('now', '-6 days', 'weekday 1') AS monday").get().monday;
    const fourWeeksBefore = dataBase.prepare("SELECT date(?, '-28 days') AS monday").get(thisWeek).monday;

    const usual = dataBase.prepare(
        'SELECT IFNULL(SUM(foodQuantity * unitPrice), 0) / 4 AS cost FROM wasteRecords WHERE restaurantId = ? AND wasteDate >= ? AND wasteDate < ?'
    ).get(req.user.restaurantId, fourWeeksBefore, thisWeek).cost;

    const soFar = dataBase.prepare(
        'SELECT IFNULL(SUM(foodQuantity * unitPrice), 0) AS cost FROM wasteRecords WHERE restaurantId = ? AND wasteDate >= ?'
    ).get(req.user.restaurantId, thisWeek).cost;

    res.json({
        goalPercent: goal ? goal.goalPercent : null,
        usualWeek: Math.round(usual * 100) / 100,
        thisWeek: Math.round(soFar * 100) / 100,
        weekStart: thisWeek,
    });
});

// restaurants pick 5, 10 or 20 percent, smaller steps than a household because the amounts are bigger
app.put('/api/teamGoal', tokenCheck, onlyManager, (req, res) => {
    const goalPercent = Number(req.body.goalPercent);

    if (![5, 10, 20].includes(goalPercent)) {
        return res.status(400).json({ error: 'Please pick 5%, 10% or 20%.' });
    }

    dataBase.prepare(
        'INSERT INTO teamGoals (goalPercent, restaurantId) VALUES (?,?) ON CONFLICT(restaurantId) DO UPDATE SET goalPercent = excluded.goalPercent'
    ).run(goalPercent, req.user.restaurantId);

    res.json({ goalPercent });
});

// total waste cost for each week, used for the chart
// the reason is optional, if it is empty every reason is counted
app.get('/api/waste/trends', tokenCheck, onlyManager, (req, res) => {
    const wasteReason = req.query.wasteReason || '';

    const trends = dataBase.prepare(`
        SELECT
            -- finds the monday of the week each record is in so they can be grouped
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

// HOUSEHOLD WASTE
// same as the restaurant waste route but for a household
// everything is linked to the user id instead of a restaurant
app.post('/api/houseWaste', tokenCheck, onlyHousehold,(req, res) => {
    const { foodItem, foodQuantity,  wasteReason, wasteDate, wasteUnit, packId } = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !wasteReason || !wasteDate) {
        return res.status(400).json({ error: 'Missing fields' });
    }

    if (!Number.isFinite(Number(foodQuantity))) {
        return res.status(400).json({ error: 'Quantity entered must be a number'})
    }

    if (isFutureDate(wasteDate)) {
        return res.status(400).json({ error: 'The date can not be in the future.' });
    }

    if (!houseReasons.includes(wasteReason)) {
        return res.status(400).json({ error: 'Please choose a reason.' });
    }

    const savedFoodItem = dataBase.prepare('SELECT foodUnit, unitPrice FROM houseFoodItems WHERE foodItem = ? AND userId = ?').get(foodItem, req.user.id);

    if (!savedFoodItem) {
        return res.status(400).json({ error: 'this item has no recorded purchase'});
    }

    const quantityConverted = theBoughtUnit(foodQuantity, wasteUnit, savedFoodItem.foodUnit);
    if (quantityConverted === null) {
        return res.status(400).json({error: ` ${foodItem} can only be logged in ${savedFoodItem.foodUnit}. `});
    }

    // stock left is what is left in all the packs of this food
    const stock = dataBase.prepare(
        'SELECT IFNULL(SUM(quantityLeft), 0) AS remainingStock FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ?'
    ).get(foodItem, req.user.id);

     if (quantityConverted > stock.remainingStock) {
        return res.status(400).json({error: `Only ${Math.round(stock.remainingStock * 1000) / 1000} ${savedFoodItem.foodUnit} remaining in stock. `});
    }


    const note = cleanNote(req.body.note);
    if (note === false) {
        return res.status(400).json({ error: 'The note must be 120 characters or less.' });
    }

    // take the food off the packs first, so the cost uses what those packs cost
    const taken = takeFromPacks(foodItem, req.user.id, quantityConverted, packId);
    const unitPrice = priceOfParts(taken, quantityConverted, savedFoodItem.unitPrice);

    const newWaste = dataBase.prepare(
        'INSERT INTO houseWasteRecords (foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, unitPrice, userId) VALUES (?,?,?,?,?,?,?)'
    ).run(foodItem, quantityConverted, savedFoodItem.foodUnit, wasteReason, wasteDate, unitPrice, req.user.id);

    const wasteId = Number(newWaste.lastInsertRowid);
    rememberParts(wasteId, req.user.id, taken);
    saveNote(wasteId, req.user.id, note);

    // the category of the newest pack, so the app can say which bin it goes in
    const newest = dataBase.prepare('SELECT category FROM houseFoodPurchases WHERE foodItem = ? AND userId = ? ORDER BY id DESC LIMIT 1').get(foodItem, req.user.id);

    res.json({message: 'waste saved.', category: newest ? newest.category : null});
});

// takes an amount off the packs of a food
// the pack the user picked goes first, then the pack with the soonest date
// it sends back a list of the packs it took from, how much from each and what one unit of that pack cost
function takeFromPacks(foodItem, userId, amount, packId) {
    const packs = dataBase.prepare(
        'SELECT id, quantityLeft, foodQuantity, totalPrice FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ? AND quantityLeft > 0 ORDER BY id = ? DESC, useByDate'
    ).all(foodItem, userId, Number(packId) || 0);

    const taken = [];
    let amountToTake = amount;
    for (const pack of packs) {
        if (amountToTake <= 0) break;

        // never take more than the pack has left
        const part = Math.min(pack.quantityLeft, amountToTake);

        // round to 3 decimal places so we do not get numbers like 0.6000000001
        const newAmount = Math.round((pack.quantityLeft - part) * 1000) / 1000;
        dataBase.prepare('UPDATE houseFoodPurchases SET quantityLeft = ? WHERE id = ?').run(newAmount, pack.id);

        taken.push({ packId: pack.id, amount: part, unitPrice: pack.totalPrice / pack.foodQuantity });
        amountToTake = amountToTake - part;
    }
    return taken;
}

// the price for one unit of the waste, from the packs it really came out of
// if it came from two packs at different prices it is the average of the two
// the item's latest price is only used if no packs were found
function priceOfParts(taken, amount, latestPrice) {
    const cost = taken.reduce((total, part) => total + part.amount * part.unitPrice, 0);
    const counted = taken.reduce((total, part) => total + part.amount, 0);
    if (counted <= 0 || amount <= 0) return latestPrice;
    return cost / counted;
}

// saves which packs a waste record came out of
function rememberParts(wasteId, userId, taken) {
    for (const part of taken) {
        dataBase.prepare('INSERT INTO houseWastePacks (amount, wasteId, packId, userId) VALUES (?,?,?,?)').run(part.amount, wasteId, part.packId, userId);
    }
}

// puts an amount back in the packs, used when a waste record is deleted or made smaller
// it goes back into the packs the record came out of, the last one taken from goes first
// a pack never goes above what was bought
function giveBackToPacks(record, userId, amount) {
    let amountToGive = amount;

    const parts = dataBase.prepare(
        'SELECT id, amount, packId FROM houseWastePacks WHERE wasteId = ? AND userId = ? ORDER BY id DESC'
    ).all(record.id, userId);

    for (const part of parts) {
        if (amountToGive <= 0) break;

        // read the pack each time, one record can have taken from the same pack more than once
        const pack = dataBase.prepare('SELECT foodQuantity, quantityLeft FROM houseFoodPurchases WHERE id = ?').get(part.packId);
        if (!pack) continue;

        const room = pack.foodQuantity - pack.quantityLeft;
        const given = Math.min(part.amount, room, amountToGive);
        if (given <= 0) continue;

        const newAmount = Math.round((pack.quantityLeft + given) * 1000) / 1000;
        dataBase.prepare('UPDATE houseFoodPurchases SET quantityLeft = ? WHERE id = ?').run(newAmount, part.packId);

        // the record now holds less from this pack
        const partLeft = Math.round((part.amount - given) * 1000) / 1000;
        if (partLeft <= 0) {
            dataBase.prepare('DELETE FROM houseWastePacks WHERE id = ?').run(part.id);
        } else {
            dataBase.prepare('UPDATE houseWastePacks SET amount = ? WHERE id = ?').run(partLeft, part.id);
        }

        amountToGive = amountToGive - given;
    }

    // records saved before packs were remembered have no list
    // their food most likely came from packs bought by the waste date, with the soonest date first
    if (amountToGive > 0.0005) {
        const packs = dataBase.prepare(
            'SELECT id, foodQuantity, quantityLeft FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ? AND quantityLeft < foodQuantity ORDER BY purchaseDate <= ? DESC, useByDate'
        ).all(record.foodItem, userId, record.wasteDate);

        for (const pack of packs) {
            if (amountToGive <= 0) break;

            const room = pack.foodQuantity - pack.quantityLeft;
            const given = Math.min(room, amountToGive);
            const newAmount = Math.round((pack.quantityLeft + given) * 1000) / 1000;
            dataBase.prepare('UPDATE houseFoodPurchases SET quantityLeft = ? WHERE id = ?').run(newAmount, pack.id);

            amountToGive = amountToGive - given;
        }
    }
}

// the waste of this household, newest first
// the note is optional, empty means no note, false means it is too long
function cleanNote(note) {
    const text = typeof note === 'string' ? note.trim() : '';
    return text.length > 120 ? false : text;
}

// saves, changes or removes the note on a waste record
function saveNote(wasteId, userId, note) {
    if (note) {
        dataBase.prepare(
            'INSERT INTO houseWasteNotes (note, wasteId, userId) VALUES (?,?,?) ON CONFLICT(wasteId) DO UPDATE SET note = excluded.note'
        ).run(note, wasteId, userId);
    } else {
        dataBase.prepare('DELETE FROM houseWasteNotes WHERE wasteId = ?').run(wasteId);
    }
}

app.get('/api/houseWaste',tokenCheck, onlyHousehold, (req, res) => {
    const record = dataBase.prepare("SELECT houseWasteRecords.*, IFNULL(houseWasteNotes.note, '') AS note FROM houseWasteRecords LEFT JOIN houseWasteNotes ON houseWasteNotes.wasteId = houseWasteRecords.id WHERE houseWasteRecords.userId = ? ORDER BY wasteDate DESC, houseWasteRecords.id DESC").all(req.user.id);
    res.json(record);
});

// changes the amount or reason of a waste record
// the food is put back or taken off the packs so My Food stays right
app.put('/api/houseWaste/:id', tokenCheck, onlyHousehold, (req, res) => {
    const { foodQuantity, wasteUnit, wasteReason } = req.body;
    const record = dataBase.prepare('SELECT * FROM houseWasteRecords WHERE id = ? AND userId = ?').get(Number(req.params.id), req.user.id);

    if (!record) {
        return res.status(404).json({ error: 'Waste record not found.' });
    }

    if (!foodQuantity || !Number.isFinite(Number(foodQuantity)) || Number(foodQuantity) <= 0) {
        return res.status(400).json({ error: 'Please enter a quantity above 0.' });
    }

    if (!houseReasons.includes(wasteReason)) {
        return res.status(400).json({ error: 'Please choose a reason.' });
    }

    // same unit rules as recording waste, kg and g can swap
    let newQuantity = theBoughtUnit(foodQuantity, wasteUnit, record.foodUnit);
    if (newQuantity === null) {
        return res.status(400).json({ error: `${record.foodItem} can only be logged in ${record.foodUnit}.` });
    }
    newQuantity = Math.round(newQuantity * 1000) / 1000;

    const difference = newQuantity - record.foodQuantity;
    let unitPrice = record.unitPrice;

    // wasting more than before needs that much more food left
    if (difference > 0) {
        const stock = dataBase.prepare(
            'SELECT IFNULL(SUM(quantityLeft), 0) AS remainingStock FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ?'
        ).get(record.foodItem, req.user.id);

        if (difference > stock.remainingStock) {
            return res.status(400).json({ error: `Only ${Math.round(stock.remainingStock * 1000) / 1000} ${record.foodUnit} more left in stock.` });
        }
        // the extra food comes off the packs and is priced from those packs
        const taken = takeFromPacks(record.foodItem, req.user.id, difference, 0);
        rememberParts(record.id, req.user.id, taken);
        const extraPrice = priceOfParts(taken, difference, record.unitPrice);
        unitPrice = (record.foodQuantity * record.unitPrice + difference * extraPrice) / newQuantity;
    } else if (difference < 0) {
        giveBackToPacks(record, req.user.id, -difference);
    }

    dataBase.prepare('UPDATE houseWasteRecords SET foodQuantity = ?, wasteReason = ?, unitPrice = ? WHERE id = ?').run(newQuantity, wasteReason, unitPrice, record.id);

    // older pages do not send a note, so only change it when one is sent
    let note = dataBase.prepare('SELECT note FROM houseWasteNotes WHERE wasteId = ?').get(record.id)?.note || '';
    if (req.body.note !== undefined) {
        const newNote = cleanNote(req.body.note);
        if (newNote !== false) {
            saveNote(record.id, req.user.id, newNote);
            note = newNote;
        }
    }

    res.json({ ...record, foodQuantity: newQuantity, wasteReason, unitPrice, note });
});

// deletes a waste record that was a mistake and puts the food back in My Food
app.delete('/api/houseWaste/:id', tokenCheck, onlyHousehold, (req, res) => {
    const record = dataBase.prepare('SELECT * FROM houseWasteRecords WHERE id = ? AND userId = ?').get(Number(req.params.id), req.user.id);

    if (!record) {
        return res.status(404).json({ error: 'Waste record not found.' });
    }

    giveBackToPacks(record, req.user.id, record.foodQuantity);
    dataBase.prepare('DELETE FROM houseWastePacks WHERE wasteId = ?').run(record.id);
    dataBase.prepare('DELETE FROM houseWasteNotes WHERE wasteId = ?').run(record.id);
    dataBase.prepare('DELETE FROM houseWasteRecords WHERE id = ?').run(record.id);

    res.json({ message: 'Waste record deleted.' });
});

// weekly waste cost for the household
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

// the food categories from Mouad's design, used by Add food and Edit
const categories = ['Fruit & veg', 'Dairy & eggs', 'Meat & fish', 'Bakery', 'Cupboard', 'Frozen', 'Leftovers & ready meals', 'Drinks'];

// the household waste reasons from the design, restaurants have their own list
const houseReasons = ['Forgot about it', 'Cooked too much', 'Spoiled', 'Expired'];

// the choices on the sign up page, Settings uses the same lists
const restaurantTypes = ['Casual dining', 'Fine dining', 'Cafe', 'Pub', 'Takeaway'];
const currencies = ['GBP', 'EUR', 'USD'];
const workAreas = ['Kitchen', 'Front of house', 'Bar'];

// HOUSEHOLD PURCHASES
// a household buys some food
app.post('/api/housePurchases', tokenCheck, onlyHousehold,(req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, useByDate, dateType, category } = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }

     // the date on the pack is needed, and if it is a use-by or a best-before date
    if (!useByDate || !['Use-by', 'Best-before'].includes(dateType)) {
        return res.status(400).json({ error: 'Please enter the date on the pack and pick use-by or best-before.' });
    }

    // the date on the pack can not be before the day the food was added
    if (useByDate < purchaseDate) {
        return res.status(400).json({ error: 'The date on the pack can not be before today.' });
    }

    // the category must be one from the shared list
    if (!categories.includes(category)) {
        return res.status(400).json({ error: 'Please choose a category.' });
    }



    const existingItem = dataBase.prepare('SELECT foodUnit FROM houseFoodItems WHERE foodItem = ? AND userId = ?').get(foodItem, req.user.id);

    // stops the same item being bought in two different units, like kg and then items
    if (existingItem && existingItem.foodUnit !== foodUnit) {
        return res.status(400).json({error : `${foodItem} is already recorded in ${existingItem.foodUnit}. please use ${existingItem.foodUnit}.`});
    }

    // save the purchase for the history table
    dataBase.prepare(
        'INSERT INTO houseFoodPurchases (foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, useByDate, dateType, category, quantityLeft, userId) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run(foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate, useByDate, dateType, category, foodQuantity, req.user.id);




    // price for one unit, used to work out what waste costs
    const unitPrice = totalPrice / foodQuantity;

    // keeps one row for each item with its newest price
    // if the item is already there it gets updated instead of added again
    dataBase.prepare(
        'INSERT INTO houseFoodItems (foodItem, foodUnit, unitPrice, userId) VALUES (?,?,?,?) ON CONFLICT(foodItem, userId) DO UPDATE SET foodUnit = excluded.foodUnit, unitPrice = excluded.unitPrice'
    ).run(foodItem, foodUnit, unitPrice, req.user.id);

    res.json({ message: 'Purchase saved.'});
});

// the purchase history of this household, newest first
app.get('/api/housePurchases', tokenCheck, onlyHousehold,(req, res) => {
    // frozenOn is only filled in for food that is in the freezer
    const purchases = dataBase.prepare('SELECT houseFoodPurchases.*, frozenPacks.frozenOn FROM houseFoodPurchases LEFT JOIN frozenPacks ON frozenPacks.packId = houseFoodPurchases.id WHERE houseFoodPurchases.userId = ? ORDER BY purchaseDate DESC').all(req.user.id);
    res.json(purchases);
});

// one pack of food, used by the item page
app.get('/api/housePurchases/:id', tokenCheck, onlyHousehold, (req, res) => {
    const pack = packWithFreezer(Number(req.params.id), req.user.id);

    if (!pack) {
        return res.status(404).json({ error: 'Food not found.' });
    }

    res.json(pack);
});

// one pack with frozenOn if it is in the freezer
function packWithFreezer(id, userId) {
    return dataBase.prepare('SELECT houseFoodPurchases.*, frozenPacks.frozenOn FROM houseFoodPurchases LEFT JOIN frozenPacks ON frozenPacks.packId = houseFoodPurchases.id WHERE houseFoodPurchases.id = ? AND houseFoodPurchases.userId = ?').get(id, userId);
}

// FREEZER
// putting food in the freezer before its date saves it, taking it out gives it one day
// the 3 months and 24 hours follow the usual food safety advice for home freezing
app.put('/api/housePurchases/:id/freeze', tokenCheck, onlyHousehold, (req, res) => {
    const pack = packWithFreezer(Number(req.params.id), req.user.id);

    if (!pack) {
        return res.status(404).json({ error: 'Food not found.' });
    }

    const today = new Date().toISOString().slice(0, 10);
    const dayFrom = (days) => dataBase.prepare("SELECT date('now', ?) AS day").get(`+${days} days`).day;

    if (req.body.frozen) {
        if (pack.frozenOn) {
            return res.status(400).json({ error: 'This is already in the freezer.' });
        }
        if (pack.quantityLeft <= 0) {
            return res.status(400).json({ error: 'There is none of this left to freeze.' });
        }
        if (pack.dateType === 'Use-by' && pack.useByDate < today) {
            return res.status(400).json({ error: "It is past its use-by date, so it can't be frozen now. Record it as waste." });
        }

        dataBase.prepare('INSERT INTO frozenPacks (frozenOn, oldUseByDate, oldDateType, packId, userId) VALUES (?,?,?,?,?)').run(today, pack.useByDate, pack.dateType, pack.id, req.user.id);
        dataBase.prepare("UPDATE houseFoodPurchases SET useByDate = ?, dateType = 'Best-before' WHERE id = ?").run(dayFrom(90), pack.id);
    } else {
        if (!pack.frozenOn) {
            return res.status(400).json({ error: 'This is not in the freezer.' });
        }

        dataBase.prepare('DELETE FROM frozenPacks WHERE packId = ?').run(pack.id);
        dataBase.prepare("UPDATE houseFoodPurchases SET useByDate = ?, dateType = 'Use-by' WHERE id = ?").run(dayFrom(1), pack.id);
    }

    res.json(packWithFreezer(pack.id, req.user.id));
});

// changes how much is left in a pack, used by the minus and plus buttons and Mark as used
app.put('/api/housePurchases/:id/quantityLeft', tokenCheck, onlyHousehold, (req, res) => {
    const { quantityLeft } = req.body;
    const pack = packWithFreezer(Number(req.params.id), req.user.id);

    if (!pack) {
        return res.status(404).json({ error: 'Food not found.' });
    }

    if (quantityLeft === undefined || quantityLeft === '' || !Number.isFinite(Number(quantityLeft))) {
        return res.status(400).json({ error: 'Quantity left must be a number.' });
    }

    // it can go down to 0 but never above what was bought
    if (Number(quantityLeft) < 0 || Number(quantityLeft) > pack.foodQuantity) {
        return res.status(400).json({ error: `Quantity left must be between 0 and ${pack.foodQuantity} ${pack.foodUnit}.` });
    }

    // round to 3 decimal places
    const newAmount = Math.round(Number(quantityLeft) * 1000) / 1000;
    dataBase.prepare('UPDATE houseFoodPurchases SET quantityLeft = ? WHERE id = ?').run(newAmount, pack.id);

    res.json({ ...pack, quantityLeft: newAmount });
});

// edits the category and the date on the pack
// the name, amount and price stay the same because waste costs are worked out from them
app.put('/api/housePurchases/:id', tokenCheck, onlyHousehold, (req, res) => {
    const { category, dateType, useByDate } = req.body;
    const pack = packWithFreezer(Number(req.params.id), req.user.id);

    if (!pack) {
        return res.status(404).json({ error: 'Food not found.' });
    }

    if (!categories.includes(category)) {
        return res.status(400).json({ error: 'Please choose a category.' });
    }

    if (!useByDate || !['Use-by', 'Best-before'].includes(dateType)) {
        return res.status(400).json({ error: 'Please enter the date on the pack and pick use-by or best-before.' });
    }

    // the same rule as Add food, the date can not be before the day the food was added
    if (useByDate < pack.purchaseDate) {
        return res.status(400).json({ error: 'The date on the pack can not be before the day it was added.' });
    }

    dataBase.prepare('UPDATE houseFoodPurchases SET category = ?, dateType = ?, useByDate = ? WHERE id = ?').run(category, dateType, useByDate, pack.id);

    res.json({ ...pack, category, dateType, useByDate });
});

// deletes a pack that was added by mistake
// waste already recorded from it stays, so the waste history is still right
app.delete('/api/housePurchases/:id', tokenCheck, onlyHousehold, (req, res) => {
    const pack = dataBase.prepare('SELECT foodItem FROM houseFoodPurchases WHERE id = ? AND userId = ?').get(Number(req.params.id), req.user.id);
    dataBase.prepare('DELETE FROM frozenPacks WHERE packId = ? AND userId = ?').run(Number(req.params.id), req.user.id);
    // the waste from this pack stays, it just no longer points at the pack
    dataBase.prepare('DELETE FROM houseWastePacks WHERE packId = ? AND userId = ?').run(Number(req.params.id), req.user.id);
    const result = dataBase.prepare('DELETE FROM houseFoodPurchases WHERE id = ? AND userId = ?').run(Number(req.params.id), req.user.id);

    // changes is 0 when there was no pack with that id for this user
    if (result.changes === 0) {
        return res.status(404).json({ error: 'Food not found.' });
    }

    // if that was the last pack of this food, take it off the food list too
    // otherwise it stays on Home as "None left" even though it was deleted
    const packsLeft = dataBase.prepare('SELECT COUNT(*) AS total FROM houseFoodPurchases WHERE foodItem = ? COLLATE NOCASE AND userId = ?').get(pack.foodItem, req.user.id);
    if (packsLeft.total === 0) {
        dataBase.prepare('DELETE FROM houseFoodItems WHERE foodItem = ? COLLATE NOCASE AND userId = ?').run(pack.foodItem, req.user.id);
    }

    res.json({ message: 'Food deleted.' });
});


//PURCHASES
// the manager records food the restaurant bought
// works the same as the household one but is linked to the restaurant
app.post('/api/purchases', tokenCheck, onlyManager, (req, res) => {
    const { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate} = req.body;

    if (!foodItem || !foodQuantity || foodQuantity <=0 || !foodUnit || !totalPrice || totalPrice <=0 || !purchaseDate) {
        return res.status(400).json({ error: 'Missing fields' });

    }

    if (!Number.isFinite(Number(foodQuantity)) || !Number.isFinite(Number(totalPrice))) {
        return res.status(400).json({error: 'Quantity and price must be numbers and not text'});
    }

    // food can not have been bought in the future, same check as the waste records
    if (isFutureDate(purchaseDate)) {
        return res.status(400).json({ error: 'The date can not be in the future.' });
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

// purchase history for the restaurant of the manager
app.get('/api/purchases', tokenCheck, onlyManager, (req, res) => {
    const purchases = dataBase.prepare('SELECT * FROM foodPurchases WHERE restaurantId = ? ORDER BY purchaseDate DESC').all(req.user.restaurantId);
    res.json(purchases);
});

//ITEMS
// the items the restaurant has bought and how much of each is left
// used for the dropdown on the staff page
app.get('/api/items',tokenCheck, onlyRestaurant,(req, res) => {
    const items = dataBase.prepare(`
        SELECT foodItems.*,
            -- rounded to 3 decimal places so 0.1 and 0.2 add up to 0.3
            ROUND(
            (SELECT IFNULL(SUM(foodQuantity), 0) FROM foodPurchases WHERE foodItem = foodItems.foodItem COLLATE NOCASE AND restaurantId = foodItems.restaurantId)
        -   (SELECT IFNULL(SUM(foodQuantity), 0) FROM wasteRecords WHERE foodItem = foodItems.foodItem COLLATE NOCASE AND restaurantId = foodItems.restaurantId)
            , 3) AS remainingStock
        FROM foodItems
        WHERE restaurantId = ?
        ORDER BY foodItem
    `).all(req.user.restaurantId);
    res.json(items);
});

// HOUSEHOLD ITEMS
// the same thing for a household
// stock is what is left in all the packs of that food
app.get('/api/houseItems',tokenCheck, onlyHousehold, (req, res) => {
    const items = dataBase.prepare(`
        SELECT houseFoodItems.*,
            -- rounded to 3 decimal places so 0.1 and 0.2 add up to 0.3
            ROUND((SELECT IFNULL(SUM(quantityLeft), 0) FROM houseFoodPurchases WHERE foodItem = houseFoodItems.foodItem COLLATE NOCASE AND userId = houseFoodItems.userId), 3)
            AS remainingStock
        FROM houseFoodItems
        WHERE userId = ?
        ORDER BY foodItem
    `).all(req.user.id);
    res.json(items);
});

// makes an invite code from the restaurant name, for example GF 4821 for The Green Fork
// it takes the first letter of the first two words and adds 4 random numbers
function inviteCodeCreator(restaurantName) {
    const letters = restaurantName
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0,2);

    // keep making codes until we get one no other restaurant has
    let code;
    do {
        const numbers = Math.floor(1000 + Math.random() * 9000);
        code = `${letters}-${numbers}`;
    } while (dataBase.prepare('SELECT id FROM restaurants WHERE inviteCode = ?').get(code));

    return code;

}

//SIGNUP
// makes a new account
// what gets saved depends on if it is a household, a manager or staff
app.post('/api/signup', (req,res) =>{
    const {userName, userEmail, userPassword, accountType, userRole, restaurantName, restaurantType, currency, inviteCode, workArea, householdName, householdPeople, useByDateReminder} = req.body;
 
    if (!userName || !userEmail || !userPassword || !accountType) {
        return res.status(400).json({ error: 'Please fill in all fields.'});

    }

    if (typeof userPassword !== 'string' || userPassword.length <8){
        return res.status(400).json({ error: 'Password must be atleast 8 characters.'});
    }

    // work out the role, households do not pick one, restaurants pick manager or staff
    let accountRole;
    if (accountType === 'household') {
        accountRole = 'household';
    } else if (accountType === 'restaurant' && (userRole === 'manager' || userRole === 'staff')) {
        accountRole = userRole;
    } else {
        return res.status(400).json({ error: 'Please choose a valid account type'});
        
    }

    // check everything before anything is saved
    // the sign up page only lets you pick from lists, but someone could send anything straight to the backend
    if (typeof userName !== 'string' || !userName.trim() || userName.trim().length > 60) {
        return res.status(400).json({ error: 'Please enter your name, 60 characters or less.' });
    }

    // something@something.something with no spaces
    if (typeof userEmail !== 'string' || userEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userEmail.trim())) {
        return res.status(400).json({ error: 'Please enter a real email address.' });
    }

    if (accountRole === 'household') {
        if (typeof householdName !== 'string' || !householdName.trim() || householdName.trim().length > 60) {
            return res.status(400).json({ error: 'Please enter the name of your household, 60 characters or less.' });
        }

        // the same 1 to 5 as Settings, 5 means 5 or more
        const people = Number(householdPeople);
        if (!Number.isInteger(people) || people < 1 || people > 5) {
            return res.status(400).json({ error: 'Please choose how many people live in your household.' });
        }
    }

    if (accountRole === 'manager') {
        if (typeof restaurantName !== 'string' || !restaurantName.trim() || restaurantName.trim().length > 60) {
            return res.status(400).json({ error: 'Please enter your restaurant name, 60 characters or less.' });
        }

        if (!restaurantTypes.includes(restaurantType) || !currencies.includes(currency)) {
            return res.status(400).json({ error: 'Please choose a type and currency from the list.' });
        }
    }

    if (accountRole === 'staff' && !workAreas.includes(workArea)) {
        return res.status(400).json({ error: 'Please choose where you work from the list.' });
    }

    const userExists = dataBase.prepare('SELECT id, userRole, restaurantId, hashPassword FROM users WHERE userEmail = ?').get(userEmail);

    // staff a manager removed keep their account, so they can join a restaurant again
    // with a new invite code and the same email and password, instead of being stuck
    const rejoining = userExists && accountRole === 'staff' && userExists.userRole === 'staff' && !userExists.restaurantId
        && bcrypt.compareSync(userPassword, userExists.hashPassword);

    if (userExists && !rejoining){
        return res.status(400).json({ error: 'An account with this email already exists.'});
    }

    // these get filled in below depending on the type of account
    let restaurantId = null;
    let newInviteCode = null;
    let restaurantJoined = null;

    // a manager makes the restaurant and gets a new invite code for their staff
    if(accountRole === 'manager') {
        if (!restaurantName || !restaurantType || !currency) {
             return res.status(400).json({ error: 'Please fill in all of your restaurant details'});
        }

        newInviteCode = inviteCodeCreator(restaurantName);

        const newRestaurant = dataBase.prepare('INSERT INTO restaurants (restaurantName, restaurantType, currency, inviteCode) VALUES (?,?,?,?)').run(restaurantName, restaurantType, currency, newInviteCode);

        // lastInsertRowid is the id of the restaurant we just made
        restaurantId = newRestaurant.lastInsertRowid;
        restaurantJoined = restaurantName;
    }

    // staff join a restaurant that already exists by typing the code from their manager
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

    if (accountRole === 'household' && !householdName) {
        return res.status(400).json({ error: 'Please enter the name of your household'});
    }

    // a removed staff member joining again, their old account is moved into the new restaurant
    if (rejoining) {
        dataBase.prepare('UPDATE users SET userName = ?, restaurantId = ?, workArea = ? WHERE id = ?').run(userName, restaurantId, workArea, userExists.id);
        return res.json({ message: 'Welcome back, you have joined the restaurant.', inviteCode: null, restaurantName: restaurantJoined });
    }
    
    // never save the real password, only a hashed version of it
    const hashPassword = bcrypt.hashSync(userPassword,  10);


    // work area only matters for staff, everyone else gets null
    const newUser = dataBase.prepare(
        'INSERT INTO users (userName, userEmail, hashPassword, userRole, restaurantId, workArea) VALUES (?,?,?,?,?,?)'
    
    ).run(userName,userEmail,hashPassword, accountRole, restaurantId, accountRole === 'staff' ? workArea : null);
    
    // households also get a row with their name, number of people and reminder setting
    // sqlite has no true or false so the reminder is saved as 1 or 0
    if (accountRole === 'household') {
        dataBase.prepare(
            'INSERT INTO households (householdName, householdPeople, useByReminder, userId) VALUES (?,?,?,?)'
        ).run(householdName, Number(householdPeople), useByDateReminder ? 1 : 0, newUser.lastInsertRowid);
    }
    // the invite code is only sent back for managers so the sign up page can show it
    res.json({
        message: 'Account successfully created.',
        inviteCode: newInviteCode,
        restaurantName: restaurantJoined,

    });
});

//INVITE CODE CHECK

// used on the sign up page while staff type their code, to show which restaurant it is for
app.get('/api/restaurants/:inviteCode', (req, res) => {
    const restaurant = dataBase.prepare(
        'SELECT restaurantName FROM restaurants WHERE inviteCode = ?'
    ).get(req.params.inviteCode.trim().toUpperCase());

    if (!restaurant) {
        return res.status(400).json({ error: 'No restaurant found with that invite code'});
    }

    res.json({ restaurantName: restaurant.restaurantName});
});

// the manager's restaurant and invite code, so the code can be shown again later
// uses the restaurant id from the token, so a manager can only ever see their own code
app.get('/api/myRestaurant',tokenCheck, onlyManager, (req, res) => {
    const restaurant = dataBase.prepare(
        "SELECT restaurantName, restaurantType, currency, inviteCode, IFNULL(restaurantMenus.menu, '') AS menu FROM restaurants LEFT JOIN restaurantMenus ON restaurantMenus.restaurantId = restaurants.id WHERE restaurants.id = ?"
    ).get(req.user.restaurantId);

    if (!restaurant) {
        return res.status(400).json({ error: 'No restaurant found'});
    }

    res.json(restaurant);
});

//Team
// everyone who works at the restaurant, how many records they have logged and when they last logged a record
app.get('/api/team', tokenCheck, onlyManager, (req, res) => {
    const staffTeam = dataBase.prepare(`
        SELECT
            users.id,
            users.userName,
            users.userRole,
            users.workArea,
            COUNT(wasteRecords.id) AS totalRecords,
            MAX(wasteRecords.wasteDate) AS lastRecord
        FROM users
        LEFT JOIN wasteRecords ON wasteRecords.userId = users.id
        WHERE users.restaurantId = ?
        GROUP BY users.id
        ORDER BY users.userRole, users.userName
    `).all(req.user.restaurantId);

    res.json(staffTeam);
});

// the manager removes someone who has left
// they can not log in any more but their old records stay so the figures do not change
app.delete('/api/team/:id', tokenCheck, onlyManager, (req, res) => {
    const person = dataBase.prepare('SELECT id, userName, userRole FROM users WHERE id = ? AND restaurantId = ?').get(Number(req.params.id), req.user.restaurantId);

    if (!person) {
        return res.status(404).json({ error: 'That person is not in your restaurant.' });
    }

    if (person.userRole !== 'staff') {
        return res.status(400).json({ error: 'Only staff can be removed.' });
    }

    dataBase.prepare('UPDATE users SET restaurantId = NULL WHERE id = ?').run(person.id);
    res.json({ message: `${person.userName} was removed.` });
});

// SETTINGS
// the manager can change the restaurant name, type and currency
app.put('/api/myRestaurant', tokenCheck, onlyManager, (req, res) => {
    const { restaurantName, restaurantType, currency } = req.body;
    // what you serve is optional, it helps the recipe assistant
    const menu = typeof req.body.menu === 'string' ? req.body.menu.trim() : '';

    if (!restaurantName || !restaurantName.trim() || !restaurantType || !currency) {
        return res.status(400).json({ error: 'Please fill in all of your restaurant details' });
    }

    if (restaurantName.trim().length > 60) {
        return res.status(400).json({ error: 'Restaurant name must be 60 characters or less' });
    }

    if (menu.length > 200) {
        return res.status(400).json({ error: 'What you serve must be 200 characters or less' });
    }

    // only allow the same choices as the sign up page
    if (!restaurantTypes.includes(restaurantType) || !currencies.includes(currency)) {
        return res.status(400).json({ error: 'Please choose a type and currency from the list' });
    }

    dataBase.prepare(
        'UPDATE restaurants SET restaurantName = ?, restaurantType = ?, currency = ? WHERE id = ?'
    ).run(restaurantName.trim(), restaurantType, currency, req.user.restaurantId);

    // an empty box removes it, so the assistant goes back to working it out
    if (menu) {
        dataBase.prepare(
            'INSERT INTO restaurantMenus (menu, restaurantId) VALUES (?,?) ON CONFLICT(restaurantId) DO UPDATE SET menu = excluded.menu'
        ).run(menu, req.user.restaurantId);
    } else {
        dataBase.prepare('DELETE FROM restaurantMenus WHERE restaurantId = ?').run(req.user.restaurantId);
    }

    res.json({ message: 'Restaurant details saved', restaurantName: restaurantName.trim(), currency, menu });
});

// makes a new invite code so an old code stops working
// staff who have already joined stay in the restaurant
app.post('/api/myRestaurant/newCode', tokenCheck, onlyManager, (req, res) => {
    const restaurant = dataBase.prepare('SELECT restaurantName FROM restaurants WHERE id = ?').get(req.user.restaurantId);

    if (!restaurant) {
        return res.status(400).json({ error: 'No restaurant found' });
    }

    const newCode = inviteCodeCreator(restaurant.restaurantName);
    dataBase.prepare('UPDATE restaurants SET inviteCode = ? WHERE id = ?').run(newCode, req.user.restaurantId);

    res.json({ inviteCode: newCode });
});

// the name of the logged in household, number of people and reminder setting
app.get('/api/myHousehold', tokenCheck, onlyHousehold, (req, res) => {
    const household = dataBase.prepare(
        'SELECT householdName, householdPeople, useByReminder, IFNULL(reminderSettings.daysBefore, 2) AS reminderDays FROM households LEFT JOIN reminderSettings ON reminderSettings.userId = households.userId WHERE households.userId = ?'
    ).get(req.user.id);

    if (!household) {
        return res.status(400).json({ error: 'No household found'});
    }

    res.json(household);
});


// changes the household name, people and the use-by reminder from Settings
app.put('/api/myHousehold', tokenCheck, onlyHousehold, (req, res) => {
    const { householdName, householdPeople, useByReminder } = req.body;
    // older pages do not send the days, so keep 2 then
    const reminderDays = req.body.reminderDays === undefined ? 2 : Number(req.body.reminderDays);

    if (!householdName || !householdName.trim()) {
        return res.status(400).json({ error: 'Please enter the name of your household' });
    }

    if (householdName.trim().length > 60) {
        return res.status(400).json({ error: 'Household name must be 60 characters or less' });
    }

    const people = Number(householdPeople);
    if (!Number.isInteger(people) || people < 1 || people > 5) {
        return res.status(400).json({ error: 'Please choose how many people live in your household' });
    }

    if (![1, 2, 3].includes(reminderDays)) {
        return res.status(400).json({ error: 'Please pick 1, 2 or 3 days before.' });
    }

    dataBase.prepare(
        'UPDATE households SET householdName = ?, householdPeople = ?, useByReminder = ? WHERE userId = ?'
    ).run(householdName.trim(), people, useByReminder ? 1 : 0, req.user.id);

    dataBase.prepare(
        'INSERT INTO reminderSettings (daysBefore, userId) VALUES (?,?) ON CONFLICT(userId) DO UPDATE SET daysBefore = excluded.daysBefore'
    ).run(reminderDays, req.user.id);

    res.json({ householdName: householdName.trim(), householdPeople: people, useByReminder: useByReminder ? 1 : 0, reminderDays });
});

//WASTE LESS GOAL
// the goal is a percent less than a usual week, a usual week is the average of the last 4 full weeks
app.get('/api/houseGoal', tokenCheck, onlyHousehold, (req, res) => {
    const goal = dataBase.prepare('SELECT goalPercent FROM houseGoals WHERE userId = ?').get(req.user.id);

    // monday of this week, like 2026-11-30
    const thisWeek = dataBase.prepare("SELECT date('now', '-6 days', 'weekday 1') AS monday").get().monday;
    const fourWeeksBefore = dataBase.prepare("SELECT date(?, '-28 days') AS monday").get(thisWeek).monday;

    const usual = dataBase.prepare(
        'SELECT IFNULL(SUM(foodQuantity * unitPrice), 0) / 4 AS cost FROM houseWasteRecords WHERE userId = ? AND wasteDate >= ? AND wasteDate < ?'
    ).get(req.user.id, fourWeeksBefore, thisWeek).cost;

    const soFar = dataBase.prepare(
        'SELECT IFNULL(SUM(foodQuantity * unitPrice), 0) AS cost FROM houseWasteRecords WHERE userId = ? AND wasteDate >= ?'
    ).get(req.user.id, thisWeek).cost;

    res.json({
        goalPercent: goal ? goal.goalPercent : null,
        usualWeek: Math.round(usual * 100) / 100,
        thisWeek: Math.round(soFar * 100) / 100,
        weekStart: thisWeek,
    });
});

// only the three choices from the design
app.put('/api/houseGoal', tokenCheck, onlyHousehold, (req, res) => {
    const goalPercent = Number(req.body.goalPercent);

    if (![10, 25, 50].includes(goalPercent)) {
        return res.status(400).json({ error: 'Please pick 10%, 25% or 50%.' });
    }

    dataBase.prepare(
        'INSERT INTO houseGoals (goalPercent, userId) VALUES (?,?) ON CONFLICT(userId) DO UPDATE SET goalPercent = excluded.goalPercent'
    ).run(goalPercent, req.user.id);

    res.json({ goalPercent });
});

//WEEKLY SUMMARY
// last week compared with a usual week (the 4 weeks before it), the food that cost the most
// and how many weeks in a row the waste was at or under the goal
app.get('/api/weeklySummary', tokenCheck, (req, res) => {
    let table, owner, ownerId, goalRow;
    if (req.user.userRole === 'household') {
        table = 'houseWasteRecords';
        owner = 'userId';
        ownerId = req.user.id;
        goalRow = dataBase.prepare('SELECT goalPercent FROM houseGoals WHERE userId = ?').get(ownerId);
    } else if (req.user.userRole === 'manager') {
        table = 'wasteRecords';
        owner = 'restaurantId';
        ownerId = req.user.restaurantId;
        goalRow = dataBase.prepare('SELECT goalPercent FROM teamGoals WHERE restaurantId = ?').get(ownerId);
    } else {
        return res.status(403).json({ error: 'this feature is only for households and managers.' });
    }

    const goalPercent = goalRow ? goalRow.goalPercent : null;
    const thisMonday = dataBase.prepare("SELECT date('now', '-6 days', 'weekday 1') AS monday").get().monday;
    const mondayBefore = (monday, weeks) => dataBase.prepare('SELECT date(?, ?) AS monday').get(monday, `-${weeks * 7} days`).monday;

    // the cost of every week for the last 13 weeks, a week with nothing is 0
    const start = mondayBefore(thisMonday, 13);
    const rows = dataBase.prepare(
        `SELECT date(wasteDate, '-6 days', 'weekday 1') AS week, SUM(foodQuantity * unitPrice) AS cost, COUNT(*) AS records FROM ${table} WHERE ${owner} = ? AND wasteDate >= ? AND wasteDate < ? GROUP BY week`
    ).all(ownerId, start, thisMonday);
    const weekCost = (monday) => (rows.find((row) => row.week === monday) || { cost: 0 }).cost;
    const usualBefore = (monday) => [1, 2, 3, 4].reduce((sum, back) => sum + weekCost(mondayBefore(monday, back)), 0) / 4;

    const lastMonday = mondayBefore(thisMonday, 1);
    const lastWeek = weekCost(lastMonday);
    const usualWeek = usualBefore(lastMonday);
    const lastRow = rows.find((row) => row.week === lastMonday);

    const top = dataBase.prepare(
        `SELECT foodItem, SUM(foodQuantity * unitPrice) AS cost FROM ${table} WHERE ${owner} = ? AND wasteDate >= ? AND wasteDate < ? GROUP BY foodItem COLLATE NOCASE ORDER BY cost DESC LIMIT 1`
    ).get(ownerId, lastMonday, thisMonday);

    // counts back from last week while each week was at or under its target
    let streak = 0;
    for (let back = 1; back <= 8; back++) {
        const monday = mondayBefore(thisMonday, back);
        const usual = usualBefore(monday);
        if (usual <= 0) break;
        if (weekCost(monday) > usual * (1 - (goalPercent || 0) / 100)) break;
        streak = streak + 1;
    }

    const round = (amount) => Math.round(amount * 100) / 100;
    res.json({
        weekStart: lastMonday,
        lastWeek: round(lastWeek),
        usualWeek: round(usualWeek),
        records: lastRow ? lastRow.records : 0,
        topFood: top ? { foodItem: top.foodItem, cost: round(top.cost) } : null,
        goalPercent,
        metGoal: usualWeek > 0 ? lastWeek <= usualWeek * (1 - (goalPercent || 0) / 100) : null,
        streak,
        hasData: rows.length > 0,
    });
});

//GETTING STARTED
// the tips and checklist this person has already closed
app.get('/api/tips', tokenCheck, (req, res) => {
    const seen = dataBase.prepare('SELECT tip FROM seenTips WHERE userId = ?').all(req.user.id);
    res.json(seen.map((row) => row.tip));
});

// closing a tip, or "all" when they skip every tip
app.post('/api/tips', tokenCheck, (req, res) => {
    const tip = typeof req.body.tip === 'string' ? req.body.tip.trim() : '';

    if (!/^[a-z0-9-]{1,40}$/.test(tip)) {
        return res.status(400).json({ error: 'Not a tip.' });
    }

    dataBase.prepare('INSERT OR IGNORE INTO seenTips (tip, userId) VALUES (?,?)').run(tip, req.user.id);
    res.json({ tip });
});

// Replay tips in Help, everything shows again
app.delete('/api/tips', tokenCheck, (req, res) => {
    dataBase.prepare('DELETE FROM seenTips WHERE userId = ?').run(req.user.id);
    res.json({ message: 'Tips will show again.' });
});

//ACCOUNT
// the name and email of whoever is logged in, for the Settings page
app.get('/api/me', tokenCheck, (req, res) => {
    const user = dataBase.prepare('SELECT userName, userEmail, userRole FROM users WHERE id = ?').get(req.user.id);

    if (!user) {
        return res.status(404).json({ error: 'Account not found.' });
    }

    res.json(user);
});

// changes your name, the email stays the same because it is how you log in
app.put('/api/me', tokenCheck, (req, res) => {
    const userName = typeof req.body.userName === 'string' ? req.body.userName.trim() : '';

    if (!userName) {
        return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (userName.length > 60) {
        return res.status(400).json({ error: 'Name must be 60 characters or less.' });
    }

    dataBase.prepare('UPDATE users SET userName = ? WHERE id = ?').run(userName, req.user.id);
    res.json({ userName });
});

// changes the password, you need the old one first
app.put('/api/me/password', tokenCheck, (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = dataBase.prepare('SELECT hashPassword FROM users WHERE id = ?').get(req.user.id);

    if (!user || !currentPassword || !bcrypt.compareSync(currentPassword, user.hashPassword)) {
        return res.status(400).json({ error: 'Your current password is wrong.' });
    }

    if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be atleast 8 characters.' });
    }

    dataBase.prepare('UPDATE users SET hashPassword = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
    res.json({ message: 'Password changed.' });
});

// deletes your account, what happens depends on the type of account
// household: all of its food and waste goes
// staff: the account goes but the waste they recorded stays for the manager, under "Former staff"
// manager: the whole restaurant goes, with its records and the staff accounts
app.delete('/api/me', tokenCheck, (req, res) => {
    const user = dataBase.prepare('SELECT hashPassword FROM users WHERE id = ?').get(req.user.id);

    if (!user || !req.body.password || !bcrypt.compareSync(req.body.password, user.hashPassword)) {
        return res.status(400).json({ error: 'Your password is wrong.' });
    }

    const id = req.user.id;

    if (req.user.userRole === 'staff') {
        // a random password nobody knows, so the old account can never be logged into
        const lockedPassword = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
        dataBase.prepare('DELETE FROM passwordResets WHERE userId = ?').run(id);
        dataBase.prepare('DELETE FROM seenTips WHERE userId = ?').run(id);
        dataBase.prepare(
            "UPDATE users SET userName = 'Former staff', userEmail = ?, hashPassword = ?, restaurantId = NULL, workArea = NULL WHERE id = ?"
        ).run(`deleted-${id}@cashcrumb.invalid`, lockedPassword, id);
        return res.json({ message: 'Account deleted.' });
    }

    if (req.user.userRole === 'manager') {
        const restaurantId = req.user.restaurantId;
        dataBase.prepare('DELETE FROM wasteRecords WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM foodPurchases WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM foodItems WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM teamGoals WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM restaurantMenus WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM passwordResets WHERE userId IN (SELECT id FROM users WHERE restaurantId = ?)').run(restaurantId);
        dataBase.prepare('DELETE FROM seenTips WHERE userId IN (SELECT id FROM users WHERE restaurantId = ?)').run(restaurantId);
        dataBase.prepare('DELETE FROM users WHERE restaurantId = ?').run(restaurantId);
        dataBase.prepare('DELETE FROM restaurants WHERE id = ?').run(restaurantId);
        return res.json({ message: 'Account deleted.' });
    }

    dataBase.prepare('DELETE FROM houseWasteNotes WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM houseWastePacks WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM frozenPacks WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM houseWasteRecords WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM reminderSettings WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM passwordResets WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM seenTips WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM houseFoodPurchases WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM houseFoodItems WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM houseGoals WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM households WHERE userId = ?').run(id);
    dataBase.prepare('DELETE FROM users WHERE id = ?').run(id);

    res.json({ message: 'Account deleted.' });
});

//RECIPE ASSISTANT
// households and managers only, staff don't have the assistant
function onlyHouseholdOrManager(req, res, next) {
    if (req.user.userRole !== 'household' && req.user.userRole !== 'manager') {
        return res.status(403).json({ error: 'the recipe assistant is only for households and managers.'});
    }
    next();
}

// the first message in the chat
app.get('/api/recipes/start', tokenCheck, onlyHouseholdOrManager, (req, res) => {
    const food = foodInStock(req.user);

    // the name in the token is old if it was changed in Settings, so get it again
    const saved = dataBase.prepare('SELECT userName FROM users WHERE id = ?').get(req.user.id);
    const user = { ...req.user, userName: saved ? saved.userName : req.user.userName };

    res.json({
        message: startMessage(user, food),
        food: food.map((item) => item.foodItem),
    });
});

// stops one account using up all our free AI requests
const recentAsks = new Map();

// sends what the user asked plus the food they have to the AI
app.post('/api/recipes', tokenCheck, onlyHouseholdOrManager, async (req, res) => {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

    if (!message) {
        return res.status(400).json({ error: 'Add at least one food item or ask for a recipe.'});
    }
    if (message.length > 300) {
        return res.status(400).json({ error: 'Please keep your message under 300 characters.'});
    }

    const now = Date.now();
    const asks = (recentAsks.get(req.user.id) || []).filter((time) => now - time < 60000);
    if (asks.length >= 10) {
        return res.status(429).json({ error: 'Too many requests, please wait a minute and try again.'});
    }
    asks.push(now);
    recentAsks.set(req.user.id, asks);

    const food = foodInStock(req.user);
    if (food.length === 0) {
        return res.status(400).json({ error: 'Add at least one food item first.'});
    }

    try {
        const ideas = await suggestRecipes(req.user, message, food);
        res.json(ideas);
    } catch (error) {
        console.error('recipe assistant:', error.message);
        res.status(503).json({ error: "Recipe ideas aren't available right now, please try again."});
    }
});


// wrong log in tries for each email, kept in memory so a restart clears them
const failedLogins = new Map();

// FORGOT PASSWORD
// makes a link that works once and runs out after 30 minutes
// the answer is the same if the email is not used, so people can not check which emails have accounts
app.post('/api/forgotPassword', (req, res) => {
    const userEmail = String(req.body.userEmail || '').trim();

    if (!userEmail) {
        return res.status(400).json({ error: 'Please enter your email address.' });
    }

    const answer = { message: 'If there is an account with that email, a reset link has been sent. It works once and runs out in 30 minutes.' };
    const user = dataBase.prepare('SELECT id FROM users WHERE userEmail = ?').get(userEmail);

    if (user) {
        const code = crypto.randomBytes(32).toString('hex');
        const codeHash = crypto.createHash('sha256').update(code).digest('hex');

        // asking again stops the older links working
        dataBase.prepare('UPDATE passwordResets SET used = 1 WHERE userId = ? AND used = 0').run(user.id);
        dataBase.prepare('INSERT INTO passwordResets (tokenHash, expiresAt, userId) VALUES (?,?,?)').run(codeHash, Date.now() + 30 * 60000, user.id);

        const link = `${process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173'}/reset-password?code=${code}`;

        // we have no email service yet, so the link is printed in the backend terminal instead
        console.log(`Password reset link for ${userEmail}: ${link}`);

        // for the demo the link can be shown on the page, leave this off for real users
        if (process.env.SHOW_RESET_LINK === 'true') {
            answer.resetLink = link;
        }
    }

    res.json(answer);
});

// sets the new password from the reset link
app.post('/api/resetPassword', (req, res) => {
    const { code, newPassword } = req.body;

    if (!code) {
        return res.status(400).json({ error: 'This reset link is not valid.' });
    }

    if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be atleast 8 characters.' });
    }

    const codeHash = crypto.createHash('sha256').update(String(code)).digest('hex');
    const reset = dataBase.prepare('SELECT id, userId, expiresAt, used FROM passwordResets WHERE tokenHash = ?').get(codeHash);

    if (!reset || reset.used === 1 || reset.expiresAt < Date.now()) {
        return res.status(400).json({ error: 'This reset link has run out or was already used. Please ask for a new one.' });
    }

    dataBase.prepare('UPDATE users SET hashPassword = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), reset.userId);
    dataBase.prepare('UPDATE passwordResets SET used = 1 WHERE id = ?').run(reset.id);

    // a new password also clears any lock from wrong tries
    const user = dataBase.prepare('SELECT userEmail FROM users WHERE id = ?').get(reset.userId);
    if (user) failedLogins.delete(user.userEmail.toLowerCase());

    res.json({ message: 'Password changed, you can log in now.' });
});

//LOGIN
// checks the email and password and if they are right, sends back a token
// the frontend saves it and sends it with every request after this
app.post('/api/login', (req,res) =>{
    const {userEmail, userPassword} = req.body;

    if (!userEmail || !userPassword) {
        return res.status(400).json({ error: 'Please enter your email and password'});
    }

    // after 5 wrong tries the email is locked for 15 minutes so passwords can not be guessed
    const emailKey = String(userEmail).trim().toLowerCase();
    const tries = failedLogins.get(emailKey);
    if (tries && tries.lockedUntil > Date.now()) {
        const minutes = Math.ceil((tries.lockedUntil - Date.now()) / 60000);
        return res.status(429).json({ error: `Too many wrong tries. Please wait ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} and try again.` });
    }

    const user = dataBase.prepare('SELECT * FROM users WHERE userEmail = ?').get(userEmail)

    // the same message for a wrong email or a wrong password so people cannot guess which emails exist
    if (!user || !bcrypt.compareSync(userPassword, user.hashPassword)){
        // a lock that has run out starts the count again
        let count = tries && !tries.lockedUntil ? tries.count : 0;
        count = count + 1;
        failedLogins.set(emailKey, { count, lockedUntil: count >= 5 ? Date.now() + 15 * 60000 : 0 });
        return res.status(401).json({error: "email or password is incorrect"});
    }

    // right password, so start counting again
    failedLogins.delete(emailKey);

    // staff the manager removed have no restaurant any more
    if (user.userRole === 'staff' && !user.restaurantId) {
        return res.status(403).json({ error: 'You are no longer part of a restaurant. Ask your manager for a new invite link, then sign up with it using this same email and password.' });
    }

    //puts restaurant name and currency on top bar
    let restaurant = null;
    if (user.restaurantId) {
        restaurant = dataBase.prepare('SELECT restaurantName, currency FROM restaurants WHERE id = ?').get(user.restaurantId);
    }

    // the token holds who you are and your role, and is signed with our secret
    // it stops working after 8 hours and then you have to log in again
    const token = jwt.sign(
        { id :user.id, userName: user.userName, userRole: user.userRole, restaurantId: user.restaurantId},
        secretToken,
        { expiresIn: '8h'}
    );

    res.json({ token, userName: user.userName, userRole: user.userRole, restaurantId: user.restaurantId, workArea: user.workArea, restaurantName: restaurant ? restaurant.restaurantName : null, currency: restaurant ? restaurant.currency : null });

});

// when hosted the app pages are built into frontend/dist and this server sends them too
// so the whole app is on one link, on a laptop the folder is not there and vite does it
const builtApp = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
if (existsSync(builtApp)) {
    app.use(express.static(builtApp));
    // any page that is not an api call gets the app, react then shows the right page
    app.get(/^\/(?!api\/).*/, (req, res) => {
        res.sendFile('index.html', { root: builtApp });
    });
}

// the host picks the port, on a laptop it is 3001
const port = process.env.PORT || 3001;
app.listen(port, () => {
    console.log(`Server running on port ${port}`);

    // the free host wipes the database when it restarts, so it makes the demo accounts again each time
    if (process.env.DEMO_SEED_ON_START === 'true') {
        spawn(process.execPath, ['seedDemo.js'], { stdio: 'inherit', env: process.env });
    }
});
