import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList, Cell } from "recharts";
import { Leaf, Lightbulb, ShoppingBasket, TrendingDown, TrendingUp } from "lucide-react";
import { householdTips, weighedKg, gramsPerMeal, ukKgPerPersonWeek } from "./wasteTips";
import { authorizationHeaders, apiUrl } from "./api";
import Layout from "./Layout";

// a tip for the category that is wasted most, shown in the green box like the design
const tips = {
    "Fruit & veg": "Buy fruit & veg in smaller amounts, more often.",
    "Dairy & eggs": "Check dates before you shop and buy smaller packs of milk and yogurt.",
    "Meat & fish": "Freeze meat and fish on the day you buy it if you won't cook it in 2 days.",
    "Bakery": "Freeze bread in slices and toast it straight from the freezer.",
    "Cupboard": "Put older packets at the front so they get used first.",
    "Frozen": "Write the date on frozen food so nothing stays in too long.",
    "Leftovers & ready meals": "Cook a bit less, or plan a leftovers night each week.",
    "Drinks": "Buy smaller bottles of drinks that go off once opened.",
};

// written out so September is "Sep" like the design, the browser writes "Sept"
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// chart axis numbers, pence when the amounts are small, whole pounds when they are big
function axisMoney(value) {
    return value < 10 ? `£${value.toFixed(2)}` : `£${Math.round(value)}`;
}

function money(amount) {
    return `£${amount.toFixed(2)}`;
}

