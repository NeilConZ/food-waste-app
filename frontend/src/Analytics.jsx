import { useState, useEffect } from "react";
import { Check, TrendingDown } from "lucide-react";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat } from "./api";

// the three time periods the manager can choose
const timePeriods = [
    { label: "Week", days: 7 },
    { label: "Month", days: 30 },
    { label: "Quarter", days: 90 },
];


function Analytics() {
    const [records, setRecords] = useState([]);
    const [days, setDays] = useState(30);


    useEffect(() => {
        fetch('http://localhost:3001/api/waste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);


    // the first day of the chosen time period
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startText = startDate.toISOString().slice(0, 10);

    // only keep what happened inside the  period
    const recordsInPeriod = records.filter((record) => record.wasteDate >= startText);
    

    // total waste cost on food in the period
    let wasteCost = 0;
    for (const record of recordsInPeriod) {
        wasteCost = wasteCost + record.foodQuantity * record.unitPrice;
    }

    // the same number of days before the chosen period, to see if waste went up or down
    const previousStartDate = new Date();
    previousStartDate.setDate(previousStartDate.getDate() - days * 2);
    const previousStartText = previousStartDate.toISOString().slice(0, 10);

    let previousCost = 0;
    for (const record of records) {
        if (record.wasteDate >= previousStartText && record.wasteDate < startText) {
            previousCost = previousCost + record.foodQuantity * record.unitPrice;
        }
    }

    // how much bigger or smaller this period is, as a percentage
    const change = previousCost > 0 ? ((wasteCost - previousCost) / previousCost) * 100 : 0;
   
    // add up the cost for each reason and for each item
    const costPerReason = {};
    const costPerItem = {};
    for (const record of recordsInPeriod) {
        const cost = record.foodQuantity * record.unitPrice;
        costPerReason[record.wasteReason] = (costPerReason[record.wasteReason] || 0) + cost;
        costPerItem[record.foodItem] = (costPerItem[record.foodItem] || 0) + cost;
    }

    const reasons = Object.entries(costPerReason).sort((a, b) => b[1] - a[1]);
    const items = Object.entries(costPerItem).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const biggestReason = reasons.length > 0 ? reasons[0][1] : 1;
    const biggestItem = items.length > 0 ? items[0][1] : 1;

    return (
        <Layout title="Analytics">
            <h1>Analytics</h1>

            {/* picking a period changes every number on the page */}
            <div className="filter-chips">
                {timePeriods.map((period) => (
                    <button type="button" key={period.days} className={days === period.days ? "filter-chip active" : "filter-chip"} onClick={() => setDays(period.days)}>
                        {days === period.days && <Check size={14} />} {period.label}
                    </button>
                ))}
            </div>

            <div className="card">
                <p className="headline"><TrendingDown size={22} /> {moneyFormat(wasteCost)} wasted in the last {days} days</p>
                 <p className="subtext">
                 {previousCost > 0
                        ? `${Math.abs(change).toFixed(0)}% ${change > 0 ? "more" : "less"} than the ${days} days before.`
                        : "There is nothing to compare with yet."}
                </p>
            </div>

            <div className="insight-grid">
                <div className="card">
                    <h3>Cost by reason</h3>
                    {reasons.length === 0 && <p className="subtext">No waste recorded in this time.</p>}
                    <div className="bar-list">
                        {reasons.map(([reason, cost]) => (
                            <div key={reason} className="bar-row">
                                <span>{reason}</span>
                                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(cost / biggestReason) * 100}%` }}></span></span>
                                <strong>{moneyFormat(cost)}</strong>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card">
                    <h3>Most wasted items</h3>
                    {items.length === 0 && <p className="subtext">No waste recorded in this time.</p>}
                    <div className="bar-list">
                        {items.map(([item, cost]) => (
                            <div key={item} className="bar-row">
                                <span>{item}</span>
                                <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(cost / biggestItem) * 100}%` }}></span></span>
                                <strong>{moneyFormat(cost)}</strong>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Layout>
    );
}

export default Analytics;