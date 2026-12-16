import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Lightbulb, X } from "lucide-react";
import { authorizationHeaders, apiUrl } from "./api";

// figma H0b / M0b and the coach marks
// the checklist shows the first things to do, the tips show once on each page
// what has been closed is saved on the backend so it stays closed after signing out

// one request for every tip on the page, the answer is shared
// it starts again when someone else logs in
let seenRequest = null;
let seenToken = null;
function loadSeen() {
    const token = localStorage.getItem("token");
    if (!seenRequest || seenToken !== token) {
        seenToken = token;
        seenRequest = fetch(`${apiUrl}/api/tips`, { headers: authorizationHeaders() })
            .then((result) => result.ok ? result.json() : [])
            .catch(() => []);
    }
    return seenRequest;
}

// saves that a tip was closed, "all" turns every tip off
function markSeen(tip) {
    seenRequest = loadSeen().then((seen) => [...seen, tip]);
    return fetch(`${apiUrl}/api/tips`, {
        method: "POST",
        headers: authorizationHeaders(),
        body: JSON.stringify({ tip }),
    }).catch(() => {});
}

// Replay tips in Help, the checklist and tips come back
export async function replayTips() {
    await fetch(`${apiUrl}/api/tips`, { method: "DELETE", headers: authorizationHeaders() });
    seenRequest = null;
}

// gets a list or object from the backend, null if it fails
async function getData(path) {
    try {
        const result = await fetch(`${apiUrl}/api/${path}`, { headers: authorizationHeaders() });
        return result.ok ? await result.json() : null;
    } catch {
        return null;
    }
}

// the steps for each account type, done says if the step is finished
async function loadSteps(role) {
    if (role === "household") {
        const [food, goal, household] = await Promise.all([getData("housePurchases"), getData("houseGoal"), getData("myHousehold")]);
        return [
            { text: "Add your first food", note: "With its use-by date, so we can remind you", done: Boolean(food && food.length), to: "/household/myFood?add=1" },
            { text: "Set a waste less goal", note: "10%, 25% or 50% less than a usual week", done: Boolean(goal && goal.goalPercent), to: "#waste-goal" },
            { text: "Turn on use-by reminders", note: "Pick 1, 2 or 3 days before", done: Boolean(household && household.useByReminder === 1), to: "/household/settings" },
        ];
    }
    const [purchases, team, goal] = await Promise.all([getData("purchases"), getData("team"), getData("teamGoal")]);
    return [
        { text: "Record your first purchase", note: "Prices are how waste cost is worked out", done: Boolean(purchases && purchases.length), to: "/restaurant/manager/purchases" },
        { text: "Invite your staff", note: "Send them the invite link from Team", done: Boolean(team && team.length > 1), to: "/restaurant/manager/team" },
        { text: "Set a team waste less goal", note: "Gives staff a clear target", done: Boolean(goal && goal.goalPercent), to: "#waste-goal" },
    ];
}

// the setup checklist card on Home and Overview
export function SetupChecklist() {
    const role = localStorage.getItem("userRole");
    const [steps, setSteps] = useState([]);
    const [hidden, setHidden] = useState(true);

    useEffect(() => {
        // with no internet the steps cannot load, so it would wrongly say 0 done
        if (!navigator.onLine) return;
        let stillHere = true;
        Promise.all([loadSeen(), loadSteps(role)]).then(([seen, loaded]) => {
            if (!stillHere) return;
            setSteps(loaded);
            // gone once it is skipped, or once every step is done
            setHidden(seen.includes("checklist") || loaded.every((step) => step.done));
        });
        return () => { stillHere = false; };
    }, [role]);

    if (hidden) return null;

    const doneCount = steps.filter((step) => step.done).length;

    function skip() {
        markSeen("checklist");
        setHidden(true);
    }

    // the goal step scrolls down to the goal card on the same page
    function scrollToGoal(event) {
        const card = document.getElementById("waste-goal");
        if (card) {
            event.preventDefault();
            card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    return (
        <div className="card setup-card">
            <div className="setup-header">
                <div>
                    <h3>Getting started</h3>
                    <p className="subtext">{doneCount} of {steps.length} done</p>
                </div>
                <button type="button" className="text-button" onClick={skip}>Skip</button>
            </div>
            <div className="step-lines setup-lines">
                {steps.map((step) => <span key={step.text} className={step.done ? "done" : ""}></span>)}
            </div>
            <ul className="setup-list">
                {steps.map((step) => (
                    <li key={step.text} className={step.done ? "setup-step setup-done" : "setup-step"}>
                        <span className="setup-tick">{step.done && <Check size={14} />}</span>
                        <div className="setup-text">
                            <strong>{step.text}</strong>
                            <span className="subtext">{step.note}</span>
                        </div>
                        {!step.done && (
                            step.to.startsWith("#")
                                ? <a href={step.to} className="button button-outline button-small" onClick={scrollToGoal}>Start</a>
                                : <Link to={step.to} className="button button-outline button-small">Start</Link>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

// a tip that shows once, like the coach marks in figma
export function Tip({ id, children }) {
    const [show, setShow] = useState(false);

    useEffect(() => {
        let stillHere = true;
        loadSeen().then((seen) => {
            if (stillHere) setShow(!seen.includes(id) && !seen.includes("all"));
        });
        return () => { stillHere = false; };
    }, [id]);

    if (!show) return null;

    function close(tip) {
        markSeen(tip);
        setShow(false);
    }

    return (
        <div className="tip-card" role="note">
            <span className="tip-icon"><Lightbulb size={18} /></span>
            <div className="tip-text">
                <strong>Tip</strong>
                <p>{children}</p>
                <div className="tip-buttons">
                    <button type="button" className="button button-green button-small" onClick={() => close(id)}>Got it</button>
                    <button type="button" className="text-button" onClick={() => close("all")}>Skip all tips</button>
                </div>
            </div>
            <button type="button" className="sheet-close tip-close" aria-label="Close tip" onClick={() => close(id)}><X size={18} /></button>
        </div>
    );
}

// the Getting started card in Help, brings the checklist and tips back
export function ReplayCard() {
    const role = localStorage.getItem("userRole");
    const [done, setDone] = useState(false);

    async function replay() {
        await replayTips();
        setDone(true);
    }

    return (
        <div className="card guide-card">
            <h3><Lightbulb size={20} /> Getting started</h3>
            <p>{role === "staff" ? "See the tips again on each page." : "See the setup checklist and the tips on each page again."}</p>
            {done
                ? <p className="found-message"><Check size={18} /> Done, they'll show again</p>
                : <button type="button" className="button button-outline button-small" onClick={replay}>{role === "staff" ? "Replay tips" : "Replay checklist and tips"}</button>}
        </div>
    );
}
