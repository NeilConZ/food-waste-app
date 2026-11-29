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
