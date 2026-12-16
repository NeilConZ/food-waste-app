import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Cell } from "recharts";
import { Check, TrendingDown, TrendingUp } from "lucide-react";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat, apiUrl, localDay } from "./api";

// the three time periods the manager can choose on the Breakdown tab
const timePeriods = [
    { label: "Week", days: 7 },
    { label: "Month", days: 28 },
    { label: "Quarter", days: 91 },
];

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayLongNames = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

// the date a number of days ago, like 2026-11-08
function daysAgo(days) {
    return localDay(-days);
}

// monday of the week a date is in, like 2026-11-30
function mondayOf(dateText) {
    const date = new Date(dateText + "T00:00:00Z");
    const day = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - day);
    return date.toISOString().slice(0, 10);
}

// manager analytics, figma M5 (Trends) and M5b (Breakdown)
function Analytics() {
    const [records, setRecords] = useState([]);
    const [tab, setTab] = useState("trends");
    const [days, setDays] = useState(28);

    useEffect(() => {
        fetch(`${apiUrl}/api/waste`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(Array.isArray(data) ? data : []));
    }, []);

    const cost = (record) => record.foodQuantity * record.unitPrice;

    // TRENDS: the last 8 weeks, empty weeks are 0 so the chart has no gaps
    const thisMonday = mondayOf(daysAgo(0));
    const weeks = [];
    for (let back = 7; back >= 0; back--) {
        const date = new Date(thisMonday + "T00:00:00Z");
        date.setUTCDate(date.getUTCDate() - back * 7);
        const start = date.toISOString().slice(0, 10);
        weeks.push({ start, label: `${date.getUTCDate()}/${date.getUTCMonth() + 1}`, total: 0 });
    }
    const dayTotals = [0, 0, 0, 0, 0, 0, 0];
    for (const record of records) {
        if (record.wasteDate < weeks[0].start) continue;
        const week = weeks.find((w) => w.start === mondayOf(record.wasteDate));
        if (week) week.total += cost(record);
        dayTotals[(new Date(record.wasteDate + "T00:00:00Z").getUTCDay() + 6) % 7] += cost(record);
    }
    weeks.forEach((week) => { week.total = Math.round(week.total * 100) / 100; });
    const byDay = dayTotals.map((total, index) => ({ day: dayNames[index], total: Math.round(total * 100) / 100 }));
    // the two busiest days are amber, like the design
    const topDays = [...byDay.keys()].sort((a, b) => dayTotals[b] - dayTotals[a]).filter((index) => dayTotals[index] > 0).slice(0, 2);
    const anyWaste = weeks.some((week) => week.total > 0);

    // BREAKDOWN: only what happened inside the chosen period
    // today counts as one of the days, so a week is today and the 6 days before it
    // the same periods as Overview, so both pages show the same total
    const startText = daysAgo(days - 1);
    const previousStartText = daysAgo(days * 2 - 1);
    const recordsInPeriod = records.filter((record) => record.wasteDate >= startText);
    const wasteCost = recordsInPeriod.reduce((total, record) => total + cost(record), 0);
    const previousCost = records
        .filter((record) => record.wasteDate >= previousStartText && record.wasteDate < startText)
        .reduce((total, record) => total + cost(record), 0);
    const change = previousCost > 0 ? ((wasteCost - previousCost) / previousCost) * 100 : 0;

    const reasons = {};
    const items = {};
    for (const record of recordsInPeriod) {
        if (!reasons[record.wasteReason]) reasons[record.wasteReason] = { count: 0, cost: 0 };
        reasons[record.wasteReason].count += 1;
        reasons[record.wasteReason].cost += cost(record);
        if (!items[record.foodItem]) items[record.foodItem] = { count: 0, cost: 0 };
        items[record.foodItem].count += 1;
        items[record.foodItem].cost += cost(record);
    }
    const reasonList = Object.entries(reasons).sort((a, b) => b[1].cost - a[1].cost);
    const itemList = Object.entries(items).sort((a, b) => b[1].cost - a[1].cost).slice(0, 5);
    const biggestReason = reasonList.length ? reasonList[0][1].cost : 1;

    const axis = { fontSize: 11, fill: "#5e6b64" };

    return (
        <Layout title="Analytics">
            <h1>Analytics</h1>
            <p className="subtext page-intro">{tab === "trends" ? "Last 8 weeks" : `Last ${days} days`}</p>

            <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === "trends"} className={tab === "trends" ? "active" : ""} onClick={() => setTab("trends")}>Trends</button>
                <button type="button" role="tab" aria-selected={tab === "breakdown"} className={tab === "breakdown" ? "active" : ""} onClick={() => setTab("breakdown")}>Breakdown</button>
            </div>

            {tab === "trends" && (
                <div className="insight-grid insight-grid-even">
                    <div className="card">
                        <h3>Estimated cost per week</h3>
                        {!anyWaste ? <p className="subtext">No waste recorded in the last 8 weeks.</p> : (
                            <div className="chart-box">
                                <ResponsiveContainer>
                                    <BarChart data={weeks} margin={{ top: 10, right: 8, bottom: 0, left: -8 }}>
                                        <CartesianGrid vertical={false} stroke="#e5e5de" />
                                        <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} minTickGap={6} />
                                        <YAxis tickFormatter={(value) => moneyFormat(value).replace(/\.00$/, "")} tick={axis} axisLine={false} tickLine={false} />
                                        <Tooltip formatter={(value) => moneyFormat(value)} labelFormatter={(label) => `Week of ${label}`} />
                                        <Bar dataKey="total" name="Cost" barSize={22} radius={[2, 2, 0, 0]}>
                                            {/* this week is amber, the finished weeks are green */}
                                            {weeks.map((week, index) => <Cell key={week.start} fill={index === weeks.length - 1 ? "#ff9f0a" : "#0b3d2e"} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    <div className="card">
                        <h3>Waste by day</h3>
                        {!anyWaste ? <p className="subtext">No waste recorded in the last 8 weeks.</p> : (
                            <>
                                <div className="chart-box">
                                    <ResponsiveContainer>
                                        <BarChart data={byDay} margin={{ top: 10, right: 8, bottom: 0, left: -8 }}>
                                            <CartesianGrid vertical={false} stroke="#e5e5de" />
                                            <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} />
                                            <YAxis tickFormatter={(value) => moneyFormat(value).replace(/\.00$/, "")} tick={axis} axisLine={false} tickLine={false} />
                                            <Tooltip formatter={(value) => moneyFormat(value)} />
                                            <Bar dataKey="total" name="Cost" barSize={22} radius={[2, 2, 0, 0]}>
                                                {byDay.map((day, index) => <Cell key={day.day} fill={topDays.includes(index) ? "#ff9f0a" : "#0b3d2e"} />)}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                <p className="subtext">
                                    {topDays.length === 2
                                        ? `${dayLongNames[Math.min(...topDays)]} and ${dayLongNames[Math.max(...topDays)]} are highest.`
                                        : `${dayLongNames[topDays[0]]} are highest.`}
                                </p>
                            </>
                        )}
                    </div>
                </div>
            )}

            {tab === "breakdown" && (
                <>
                    {/* picking a period changes every number on this tab */}
                    <div className="filter-chips">
                        {timePeriods.map((period) => (
                            <button type="button" key={period.days} className={days === period.days ? "filter-chip active" : "filter-chip"} onClick={() => setDays(period.days)}>
                                {days === period.days && <Check size={14} />} {period.label}
                            </button>
                        ))}
                    </div>

                    <div className="card">
                        <p className="headline">{previousCost > 0 && change > 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />} {moneyFormat(wasteCost)} wasted in the last {days} days</p>
                        <p className="subtext">
                            {previousCost > 0
                                ? `${Math.abs(change).toFixed(0)}% ${change > 0 ? "more" : "less"} than the ${days} days before.`
                                : "There is nothing to compare with yet."}
                        </p>
                    </div>

                    <div className="insight-grid insight-grid-even">
                        <div className="card">
                            <h3>By reason</h3>
                            {reasonList.length === 0 && <p className="subtext">No waste recorded in this time.</p>}
                            <div className="bar-list">
                                {reasonList.map(([reason, totals]) => (
                                    <div key={reason} className="bar-row" data-tip={`${totals.count} ${totals.count === 1 ? "record" : "records"} · ${moneyFormat(totals.cost)} wasted`}>
                                        <span>{reason}</span>
                                        <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(totals.cost / biggestReason) * 100}%` }}></span></span>
                                        <strong>{totals.count}</strong>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="list-card">
                            <div className="list-card-header"><h3>Most wasted items</h3></div>
                            {itemList.length === 0 && <p className="subtext list-empty">No waste recorded in this time.</p>}
                            {itemList.map(([item, totals]) => (
                                <div key={item} className="list-row">
                                    <div>
                                        <strong>{item}</strong>
                                        <div className="subtext">{totals.count} {totals.count === 1 ? "record" : "records"}</div>
                                    </div>
                                    <strong>{moneyFormat(totals.cost)}</strong>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </Layout>
    );
}

export default Analytics;