// household insights, figma H14: this month, the last 6 months and what gets wasted most
function HouseAnalytics() {
    const [records, setRecords] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
    const [people, setPeople] = useState(0);

    // load everything the charts need once when the page opens
    useEffect(() => {
        const get = (path, save) => fetch(`${apiUrl}/api/${path}`, { headers: authorizationHeaders() })
            .then((result) => result.json())
            .then((data) => save(Array.isArray(data) ? data : []));
        get("houseWaste", setRecords);
        get("housePurchases", setPurchases);
        get("houseItems", setFoodItems);
        fetch(`${apiUrl}/api/myHousehold`, { headers: authorizationHeaders() })
            .then((result) => result.ok ? result.json() : null)
            .then((data) => setPeople(data ? data.householdPeople : 0));
    }, []);

    const cost = (record) => record.foodQuantity * record.unitPrice;

    // the last 6 months, oldest first, this month is the last bar
    const now = new Date();
    const months = [];
    for (let back = 5; back >= 0; back--) {
        const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        months.push({ key, label: shortMonths[date.getMonth()], name: date.toLocaleDateString("en-GB", { month: "long" }), total: 0 });
    }
    records.forEach((record) => {
        const month = months.find((m) => record.wasteDate.startsWith(m.key));
        if (month) month.total += cost(record);
    });
    months.forEach((month) => { month.total = Math.round(month.total * 100) / 100; });

    const thisMonth = months[5];
    const lastMonth = months[4];

    // last month up to the same day, so "so far" is a fair comparison
    const dayToday = now.getDate();
    const lastMonthSoFar = records
        .filter((record) => record.wasteDate.startsWith(lastMonth.key) && Number(record.wasteDate.slice(8, 10)) <= dayToday)
        .reduce((total, record) => total + cost(record), 0);
    const change = thisMonth.total - lastMonthSoFar;

    // the waste records do not have a category, so it comes from the food that was bought
    const categoryOf = {};
    purchases.forEach((pack) => {
        if (pack.category) categoryOf[pack.foodItem.toLowerCase()] = pack.category;
    });
    const byCategory = {};
    const byReason = {};
    records.forEach((record) => {
        const category = categoryOf[record.foodItem.toLowerCase()] || "Other";
        byCategory[category] = (byCategory[category] || 0) + cost(record);
        byReason[record.wasteReason] = (byReason[record.wasteReason] || 0) + cost(record);
    });
    const topCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const topReasons = Object.entries(byReason).sort((a, b) => b[1] - a[1]);
    const biggestCategory = topCategories.length ? topCategories[0][1] : 1;
    const biggestReason = topReasons.length ? topReasons[0][1] : 1;
    const tip = topCategories.length ? tips[topCategories[0][0]] : null;

    // how much of the food bought ends up in the bin
    const totalWaste = records.reduce((total, record) => total + cost(record), 0);
    const totalSpent = purchases.reduce((total, pack) => total + pack.totalPrice, 0);

    // IMPACT, extra: the food eaten instead of binned, meals wasted and the UK average
    // used is everything taken out of the packs, eaten or wasted, so eaten is used minus waste
    const usedValue = purchases.reduce((total, pack) => total + (pack.totalPrice * (pack.foodQuantity - pack.quantityLeft)) / pack.foodQuantity, 0);
    const eatenValue = Math.max(usedValue - totalWaste, 0);
    const eatenShare = usedValue > 0 ? Math.round((eatenValue / usedValue) * 100) : 0;
    const fourWeeksAgo = new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10);
    const kgPerWeek = weighedKg(records.filter((record) => record.wasteDate >= fourWeeksAgo)) / 4;
    const mealsPerWeek = Math.round((kgPerWeek * 1000) / gramsPerMeal * 10) / 10;
    const ukAverage = people * ukKgPerPersonWeek;
    const inFreezer = purchases.filter((pack) => pack.frozenOn && pack.quantityLeft > 0).length;
    const buyLessTips = householdTips(records);

    // stock left, one chart for each unit because kg and items can not share a scale
    const stockData = foodItems.filter((item) => item.remainingStock > 0).map((item) => ({ name: item.foodItem, unit: item.foodUnit, remainingStock: item.remainingStock }));
    const units = [...new Set(stockData.map((item) => item.unit))];

    return (
        <Layout title="Insights">
            <h1>Insights</h1>

            <div className="card">
                <p className="headline">{lastMonthSoFar > 0 && change > 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />} {money(thisMonth.total)} wasted this month</p>
                <p className="subtext">
                    {lastMonthSoFar > 0
                        ? `${money(Math.abs(change))} ${change > 0 ? "more" : "less"} than ${lastMonth.name} so far.`
                        : `Nothing recorded in ${lastMonth.name} to compare with.`}
                    {totalSpent > 0 && ` ${((totalWaste / totalSpent) * 100).toFixed(0)}% of the food you've bought has been wasted.`}
                </p>
            </div>

            <div className="insight-grid">
                <div className="card">
                    <h3>Last 6 months</h3>
                    {records.length === 0 ? (
                        <p className="subtext">No waste recorded yet.</p>
                    ) : (
                        <div className="chart-box">
                            <ResponsiveContainer>
                                <BarChart data={months} margin={{ top: 20, right: 8, bottom: 0, left: -12 }}>
                                    <CartesianGrid vertical={false} stroke="#e5e5de" />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                    <YAxis tickFormatter={axisMoney} tickCount={4} tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                    <Tooltip formatter={(value) => money(value)} />
                                    <Bar dataKey="total" name="Wasted" barSize={30} radius={[2, 2, 0, 0]}>
                                        {/* this month is amber like the design, the others are green */}
                                        {months.map((month, index) => <Cell key={month.key} fill={index === 5 ? "#ff9f0a" : "#0b3d2e"} />)}
                                        <LabelList dataKey="total" position="top" formatter={(value) => (value > 0 ? money(value) : "")} style={{ fontSize: 11, fontWeight: 600, fill: "#13201b" }} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                <div className="card">
                    <h3>Most wasted</h3>
                    {topCategories.length === 0 && <p className="subtext">No waste recorded yet.</p>}
                    <div className="bar-list">
                        {topCategories.map(([category, total]) => (
                            <div key={category} className="bar-row" data-tip={`${money(total)} of ${category.toLowerCase()} wasted in total, ${totalWaste > 0 ? Math.round((total / totalWaste) * 100) : 0}% of all your waste`}>
                                <span>{category}</span>
                                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(total / biggestCategory) * 100}%` }}></span></span>
                                <strong>{money(total)}</strong>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {tip && (
                <div className="tip-card">
                    <Lightbulb size={20} />
                    <p>{tip}</p>
                </div>
            )}

            {/* extra, not in the figma: what your waste means and how much you saved */}
            {usedValue > 0 && (
                <div className="card impact-card">
                    <h3><Leaf size={20} /> Your impact</h3>
                    <div className="impact-grid">
                        {eatenValue > 0 && (
                            <div data-tip="Food you took out of your packs that wasn't recorded as waste">
                                <span className="impact-number">£{eatenValue.toFixed(2)}</span>
                                <span className="subtext">of food eaten, not binned ({eatenShare}% of what you used)</span>
                            </div>
                        )}
                        <div data-tip="WRAP counts 420 g of food as one meal. Only food weighed in kg or g is counted.">
                            <span className="impact-number">{mealsPerWeek}</span>
                            <span className="subtext">meals' worth of food binned a week (last 4 weeks)</span>
                        </div>
                        {inFreezer > 0 && (
                            <div>
                                <span className="impact-number">{inFreezer}</span>
                                <span className="subtext">{inFreezer === 1 ? "food" : "foods"} saved in the freezer</span>
                            </div>
                        )}
                    </div>
                    {ukAverage > 0 && (
                        <p className="subtext impact-note">
                            You bin about {kgPerWeek.toFixed(1)} kg of weighed food a week. The UK average for a home of {people} is about {ukAverage.toFixed(1)} kg a week (WRAP, 2021/22). Food counted in items isn't included.
                        </p>
                    )}
                </div>
            )}

            {/* extra: tips from your own records, the food that keeps getting thrown away */}
            {buyLessTips.length > 0 && (
                <div className="card">
                    <h3><ShoppingBasket size={20} /> Ways to waste less</h3>
                    <ul className="buy-less-list">
                        {buyLessTips.map((item) => <li key={item.food}>{item.text}</li>)}
                    </ul>
                </div>
            )}

            {/* extra, not in the figma: why food is wasted and what is left */}
            {topReasons.length > 0 && (
                <div className="card">
                    <h3>Why it was wasted</h3>
                    <div className="bar-list">
                        {topReasons.map(([reason, total]) => (
                            <div key={reason} className="bar-row">
                                <span>{reason}</span>
                                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(total / biggestReason) * 100}%` }}></span></span>
                                <strong>{money(total)}</strong>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {stockData.length > 0 && <h2 className="section-title">Food left</h2>}
            {units.map((unit) => (
                <div key={unit} className="card">
                    <h3>In {unit}</h3>
                    <div className="chart-box">
                        <ResponsiveContainer>
                            <BarChart data={stockData.filter((item) => item.unit === unit)} margin={{ top: 20, right: 8, bottom: 0, left: -12 }}>
                                <CartesianGrid vertical={false} stroke="#e5e5de" />
                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                <Tooltip />
                                <Bar dataKey="remainingStock" name="Left" fill="#0b3d2e" barSize={26} radius={[2, 2, 0, 0]}>
                                    <LabelList dataKey="remainingStock" position="top" style={{ fontSize: 11, fontWeight: 600, fill: "#13201b" }} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            ))}
        </Layout>
    );
}

export default HouseAnalytics;
