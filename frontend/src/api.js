// where the backend is, on your laptop it is localhost:3001
// the hosted version sets VITE_API_URL to the online backend
export const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

// every request to a protected route uses this
// it adds the saved login token so the backend knows who is asking
export function authorizationHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,    
    };
}

//formats the currenct value to look like a balance
export function moneyFormat(amount) {
    const currency = localStorage.getItem("currency") || "GBP";
    return new Intl.NumberFormat("en-GB", {style: "currency", currency: currency}).format(amount);
}

// turns 2026-11-14 into "14 Nov" for the record lists
export function shortDate(date) {
    const parsed = new Date(date);
    if (isNaN(parsed)) return date;
    return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// how many days until the date on the pack, 0 means today and below 0 means it has passed
export function daysLeft(packDate) {
    const today = new Date().toISOString().slice(0, 10);
    return Math.round((new Date(packDate) - new Date(today)) / (24 * 60 * 60 * 1000));
}

// the date line for a pack, like "Use-by Tue 17 Nov" or "Use-by today"
export function packDateText(food) {
    if (daysLeft(food.useByDate) === 0) return `${food.dateType} today`;
    const date = new Date(food.useByDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    return `${food.dateType} ${date}`;
}

// the tag for a pack of food, from its date and if it is a use-by or best-before date
export function foodStatus(food) {
    const days = daysLeft(food.useByDate);

    // icon is the name of the icon StatusTag shows, like in the design
    // tip is the longer explanation you see when you hover the tag
    const date = food.useByDate ? new Date(food.useByDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "";
    if (days < 0 && food.dateType === "Use-by") {
        return { text: "Past use-by · don't eat", tagClass: "stock-tag-red stock-tag-border", soon: true, icon: "alert",
            tip: `The use-by date was ${date}. Use-by is about safety, so don't eat it. Record it as waste.` };
    }
    if (days < 0) {
        return { text: "Past best-before · check it", tagClass: "stock-tag-grey", soon: true, icon: "info",
            tip: `The best-before date was ${date}. Best-before is about quality, so check it looks and smells fine before eating.` };
    }
    if (days === 0) {
        return { text: food.dateType === "Use-by" ? "Use by today" : "Best before today", tagClass: "stock-tag-amber stock-tag-border", soon: true, icon: "warning",
            tip: food.dateType === "Use-by" ? "Eat it today, or freeze it if the pack says you can." : "Best before today. It is about quality, so it should still be fine for a while." };
    }
    if (days <= 2) {
        return { text: `${days} ${days === 1 ? "day" : "days"} left`, tagClass: "stock-tag-amber", soon: true, icon: "clock",
            tip: `${food.dateType} ${date}. Plan to eat this soon.` };
    }
    return { text: "In date", tagClass: "stock-tag-green", soon: false, icon: "check",
        tip: `${food.dateType} ${date}, ${days} days away. Nothing to worry about yet.` };
}

// how much food there is, written the right way, like 1 item, 6 items, 1 serving or 200 g
export function amountText(amount, unit) {
    if (unit === "items" || unit === "servings") {
        // slice takes the last letter off, so items becomes item
        const word = amount === 1 ? unit.slice(0, -1) : unit;
        return `${amount} ${word}`;
    }
    return `${amount} ${unit}`;
}

// the same categories as the backend and Mouad's design, used by Add food and Edit
export const categories = ["Fruit & veg", "Dairy & eggs", "Meat & fish", "Bakery", "Cupboard", "Frozen", "Leftovers & ready meals", "Drinks"];

// price for one unit, like "£5.83/kg" or "£0.75/item"
// food bought in grams shows the price per kg, because a price per gram rounds to £0.01
export function unitPriceText(totalPrice, quantity, unit) {
    if (unit === "g") return `${moneyFormat((totalPrice / quantity) * 1000)}/kg`;
    const names = { kg: "kg", items: "item", servings: "serving" };
    return `${moneyFormat(totalPrice / quantity)}/${names[unit] || unit}`;
}

// what each waste reason means, the same words as the Guidance page, shown when you hover a reason
export const reasonMeanings = {
    "Preparation waste": "Peel, trim and bones from getting food ready",
    "Spoiled": "Went off before its date",
    "Expired": "Past its use-by date",
    "Incorrect order": "Wrong order or sent back",
    "Overproduction": "Made too much",
    "Customer leftovers": "Left on plates",
    "Forgot about it": "It was at the back of the fridge or cupboard",
    "Cooked too much": "Made more than you could eat",
};

// the household waste reasons from the design, the same list as the backend
export const houseReasons = ["Forgot about it", "Cooked too much", "Spoiled", "Expired"];

// the tag for food in a recipe, like "Use by today", "2 days left" or "6 days left"
// null days means we do not know the date, so it just shows it is in My Food
export function recipeTag(daysLeft) {
    if (daysLeft === 0) return { text: "Use by today", soon: true };
    if (daysLeft === 1 || daysLeft === 2) return { text: `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`, soon: true };
    // food that is not close to its date still says how long it has
    if (daysLeft > 2) return { text: `${daysLeft} days left`, soon: false };
    return { text: "In My Food", soon: false };
}