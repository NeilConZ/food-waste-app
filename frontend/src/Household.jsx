//this page will show the household section
import InfoTip from "./InfoTip";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { amountText, authorizationHeaders, daysLeft, foodStatus, shortDate, unitPriceText, apiUrl, localDay } from "./api";
import FoodRow from "./FoodRow";
import Layout from "./Layout";
import PurchaseRows from "./PurchaseRows";
import WasteGoal from "./WasteGoal";
import { SetupChecklist, Tip } from "./GettingStarted";
import WeeklySummary from "./WeeklySummary";

// household home page with the household name, links to other pages, stock and purchases
function Household(){
    const [purchases, setPurchases] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
    const [household, setHousehold] = useState(null);
    const [wasteRecords, setWasteRecords] = useState([]);


     // the purchase history of this household
     function loadPurchases() {
            fetch(`${apiUrl}/api/housePurchases`, {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(Array.isArray(data) ? data : []));
        }

    // the items the household has bought and how much of each is left
    function loadFoodItems(){
        fetch(`${apiUrl}/api/houseItems`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(Array.isArray(data) ? data : []));
    }
        // load everything once when the page opens
        useEffect(() => {
            loadPurchases();
            loadFoodItems();
            loadHousehold();
            // waste records, only used for the "wasted so far" number
            fetch(`${apiUrl}/api/houseWaste`, {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setWasteRecords(Array.isArray(data) ? data : []));
        }, []);

    
    // the name, number of people and reminder setting from sign up
    // older accounts made before this was added do not have one, so only save it if it worked
    async function loadHousehold () {
        const result = await fetch(`${apiUrl}/api/myHousehold`, {headers: authorizationHeaders()});
        if (result.ok) {
            setHousehold(await result.json());
        }
    }

    // "Good morning" changes with the time of day
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const firstName = (localStorage.getItem("userName") || "").split(" ")[0];
    const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

    // waste this month and last month, like the "Wasted this month" card in the design
    const now = new Date();
    const monthStart = localDay(0).slice(0, 8) + "01";
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 15);
    const lastMonthStart = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}-01`;
    const lastMonthName = lastMonthDate.toLocaleDateString("en-GB", { month: "long" });
    let wasteCost = 0;
    let lastMonthCost = 0;
    if (Array.isArray(wasteRecords)) {
        for (const record of wasteRecords) {
            const cost = record.foodQuantity * record.unitPrice;
            if (record.wasteDate >= monthStart) wasteCost += cost;
            else if (record.wasteDate >= lastMonthStart) lastMonthCost += cost;
        }
    }
    const monthChange = wasteCost - lastMonthCost;

    // food to use soon, within the days picked in Settings (2 if not picked)
    const reminderDays = household && household.reminderDays ? household.reminderDays : 2;
    const useSoon = purchases
        .filter((pack) => pack.quantityLeft > 0 && pack.useByDate && (foodStatus(pack).soon || daysLeft(pack.useByDate) <= reminderDays))
        .sort((a, b) => a.useByDate.localeCompare(b.useByDate));


    // reminders are on unless the household turned them off at sign up
    const enableReminders = !household || household.useByReminder === 1;

    return (
        <Layout title="Home">
            <div className="page-header">
                <div>
                    <h1 className="keep-title">{greeting}, {firstName}</h1>
                    <p className="subtext">
                        {today}
                        {/* the household details, if this account has them */}
                        {/* phones only show the date, like figma H1, there is not room for the rest */}
                        {household && <span className="phone-hide"> · {household.householdPeople} {household.householdPeople === 1 ? "person" : "people"}</span>}
                        {household && household.useByReminder === 1 && <span className="phone-hide"> · Use-by reminders on</span>}
                    </p>
                </div>
                <div className="header-buttons">
                    <Link to="/household/houseRecordWaste" className="button button-outline button-small"><Trash2 size={18} /> Record waste</Link>
                    <Link to="/household/myFood" className="button button-green button-small"><Plus size={18} /> Add food</Link>
                </div>
            </div>

            <SetupChecklist />
            <Tip id="home">Food that's close to its date shows under Use soon. Threw something away? Use Record waste at the top.</Tip>

            {/* figma H1 order: use soon, then the goal and this month's waste next to it */}
            <div className="home-grid">
                <div>
                    {/* the first 3 foods to use soon, only if reminders are on */}
                    {enableReminders && (
                        <div className="list-card">
                            <div className="list-card-header">
                                <h3>Use soon</h3>
                                <Link to="/household/myFood" className="text-button"><ArrowRight size={18} /> View all</Link>
                            </div>
                            {useSoon.length === 0 && <p className="subtext list-empty">Nothing needs eating in the next {reminderDays} {reminderDays === 1 ? "day" : "days"}.</p>}
                            {useSoon.slice(0, 3).map((pack) => <FoodRow key={pack.id} pack={pack} />)}
                        </div>
                    )}
                </div>

                <div className="home-side">
                    {/* last week's summary sits above the goal, Use soon stays first */}
                    <WeeklySummary />
                    <div id="waste-goal"><WasteGoal /></div>

                    <div className="card">
                        <small>Wasted this month</small>
                        <p className="big-money">£{wasteCost.toFixed(2)}</p>
                        {lastMonthCost > 0 && (
                            <p className="subtext">
                                {monthChange <= 0
                                    ? `£${Math.abs(monthChange).toFixed(2)} less than ${lastMonthName}`
                                    : `£${monthChange.toFixed(2)} more than ${lastMonthName}`}
                            </p>
                        )}
                        <Link to="/household/houseAnalytics" className="text-button"><ArrowRight size={18} /> See insights</Link>
                    </div>
                </div>
            </div>

            {/* extra, not in the figma: every food and how much is left */}
            <div>
                <div className="list-card">
                    <div className="list-card-header">
                        <h3>Your food</h3>
                        <span className="count-tag">{foodItems.length}</span>
                    </div>
                    {foodItems.length === 0 && <p className="subtext list-empty">No items in stock</p>}
                    {/* tap a food to find it in My Food, or to add it again if it has run out */}
                    {foodItems.map((item) => (
                        <Link key={item.id} to={item.remainingStock <= 0 ? "/household/myFood?add=1" : `/household/myFood?search=${encodeURIComponent(item.foodItem)}`} className="list-row food-row">
                            <div>
                                <strong>{item.foodItem}</strong>
                                <div className="subtext">{item.remainingStock <= 0 ? "None left · tap to buy again" : `${amountText(item.remainingStock, item.foodUnit)} left`}</div>
                            </div>
                            {item.remainingStock <= 0
                                ? <span className="stock-tag stock-tag-red" data-tip="All used or thrown away. Click to add it again.">Out of stock</span>
                                : <span className="stock-tag stock-tag-green" data-tip={`${amountText(item.remainingStock, item.foodUnit)} left across all packs`}>In stock</span>}
                        </Link>
                    ))}
                </div>
            </div>

            {/* everything bought, newest first */}
            <div className="list-card">
                <div className="list-card-header">
                    <h3>Purchase history</h3>
                    <Link to="/household/housePurchases" className="text-button"><ArrowRight size={18} /> View all</Link>
                </div>
                {purchases.length === 0 ? (
                    <p className="subtext list-empty">Nothing bought yet</p>
                ) : (
                    <>
                    <div className="table-scroll has-rows">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Food</th>
                                    <th>Quantity</th>
                                    <th>Date</th>
                                    <th>Price per unit<InfoTip text="What you paid divided by the amount bought. Food bought in grams shows the price per kg. Waste costs use this price." /></th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* only the newest 5, View all opens the rest */}
                                {purchases.slice(0, 5).map((purchase) => (
                                    <tr key={purchase.id}>
                                       <td>{purchase.foodItem}</td>
                                       <td>{amountText(purchase.foodQuantity, purchase.foodUnit)}</td>
                                       <td>{shortDate(purchase.purchaseDate)}</td>
                                       <td>{unitPriceText(purchase.totalPrice, purchase.foodQuantity, purchase.foodUnit)}</td>
                                       <td>£{purchase.totalPrice.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <PurchaseRows purchases={purchases.slice(0, 5)} />
                    </>
                )}
            </div>

        </Layout>
    );
}


export default Household;
