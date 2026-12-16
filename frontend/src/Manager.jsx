import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { Wallet, Scale, ClipboardList } from "lucide-react";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat, shortDate, apiUrl, localDay } from "./api";
import WasteGoal from "./WasteGoal";
import { SetupChecklist, Tip } from "./GettingStarted";
import WeeklySummary from "./WeeklySummary";

// the period switch from figma M1, M1w and M1q
const periods = [
    { label: "Week", days: 7, text: "Last 7 days" },
    { label: "Month", days: 28, text: "Last 4 weeks" },
    { label: "Quarter", days: 91, text: "Last 3 months" },
];



//shows initals next to records
function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}


// waste record cost
function recordCost(record) {
    return record.foodQuantity * record.unitPrice;
}



// manager page with the invite code, weekly waste chart, waste history and cost for each item
function Manager() {

    // records is all waste for this restaurant, trends is the weekly totals for the chart
    const [records, setRecords] = useState([]);
    const [trends, setTrends] = useState([]);
    // the restaurant name and invite code, empty until it loads
    const [restaurant, setRestaurant] = useState(null);
    const [copied, setCopied] = useState(false);
    const [days, setDays] = useState(28);
    const period = periods.find((p) => p.days === days);

    // copy the invite code and change the button to say Copied
    function copyCode() {
        navigator.clipboard.writeText(restaurant.inviteCode);
        setCopied(true);
    }


    // load the waste records once when the page opens
    useEffect(() =>  {
        fetch(`${apiUrl}/api/waste`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(Array.isArray(data) ? data : []));

        fetch(`${apiUrl}/api/waste/trends`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(Array.isArray(data) ? data : []));

        fetch(`${apiUrl}/api/myRestaurant`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRestaurant(data && !data.error ? data : null));
    }, []);


    // the start of the chosen period and of the one before it, to compare with
    // today counts as one of the days, so the last 7 days is today and the 6 days before it
    const fourWeekAgo = localDay(-(days - 1));
    const eightWeekAgo = localDay(-(days * 2 - 1));

    //gets record from 4 and 8 weeks ago
    const lastFourWeeks = records.filter((record) => record.wasteDate >= fourWeekAgo);

    const fourWeekBefore = records.filter((record) => record.wasteDate >= eightWeekAgo && record.wasteDate < fourWeekAgo);


    //adds up cost from those times
    const totalCost = lastFourWeeks.reduce((total, record) => total + recordCost(record), 0);

    const previousCost = fourWeekBefore.reduce((total, record) => total + recordCost(record), 0);


    let textChange = "There is nothing to compare with yet";
    if (previousCost > 0) {
        const percentage = Math.round(((totalCost - previousCost) / previousCost) * 100);
        if (percentage < 0) {
            textChange = `${Math.abs(percentage)}% lower than the last period`;
        } else if (percentage > 0) {
            textChange = `${percentage}% higher than the last period`;
        } else {
            textChange = "The same as last period";
        }
    }


    //total weight wasted, and how many items or portions for food that is counted not weighed
    let kgTotal = 0;
    let countTotal = 0;
    for (const record of lastFourWeeks) {
        if (record.foodUnit === "kg") {
            kgTotal = kgTotal + record.foodQuantity;
        } else if (record.foodUnit === "g") {
            kgTotal = kgTotal + record.foodQuantity / 1000;
        } else {
            countTotal = countTotal + record.foodQuantity;
        }
    }
    // a burger shop that only counts buns would show 0 kg, so show the count instead
    const showCount = kgTotal === 0 && countTotal > 0;

    //how many different staff logged waste
    const staffCount = new Set(lastFourWeeks.map((record) => record.userId)).size;


    //how many times each waste reason was used, keep top 3
    const reasoncounts = {};
    for (const record of lastFourWeeks) {
        reasoncounts[record.wasteReason] = (reasoncounts[record.wasteReason] || 0) + 1;
    }
    const mostReasons = Object.entries(reasoncounts).sort((a, b) => b[1] - a[1]).slice(0, 3);


    // if the week we are in has not finished yet, it is left out of the chart
    // otherwise the line drops at the end because the week only has a few days in it
    const weeksFinished = trends.filter((week) => {
        const weekEnd = new Date(week.weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);
        return weekEnd <= new Date();
    });
    //chart shows last 8 weeks
    const chartData = weeksFinished.slice(-8).map((week) => ({
        ...week,
        label: new Date(week.weekStart).toLocaleDateString("en-GB", { day: "numeric", month: "short"}),
    }));

    return (
        <Layout title="Overview">
            <h1>Overview</h1>
            <p className="subtext page-intro">{period.text} · {shortDate(fourWeekAgo)} – {shortDate(new Date())}</p>

            {/* changing the period changes every number on this page except the weekly chart */}
            <div className="segmented" role="tablist" aria-label="Period">
                {periods.map((p) => (
                    <button type="button" role="tab" aria-selected={days === p.days} key={p.days} className={days === p.days ? "active" : ""} onClick={() => setDays(p.days)} data-tip={`Show the ${p.text.toLowerCase()} and compare with the ${p.days} days before`}>{p.label}</button>
                ))}
            </div>

            <SetupChecklist />
            <div className="stats">
                {/* each box opens the page with more detail about that number */}
                <Link to="/restaurant/manager/analytics" className="card stat-main" data-tip="Amount wasted × the price paid for it, added up for this period. Click for the full analytics.">
                    <div className="stat-label"><Wallet size={16} /> Estimated waste cost</div>
                    <div className="stat-number stat-red">{moneyFormat(totalCost)}</div>
                    <div className="subtext">{textChange}</div>
                </Link>
                <Link to="/restaurant/manager/analytics" className="card" data-tip="Food weighed in kg and g is added up. Food counted in items or servings is shown on its own.">
                    <div className="stat-label"><Scale size={16} /> Total waste</div>
                    <div className="stat-number">{showCount ? `${countTotal} items` : `${kgTotal.toFixed(1)} kg`}</div>
                    <div className="subtext">{showCount ? "Counted, not weighed" : countTotal > 0 ? `By weight, plus ${countTotal} items` : "By weight"}</div>
                </Link>
                <Link to="/restaurant/manager/records" className="card" data-tip="Every time someone logged waste in this period. Click to see them all.">
                    <div className="stat-label"><ClipboardList size={16} /> Records</div>
                    <div className="stat-number">{lastFourWeeks.length}</div>
                    <div className="subtext">From {staffCount} {staffCount === 1 ? "person" : "people"}</div>
                </Link>
            </div>

            {/* the numbers come first, then the tip about them and last week's summary */}
            <Tip id="overview">Click any of these boxes to see the details behind the number. The period switch changes every figure on the page.</Tip>
            <WeeklySummary />

            <div id="waste-goal"><WasteGoal team /></div>

            <div className="overview-row">
                {/*line chart of each week*/}
                <div className="card">
                    <h3>Cost per week</h3>
                    {chartData.length === 0 ? (
                        <p className="subtext">No waste recorded yet.</p>
                    ) : (
                        <div style={{width: "100%", height: 220}}>
                            <ResponsiveContainer>
                                <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0}}>
                                    <CartesianGrid vertical={false} stroke="#e2e0d8" />
                                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                                    <YAxis tickFormatter={(value) => moneyFormat(value)} tickLine={false} axisLine={false} fontSize={12} width={70} />
                                    <Tooltip formatter={(value) => moneyFormat(value)} />
                                    <Line type="linear" dataKey="totalCost" name="Cost" stroke="#0b3d2e" strokeWidth={2} dot={{ r: 4, fill: "#ffffff", strokeWidth: 2}} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
                {/* the top reasons box, next to the chart */}
                <div className="card">
                    <h3>Top reasons</h3>
                    {mostReasons.length === 0 && <p className="subtext">No reasons yet.</p>}
                    {mostReasons.map(([reason, count]) => {
                        const percent = Math.round((count / lastFourWeeks.length) * 100);
                        return (
                            <div key={reason} className="reason-row" data-tip={`${count} of ${lastFourWeeks.length} records were "${reason}"`}>
                                <span>{reason}</span>
                                <div className="reason-bar"><div style={{width: `${percent}%` }}></div></div>
                                <strong>{percent}%</strong>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* the recent records box */}
            <div className="list-card">
                <div className="list-card-header">
                    <h3>Recent records</h3>
                </div>
                {records.length === 0 && <p className="subtext list-empty">No waste recorded yet.</p>}
                {records.slice(0,5).map((record) => (
                    <div key={record.id} className="list-row">
                        <div className="row-left">
                            <span className="avatar avatar-small" data-tip={`Recorded by ${record.userName}`}>{initialsOf(record.userName)}</span>
                            <div>
                                <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                                <div className="subtext">{(record.userName || "").split(" ")[0]} · {record.wasteReason} · {shortDate(record.wasteDate)}</div>
                            </div>
                        </div>
                        <strong>{moneyFormat(recordCost(record))}</strong>
                    </div>
                ))}
            </div>

            {/* the invite code box*/}
            {restaurant && (
                <div className="card">
                    <h3>Staff invite code</h3>
                    <p className="subtext">Share this with your staff so they can join {restaurant.restaurantName}.</p>
                    <div className="invite-card">
                        <span className="invite-code" data-tip="New staff pick Staff when they sign up and type this code to join">{restaurant.inviteCode}</span>
                        <button type="button" className="button button-outline" onClick={copyCode}>{copied ? "Copied" : "Copy code"}
                        </button>
                    </div>
                </div>
            )}        
        </Layout>
    );
}

export default Manager;
