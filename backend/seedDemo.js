// makes the demo accounts with dummy data, so everyone in the team can show the app
// start the backend first (npm start), then in another terminal: npm run demo
// running it again deletes the old demo accounts and makes them again with fresh dates

const api = `http://localhost:${process.env.PORT || 3001}/api/`;

// the same logins on every laptop, they are only in your own local database
const password = 'CashCrumbDemo1';
const accounts = {
    household: 'demo.household@cashcrumb.app',
    manager: 'demo.manager@cashcrumb.app',
    staff: 'demo.staff@cashcrumb.app',
};

async function call(path, method = 'GET', body = null, token = null) {
    const result = await fetch(api + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await result.json().catch(() => null);
    return { ok: result.ok, data };
}

async function logIn(email) {
    const result = await call('login', 'POST', { userEmail: email, userPassword: password });
    return result.ok ? result.data.token : null;
}

// a date a number of days from today, like 2026-12-15
function day(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
}

// stops with a clear message if something did not save
async function mustWork(path, method, body, token) {
    const result = await call(path, method, body, token);
    if (!result.ok) {
        console.error(`Could not save ${path}:`, result.data && result.data.error);
        process.exit(1);
    }
    return result.data;
}

// check the backend is on
const health = await call('health').catch(() => null);
if (!health || !health.ok) {
    console.error('The backend is not running. Start it with npm start, then run npm run demo again.');
    process.exit(1);
}

// delete the old demo accounts first, the manager goes first because it also removes the staff
for (const email of [accounts.manager, accounts.staff, accounts.household]) {
    const token = await logIn(email);
    if (token) await call('me', 'DELETE', { password }, token);
}

// HOUSEHOLD
await mustWork('signup', 'POST', {
    userName: 'Demo Household', userEmail: accounts.household, userPassword: password,
    accountType: 'household', householdName: 'Demo home', householdPeople: 2, useByDateReminder: true,
});
const house = await logIn(accounts.household);

// food bought 5 weeks ago, so there is waste history for the charts and the goal
const oldFood = [
    ['Milk', 6, 'items', 7.2, 'Dairy & eggs'],
    ['Bread', 5, 'items', 6.0, 'Bakery'],
    ['Spinach', 1.5, 'kg', 6.0, 'Fruit & veg'],
    ['Chicken breast', 2, 'kg', 14.0, 'Meat & fish'],
    ['Bananas', 12, 'items', 2.4, 'Fruit & veg'],
    ['Rice', 2, 'kg', 3.0, 'Cupboard'],
];
for (const [foodItem, foodQuantity, foodUnit, totalPrice, category] of oldFood) {
    await mustWork('housePurchases', 'POST', { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate: day(-36), useByDate: day(24), dateType: 'Best-before', category }, house);
}

const houseWaste = [
    [-34, 'Bread', 1, 'items', 'Forgot about it'],
    [-31, 'Spinach', 0.3, 'kg', 'Spoiled'],
    [-29, 'Milk', 1, 'items', 'Expired'],
    [-26, 'Chicken breast', 0.4, 'kg', 'Cooked too much'],
    [-23, 'Bananas', 3, 'items', 'Spoiled'],
    [-20, 'Bread', 1, 'items', 'Forgot about it'],
    [-17, 'Spinach', 0.25, 'kg', 'Spoiled'],
    [-15, 'Rice', 0.3, 'kg', 'Cooked too much'],
    [-12, 'Milk', 1, 'items', 'Expired'],
    [-10, 'Bananas', 2, 'items', 'Forgot about it'],
    [-8, 'Chicken breast', 0.3, 'kg', 'Cooked too much'],
    [-3, 'Bread', 1, 'items', 'Forgot about it', 'Found it at the back of the cupboard'],
    [-1, 'Spinach', 0.15, 'kg', 'Spoiled'],
];
for (const [days, foodItem, foodQuantity, wasteUnit, wasteReason, note] of houseWaste) {
    await mustWork('houseWaste', 'POST', { foodItem, foodQuantity, wasteUnit, wasteReason, wasteDate: day(days), note }, house);
}

// the rest of the older food was eaten, so it is marked as used up
const oldPacks = await mustWork('housePurchases', 'GET', null, house);
for (const pack of oldPacks.filter((p) => p.quantityLeft > 0)) {
    await mustWork(`housePurchases/${pack.id}/quantityLeft`, 'PUT', { quantityLeft: 0 }, house);
}

// food bought yesterday with dates coming up, for Use soon, the bell and the recipe assistant
const newFood = [
    ['Yoghurt', 4, 'items', 2.8, 'Dairy & eggs', 0, 'Use-by'],
    ['Salmon fillets', 2, 'items', 6.5, 'Meat & fish', 1, 'Use-by'],
    ['Fresh spinach', 0.2, 'kg', 1.6, 'Fruit & veg', 2, 'Use-by'],
    ['Mushrooms', 0.25, 'kg', 1.2, 'Fruit & veg', 3, 'Best-before'],
    ['Eggs', 6, 'items', 2.1, 'Dairy & eggs', 9, 'Best-before'],
    ['Cheddar', 0.4, 'kg', 3.5, 'Dairy & eggs', 14, 'Best-before'],
];
for (const [foodItem, foodQuantity, foodUnit, totalPrice, category, days, dateType] of newFood) {
    await mustWork('housePurchases', 'POST', { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate: day(-1), useByDate: day(days), dateType, category }, house);
}
await mustWork('houseGoal', 'PUT', { goalPercent: 25 }, house);

// one food already in the freezer, so the Frozen tag shows
const packs = await mustWork('housePurchases', 'GET', null, house);
const cheddar = packs.find((pack) => pack.foodItem === 'Cheddar');
if (cheddar) await mustWork(`housePurchases/${cheddar.id}/freeze`, 'PUT', { frozen: true }, house);

// RESTAURANT
const restaurant = await mustWork('signup', 'POST', {
    userName: 'Demo Manager', userEmail: accounts.manager, userPassword: password,
    accountType: 'restaurant', userRole: 'manager', restaurantName: 'Demo Kitchen', restaurantType: 'Casual dining', currency: 'GBP',
});
await mustWork('signup', 'POST', {
    userName: 'Demo Staff', userEmail: accounts.staff, userPassword: password,
    accountType: 'restaurant', userRole: 'staff', inviteCode: restaurant.inviteCode, workArea: 'Kitchen',
});
const manager = await logIn(accounts.manager);
const staff = await logIn(accounts.staff);

const purchases = [
    ['Burger buns', 120, 'items', 36],
    ['Beef patties', 25, 'kg', 210],
    ['Lettuce', 8, 'kg', 24],
    ['Tomatoes', 10, 'kg', 28],
    ['Chips', 40, 'kg', 60],
    ['Milk', 30, 'items', 33],
];
for (const [foodItem, foodQuantity, foodUnit, totalPrice] of purchases) {
    await mustWork('purchases', 'POST', { foodItem, foodQuantity, foodUnit, totalPrice, purchaseDate: day(-36) }, manager);
}

const restaurantWaste = [
    [-35, 'Burger buns', 8, 'items', 'Overproduction'],
    [-33, 'Lettuce', 0.8, 'kg', 'Spoiled'],
    [-31, 'Chips', 3, 'kg', 'Customer leftovers'],
    [-29, 'Beef patties', 1.2, 'kg', 'Incorrect order'],
    [-27, 'Tomatoes', 1, 'kg', 'Preparation waste'],
    [-25, 'Burger buns', 6, 'items', 'Overproduction'],
    [-22, 'Chips', 2.5, 'kg', 'Customer leftovers'],
    [-20, 'Lettuce', 0.6, 'kg', 'Spoiled'],
    [-18, 'Beef patties', 0.9, 'kg', 'Expired'],
    [-15, 'Milk', 3, 'items', 'Expired'],
    [-13, 'Burger buns', 7, 'items', 'Overproduction'],
    [-11, 'Tomatoes', 0.8, 'kg', 'Preparation waste'],
    [-9, 'Chips', 2, 'kg', 'Customer leftovers'],
    [-6, 'Beef patties', 0.8, 'kg', 'Incorrect order'],
    [-4, 'Burger buns', 5, 'items', 'Overproduction'],
    [-2, 'Lettuce', 0.4, 'kg', 'Spoiled'],
    [-1, 'Chips', 1.5, 'kg', 'Customer leftovers'],
    [0, 'Tomatoes', 0.5, 'kg', 'Preparation waste'],
];
// most records are from the staff account, some from the manager
for (const [index, [days, foodItem, foodQuantity, wasteUnit, wasteReason]] of restaurantWaste.entries()) {
    await mustWork('waste', 'POST', { foodItem, foodQuantity, wasteUnit, wasteReason, wasteDate: day(days) }, index % 3 === 0 ? manager : staff);
}
await mustWork('teamGoal', 'PUT', { goalPercent: 10 }, manager);
await mustWork('myRestaurant', 'PUT', { restaurantName: 'Demo Kitchen', restaurantType: 'Casual dining', currency: 'GBP', menu: 'Burgers, fries and milkshakes' }, manager);

console.log('Demo accounts are ready, the password for all three is ' + password);
console.log('  Household: ' + accounts.household);
console.log('  Manager:   ' + accounts.manager);
console.log('  Staff:     ' + accounts.staff);
