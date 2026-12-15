import { useEffect, useState } from "react";
import { CalendarCheck, Flame, X } from "lucide-react";
import { authorizationHeaders, moneyFormat, shortDate, apiUrl } from "./api";

// the weekly summary card on Home and Overview
// last week against a usual week, the food that cost most and the streak, it can be closed for the week
function WeeklySummary() {
    const [summary, setSummary] = useState(null);
    const [hidden, setHidden] = useState(true);

    useEffect(() => {
        let stillHere = true;
        Promise.all([
            fetch(`${apiUrl}/api/weeklySummary`, { headers: authorizationHeaders() }).then((result) => result.ok ? result.json() : null),
            fetch(`${apiUrl}/api/tips`, { headers: authorizationHeaders() }).then((result) => result.ok ? result.json() : []),
        ]).then(([data, seen]) => {
            if (!stillHere || !data) return;
            setSummary(data);
            // nothing to say for a new account, and once closed it stays closed until next week
            setHidden(!data.hasData || seen.includes(`week-${data.weekStart}`));
        }).catch(() => {});
        return () => { stillHere = false; };
    }, []);

    if (hidden || !summary) return null;

    function close() {
        setHidden(true);
        fetch(`${apiUrl}/api/tips`, {
            method: "POST",
            headers: authorizationHeaders(),
            body: JSON.stringify({ tip: `week-${summary.weekStart}` }),
        }).catch(() => {});
    }

    const weekEnd = new Date(summary.weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const difference = summary.lastWeek - summary.usualWeek;

    // the main line in plain words
    let headline = `${moneyFormat(summary.lastWeek)} wasted last week`;
    if (summary.usualWeek > 0 && difference < 0) headline += `, ${moneyFormat(-difference)} less than usual`;
    if (summary.usualWeek > 0 && difference > 0) headline += `, ${moneyFormat(difference)} more than usual`;

    return (
        <div className="card summary-card">
            <div className="summary-header">
                <h3><CalendarCheck size={20} /> Your week · {shortDate(summary.weekStart)} – {shortDate(weekEnd.toISOString().slice(0, 10))}</h3>
                <button type="button" className="sheet-close" aria-label="Close weekly summary" onClick={close}><X size={18} /></button>
            </div>
            <p className="summary-headline">{headline}</p>
            <ul className="summary-list">
                <li>{summary.records} {summary.records === 1 ? "record" : "records"}{summary.usualWeek > 0 && ` · a usual week is ${moneyFormat(summary.usualWeek)}`}</li>
                {summary.topFood && <li>Cost the most: {summary.topFood.foodItem} ({moneyFormat(summary.topFood.cost)})</li>}
                {summary.goalPercent !== null && summary.metGoal !== null && (
                    <li>{summary.metGoal ? `You hit your ${summary.goalPercent}% less goal.` : `Above your ${summary.goalPercent}% less goal, try again this week.`}</li>
                )}
            </ul>
            {summary.streak >= 2 && <p className="summary-streak"><Flame size={18} /> {summary.streak} weeks in a row {summary.goalPercent ? "on goal" : "below a usual week"}</p>}
        </div>
    );
}

export default WeeklySummary;
