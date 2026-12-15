import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { TriangleAlert, CalendarDays, TrendingDown, TrendingUp, ArrowRight, Leaf, ShoppingBasket } from "lucide-react";
import { restaurantTips, weighedKg, gramsPerMeal } from "./wasteTips";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat, apiUrl } from "./api";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// the date a number of days ago, written like 2026-11-30
function dateText(daysAgo) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().slice(0, 10);
}

// adds up the waste cost for each reason
function costByReason(list) {
    const totals = {};
    for (const record of list) {
        totals[record.wasteReason] = (totals[record.wasteReason] || 0) + record.foodQuantity * record.unitPrice;
    }
    return totals;
}

function Insights() {
    const [records, setRecords] = useState([]);

    useEffect(() => {
        fetch(`${apiUrl}/api/waste`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    // the last 4 weeks, and the 4 weeks before that to compare with
    const startText = dateText(28);
    const previousStartText = dateText(56);
    const recent = records.filter((record) => record.wasteDate >= startText);
    const previous = records.filter((record) => record.wasteDate >= previousStartText && record.wasteDate < startText);

    // add up each item and each day of the week
    const items = {};
    const dayCost = [0, 0, 0, 0, 0, 0, 0];
    let totalCost = 0;
    for (const record of recent) {
        const cost = record.foodQuantity * record.unitPrice;
        totalCost = totalCost + cost;
        if (!items[record.foodItem]) {
            items[record.foodItem] = { cost: 0, count: 0, reasons: {} };
        }
        items[record.foodItem].cost += cost;
        items[record.foodItem].count += 1;
        items[record.foodItem].reasons[record.wasteReason] = (items[record.foodItem].reasons[record.wasteReason] || 0) + 1;
        dayCost[new Date(record.wasteDate).getUTCDay()] += cost;
    }

    // tips and meals for the cards at the bottom
    const tipsToShow = restaurantTips(records);
    const recentMeals = Math.round((weighedKg(recent) * 1000) / gramsPerMeal);

    // first insight, the item that cost the most and its most common reason
    const topItem = Object.entries(items).sort((a, b) => b[1].cost - a[1].cost)[0];
    const topReason = topItem ? Object.entries(topItem[1].reasons).sort((a, b) => b[1] - a[1])[0][0] : "";

    // second insight, the day of the week with the most waste
    const topDay = dayCost.indexOf(Math.max(...dayCost));
    const dayShare = totalCost > 0 ? (dayCost[topDay] / totalCost) * 100 : 0;

    // third insight, the reason that changed the most in the last 4 weeks
    const nowReasons = costByReason(recent);
    const beforeReasons = costByReason(previous);
    let bigChange = null;
    for (const reason in beforeReasons) {
        const change = (((nowReasons[reason] || 0) - beforeReasons[reason]) / beforeReasons[reason]) * 100;
        if (bigChange === null || Math.abs(change) > Math.abs(bigChange.change)) {
            bigChange = { reason, change, count: recent.filter((record) => record.wasteReason === reason).length };
        }
    }

    return (
        <Layout title="Insights">
            <div className="page-header">
                <div>
                    <h1>Insights</h1>
                    <p className="subtext">From the last 4 weeks of records</p>
                </div>
            </div>

            {recent.length === 0 && <div className="card"><p className="subtext">No waste recorded in the last 4 weeks yet.</p></div>}

            <div className="insight-cards">
                {topItem && (
                    <div className="card insight-card">
                        <h3><span className="lead-icon"><TriangleAlert size={18} /></span> Most wasted: {topItem[0]}</h3>
                        <p className="subtext">{topItem[1].count} records · {moneyFormat(topItem[1].cost)} · mostly {topReason.toLowerCase()}</p>
                        <Link to="/restaurant/manager/records" className="guide-link"><ArrowRight size={16} /> View records</Link>
                    </div>
                )}

                {totalCost > 0 && (
                    <div className="card insight-card">
                        <h3><span className="lead-icon"><CalendarDays size={18} /></span> {days[topDay]}s have the most waste</h3>
                        <p className="subtext">{dayShare.toFixed(0)}% of the waste cost in the last 4 weeks</p>
                        <Link to="/restaurant/manager/analytics" className="guide-link"><ArrowRight size={16} /> See analytics</Link>
                    </div>
                )}

                {bigChange && (
                    <div className="card insight-card">
                        <h3>
                            <span className={bigChange.change <= 0 ? "lead-icon green" : "lead-icon"}>
                                {bigChange.change <= 0 ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
                            </span>
                            {bigChange.reason} is {bigChange.change <= 0 ? "down" : "up"} {Math.abs(bigChange.change).toFixed(0)}%
                        </h3>
                        <p className="subtext">{bigChange.count} records, compared with the 4 weeks before</p>
                        <Link to="/restaurant/manager/analytics" className="guide-link"><ArrowRight size={16} /> See breakdown</Link>
                    </div>
                )}
            </div>

            {/* extra: tips from the records, what to prep or order less of */}
            {tipsToShow.length > 0 && (
                <div className="card">
                    <h3><ShoppingBasket size={20} /> Ways to waste less</h3>
                    <ul className="buy-less-list">
                        {tipsToShow.map((item) => <li key={item.food}>{item.text}</li>)}
                    </ul>
                </div>
            )}

            {/* extra: the waste in meals, WRAP counts 420 g as one meal */}
            {recentMeals > 0 && (
                <div className="card impact-card">
                    <h3><Leaf size={20} /> In meals</h3>
                    <p className="subtext">The food weighed in kg or g that was thrown away in the last 4 weeks is about <strong>{recentMeals} meals</strong> (WRAP counts 420 g as one meal). Food counted in items isn't included.</p>
                </div>
            )}
        </Layout>
    );
}

export default Insights;
