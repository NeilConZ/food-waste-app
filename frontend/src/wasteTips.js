// "buy less" tips worked out from the records the app already has
// it looks at the last 4 weeks, finds food thrown away again and again and why,
// then gives one plain tip for each, the worst first

// the date 28 days ago, like 2026-11-17
function fourWeeksAgo() {
    const date = new Date();
    date.setDate(date.getDate() - 28);
    return date.toISOString().slice(0, 10);
}

// adds up each food: how many times, how much, the cost and the reason given most
function groupByFood(records) {
    const start = fourWeeksAgo();
    const foods = {};
    for (const record of records.filter((r) => r.wasteDate >= start)) {
        const key = record.foodItem.toLowerCase();
        if (!foods[key]) foods[key] = { name: record.foodItem, unit: record.foodUnit, times: 0, amount: 0, cost: 0, reasons: {} };
        const food = foods[key];
        food.times += 1;
        food.amount += record.foodQuantity;
        food.cost += record.foodQuantity * record.unitPrice;
        food.reasons[record.wasteReason] = (food.reasons[record.wasteReason] || 0) + 1;
    }
    return Object.values(foods).map((food) => ({
        ...food,
        reason: Object.entries(food.reasons).sort((a, b) => b[1] - a[1])[0][0],
    }));
}

// a nice amount for the tip, like "about 6 buns" or "about 0.4 kg"
function aboutAmount(amount, unit) {
    if (unit === "kg") return `about ${(Math.round(amount * 10) / 10).toString()} kg`;
    if (unit === "g") return `about ${Math.round(amount / 50) * 50} g`;
    return `about ${Math.max(1, Math.round(amount))} ${unit === "servings" ? "servings" : ""}`.trim();
}

// household tips, one food per tip, only food wasted at least twice
export function householdTips(records) {
    const tips = {
        "Forgot about it": (f) => `${f.name}: forgotten ${f.times} times in 4 weeks. Keep it at the front of the fridge, or buy a smaller pack.`,
        "Cooked too much": (f) => `${f.name}: cooked too much ${f.times} times. Try cooking ${aboutAmount(f.amount / f.times, f.unit)} less, or freeze the leftovers for another day.`,
        "Spoiled": (f) => `${f.name}: went off ${f.times} times. Buy smaller amounts more often, or freeze half when you get home.`,
        "Expired": (f) => `${f.name}: went past its date ${f.times} times. Freeze it before the date, or set reminders to 3 days before in Settings.`,
    };
    return groupByFood(records)
        .filter((food) => food.times >= 2)
        .sort((a, b) => b.cost - a.cost)
        .slice(0, 3)
        .map((food) => ({ food: food.name, cost: food.cost, text: (tips[food.reason] || tips.Spoiled)(food) }));
}

// restaurant tips for the manager, overproduction gives a number to prep less by
export function restaurantTips(records) {
    const tips = {
        "Overproduction": (f) => `${f.name}: ${aboutAmount(f.amount / 4, f.unit)} a week is thrown away from making too much. Try prepping that much less, and make more only when it runs low.`,
        "Customer leftovers": (f) => `${f.name} keeps coming back on plates (${f.times} times). Try a smaller portion, or offer it as a side people can ask for.`,
        "Spoiled": (f) => `${f.name}: went off ${f.times} times. Order smaller amounts more often and use first in, first out.`,
        "Expired": (f) => `${f.name}: went past its date ${f.times} times. Order less of it, and put new deliveries behind the old stock.`,
        "Preparation waste": (f) => `${f.name}: a lot of trimmings (${f.times} times). Use them in stocks, sauces or staff meals.`,
        "Incorrect order": (f) => `${f.name}: ${f.times} wrong orders. Read orders back to customers and check tickets before cooking.`,
    };
    return groupByFood(records)
        .filter((food) => food.times >= 2)
        .sort((a, b) => b.cost - a.cost)
        .slice(0, 3)
        .map((food) => ({ food: food.name, cost: food.cost, text: (tips[food.reason] || tips.Spoiled)(food) }));
}

// IMPACT
// WRAP (the UK food waste charity) counts 420 g of food as one meal
// and says the average person in the UK wastes 95 kg of food a year at home (2021/22)
export const gramsPerMeal = 420;
export const ukKgPerPersonWeek = 95 / 52;

// kilos of food that were weighed, food counted in items can not be turned into meals
export function weighedKg(records) {
    return records.reduce((total, record) => {
        if (record.foodUnit === "kg") return total + record.foodQuantity;
        if (record.foodUnit === "g") return total + record.foodQuantity / 1000;
        return total;
    }, 0);
}
