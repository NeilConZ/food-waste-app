import { useEffect, useState } from "react";
import InfoTip from "./InfoTip";
import { Check, Pencil, X } from "lucide-react";
import { authorizationHeaders, moneyFormat, apiUrl } from "./api";

// households pick 10, 25 or 50 percent (figma H27), restaurants 5, 10 or 20 (figma M17)
const householdChoices = [10, 25, 50];
const teamChoices = [5, 10, 20];

function money(amount) {
    return moneyFormat(amount);
}

// the Waste less goal card, figma H1 for households and M1 for restaurants
// a usual week is the average of the last 4 full weeks, the goal is a percent less than that
function WasteGoal({ team }) {
    const endpoint = team ? "teamGoal" : "houseGoal";
    const goalChoices = team ? teamChoices : householdChoices;
    const [goal, setGoal] = useState(null);
    const [editing, setEditing] = useState(false);

    function loadGoal() {
        fetch(`${apiUrl}/api/${endpoint}`, { headers: authorizationHeaders() })
        .then((result) => result.ok ? result.json() : null)
        .then((data) => setGoal(data && !data.error ? data : null));
    }

    useEffect(() => {
        loadGoal();
    }, []);

    if (!goal) return null;

    function saved() {
        setEditing(false);
        loadGoal();
    }

    // no goal yet, so ask them to pick one
    if (goal.goalPercent === null) {
        return (
            <div className="card goal-card">
                <div className="details-header">
                    <h3>Waste less goal</h3>
                </div>
                <p className="subtext">
                    {goal.usualWeek > 0
                        ? `Your usual week: ${money(goal.usualWeek)} of food wasted. Pick a goal to waste less.`
                        : "Pick a goal and we'll show how this week compares with your usual week."}
                </p>
                <button type="button" className="button button-green button-small" onClick={() => setEditing(true)}>Set goal</button>
                {editing && <GoalSheet goal={goal} endpoint={endpoint} choices={goalChoices} onClose={() => setEditing(false)} onSaved={saved} />}
            </div>
        );
    }

    const target = goal.usualWeek * (1 - goal.goalPercent / 100);
    const difference = target - goal.thisWeek;

    // the words for how the week is going, like the status variants in the design
    let status = `On track for ${goal.goalPercent}% less than usual`;
    let statusClass = "goal-status";
    let left = `${money(difference)} to spare`;
    if (goal.usualWeek === 0) {
        status = "Not enough waste records yet";
        statusClass = "goal-status goal-status-grey";
    } else if (Math.abs(difference) < 0.005) {
        status = "At your goal";
        statusClass = "goal-status goal-status-amber";
        left = "nothing to spare";
    } else if (difference < 0) {
        status = "Above your goal this week";
        statusClass = "goal-status goal-status-red";
        left = `${money(-difference)} over`;
    }

    // the longer bar is full width and the other one is the same scale
    const biggest = Math.max(goal.usualWeek, goal.thisWeek, 0.01);

    return (
        <div className="card goal-card">
            <div className="details-header">
                <h3>Waste less goal<InfoTip text="Your goal is a percent less waste than a usual week. A usual week is the average of the 4 full weeks before this one." /></h3>
                <button type="button" className="text-button" onClick={() => setEditing(true)}><Pencil size={16} /> Edit</button>
            </div>
            <p className={statusClass}>{status}</p>

            <div className="goal-bars">
                <div className="goal-bar-row">
                    <span data-tip="Average waste cost of the 4 full weeks before this one">Usual week (last 4 weeks)</span>
                    <strong>{money(goal.usualWeek)}</strong>
                </div>
                <span className="bar-track"><span className="bar-fill goal-fill-usual" style={{ width: `${(goal.usualWeek / biggest) * 100}%` }}></span></span>
                <div className="goal-bar-row">
                    <span data-tip="Waste recorded since Monday">This week so far</span>
                    <strong>{money(goal.thisWeek)}</strong>
                </div>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${(goal.thisWeek / biggest) * 100}%` }}></span></span>
            </div>

            {goal.usualWeek === 0
                ? <p className="subtext">Keep recording waste and your {goal.goalPercent}% goal will start from your usual week.</p>
                : <p className="subtext">Goal: {money(target)} or less this week · {left} · week ends Sunday</p>}
            {editing && <GoalSheet goal={goal} endpoint={endpoint} choices={goalChoices} onClose={() => setEditing(false)} onSaved={saved} />}
        </div>
    );
}

// the sheet to pick or change the goal, figma H27
function GoalSheet({ goal, endpoint, choices, onClose, onSaved }) {
    const [percent, setPercent] = useState(goal.goalPercent || choices[1]);
    const [response, setResponse] = useState("");

    const target = goal.usualWeek * (1 - percent / 100);
    // what that saves in a year, rounded to the nearest pound
    const yearSaved = Math.round(goal.usualWeek * (percent / 100) * 52);

    async function save() {
        const result = await fetch(`${apiUrl}/api/${endpoint}`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ goalPercent: percent }),
        });
        if (!result.ok) {
            const data = await result.json();
            setResponse(data.error);
            return;
        }
        onSaved();
    }

    return (
        <div className="sheet-backdrop">
            <div className="card form-card sheet" role="dialog" aria-modal="true" aria-labelledby="goal-title">
                <div className="sheet-header">
                    <h3 id="goal-title">Waste less goal</h3>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>

                {response && <p className="error-text">{response}</p>}

                <p className="subtext">
                    {goal.usualWeek > 0
                        ? `Your usual week: ${money(goal.usualWeek)} of food wasted (average of the last 4 weeks).`
                        : "There's no waste in the last 4 weeks yet, so your usual week is £0.00 for now."}
                </p>

                <div className="field">
                    <span className="field-label">Waste less by</span>
                    <div className="filter-chips">
                        {choices.map((choice) => (
                            <button type="button" key={choice} className={percent === choice ? "filter-chip active" : "filter-chip"} onClick={() => setPercent(choice)} data-tip={goal.usualWeek > 0 ? `${money(goal.usualWeek * (1 - choice / 100))} or less a week` : `Waste ${choice}% less than a usual week`}>
                                {percent === choice && <Check size={14} />} {choice}%
                            </button>
                        ))}
                    </div>
                </div>

                {goal.usualWeek > 0 && (
                    <p className="subtext">That's {money(target)} or less a week — about {moneyFormat(yearSaved).replace(/\.00$/, "")} saved a year.</p>
                )}

                <div className="sheet-buttons">
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="button" className="button button-green" onClick={save}>Set goal</button>
                </div>
            </div>
        </div>
    );
}

export default WasteGoal;
