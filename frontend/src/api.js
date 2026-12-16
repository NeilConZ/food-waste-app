// where the backend is, on your laptop it is localhost:3001
// the hosted version sets VITE_API_URL to the online backend
// on the laptop the server is on 3001, when hosted the same site sends the app and the api
export const apiUrl = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3001" : "");

// every request to a protected route uses this
// it adds the saved login token so the backend knows who is asking
export function authorizationHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,    
    };
}

// writes an amount as money, like £4.50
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

// a date on this computer's own clock, like 2026-12-16
// 0 is today, -1 is yesterday and 1 is tomorrow
// it uses this computer's own date, not the server's
export function localDay(days = 0) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

// rounds an amount to 3 decimal places, so 0.1 + 0.2 shows as 0.3 and not 0.30000000000000004
export function roundAmount(amount) {
    return Math.round(Number(amount) * 1000) / 1000;
}

// how many days until the date on the pack, 0 means today and below 0 means it has passed
export function daysLeft(packDate) {
    const today = localDay(0);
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

    // food in the freezer is safe, so no reminders while it is in there
    if (food.frozenOn) {
        return { text: "Frozen", tagClass: "stock-tag-blue", soon: false, icon: "snowflake",
            tip: `In the freezer since ${shortDate(food.frozenOn)}. Best eaten within 3 months. Once it's out, eat it within 24 hours.` };
    }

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
    amount = roundAmount(amount);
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

// the restaurant waste reasons, the same list as the backend
export const restaurantReasons = ["Preparation waste", "Spoiled", "Expired", "Incorrect order", "Overproduction", "Customer leftovers"];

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
// HOW TO BIN IT
// where each kind of food goes when it is thrown away, and what to do with the packaging
// it follows the usual UK council rules, but every council is a bit different so we say to check
export const binGuide = {
    "Fruit & veg": { bin: "Food waste caddy or home compost", tip: "Raw peelings and cores can go on a home compost heap." },
    "Dairy & eggs": { bin: "Food waste caddy", tip: "Not home compost. Rinse milk bottles and yoghurt pots and recycle them. Eggshells can be composted." },
    "Meat & fish": { bin: "Food waste caddy", tip: "Bones too. Never home compost, it attracts pests. The plastic tray goes in recycling if your council takes it." },
    "Bakery": { bin: "Food waste caddy", tip: "Bread bags can go to the carrier bag recycling at big supermarkets." },
    "Cupboard": { bin: "Food waste caddy", tip: "Rinse tins and jars and recycle them. Cardboard boxes go in recycling." },
    "Frozen": { bin: "Food waste caddy", tip: "Let it defrost first. Most frozen food bags are not recycled at home." },
    "Leftovers & ready meals": { bin: "Food waste caddy", tip: "Scrape plates into the caddy. Rinse trays and recycle them if your council takes them." },
    "Drinks": { bin: "Pour it down the sink", tip: "Then rinse the bottle or can and recycle it." },
};

// restaurants have a commercial food waste bin instead of a caddy
export const restaurantBin = {
    bin: "Food waste bin",
    tip: "Keep food waste out of general waste. Businesses in England must separate it for collection. Rinse tins, bottles and tubs and put them in dry recycling.",
};

// the first letters of a name, like MP for Maya Patel
// used for the round avatars next to names
export function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}
