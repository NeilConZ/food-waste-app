import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CalendarCheck, CircleAlert, Clock, PackageX, Target, TriangleAlert, ClipboardList, Plus } from "lucide-react";
import { authorizationHeaders, daysLeft, moneyFormat, apiUrl } from "./api";

// gets a list from the backend, or an empty list if it fails
async function getList(path) {
    try {
        const result = await fetch(`${apiUrl}/api/${path}`, { headers: authorizationHeaders() });
        const data = await result.json();
        return result.ok ? data : null;
    } catch {
        return null;
    }
}

// the goal line, the same rule as the goal card
function goalNote(goal, link) {
    if (!goal || goal.goalPercent === null || goal.usualWeek <= 0) return null;
    const target = goal.usualWeek * (1 - goal.goalPercent / 100);
    if (goal.thisWeek > target) {
        return { id: `goal-over-${goal.weekStart}`, tone: "red", icon: <Target size={18} />, text: `Above your waste less goal this week (${moneyFormat(goal.thisWeek)} of ${moneyFormat(target)})`, to: link };
    }
    return { id: `goal-ok-${goal.weekStart}-${Math.round(goal.thisWeek)}`, tone: "green", icon: <Target size={18} />, text: `On track for ${goal.goalPercent}% less waste this week`, to: link };
}

// works out the notifications from the data the app already has, figma H25, M16 and S14
async function loadNotes(role) {
    const notes = [];
    const today = new Date().toISOString().slice(0, 10);

    if (role === "household") {
        // reminders follow Settings: off means only the past use-by warning, and how many days before
        const household = await getList("myHousehold");
        const remindersOn = !household || household.useByReminder === 1;
        const reminderDays = household && household.reminderDays ? household.reminderDays : 2;
        const packs = (await getList("housePurchases")) || [];
        for (const pack of packs.filter((p) => p.quantityLeft > 0 && p.useByDate)) {
            const days = daysLeft(pack.useByDate);
            const to = `/household/myFood/${pack.id}`;
            if (days < 0 && pack.dateType === "Use-by") {
                notes.push({ id: `past-${pack.id}`, tone: "red", icon: <CircleAlert size={18} />, text: `${pack.foodItem} is past its use-by. Don't eat it, record it as waste.`, to });
            } else if (!remindersOn) {
                continue;
            } else if (days === 0) {
                notes.push({ id: `today-${pack.id}`, tone: "amber", icon: <TriangleAlert size={18} />, text: `${pack.foodItem}: ${pack.dateType === "Use-by" ? "use by" : "best before"} today`, to });
            } else if (days > 0 && days <= reminderDays) {
                // use-by is about safety and best-before is about quality, so they are worded differently
                const kind = pack.dateType === "Use-by" ? "use by" : "best before";
                notes.push({ id: `soon-${pack.id}-${days}`, tone: "amber", icon: <Clock size={18} />, text: `${pack.foodItem}: ${kind} in ${days} ${days === 1 ? "day" : "days"}`, to });
            }
        }
        const goal = goalNote(await getList("houseGoal"), "/household");
        if (goal) notes.push(goal);
    }

    if (role === "manager") {
        const records = (await getList("waste")) || [];
        const todays = records.filter((record) => record.wasteDate === today);
        if (todays.length > 0) {
            const cost = todays.reduce((total, record) => total + record.foodQuantity * record.unitPrice, 0);
            notes.push({ id: `today-${today}-${todays.length}`, tone: "grey", icon: <ClipboardList size={18} />, text: `${todays.length} waste ${todays.length === 1 ? "record" : "records"} today · ${moneyFormat(cost)}`, to: "/restaurant/manager/records" });
        }
        const items = (await getList("items")) || [];
        for (const item of items.filter((i) => i.remainingStock <= 0)) {
            notes.push({ id: `out-${item.id}`, tone: "amber", icon: <PackageX size={18} />, text: `${item.foodItem} is out of stock. Record a purchase when it comes in.`, to: "/restaurant/manager/purchases" });
        }
        const goal = goalNote(await getList("teamGoal"), "/restaurant/manager");
        if (goal) notes.push(goal);
    }

    if (role === "staff") {
        const mine = (await getList("waste/mine")) || [];
        const todays = mine.filter((record) => record.wasteDate === today);
        if (todays.length === 0) {
            notes.push({ id: `none-${today}`, tone: "amber", icon: <Plus size={18} />, text: "No waste recorded today. Threw something away? Record it before the end of your shift.", to: "/restaurant/staff/record" });
        } else {
            notes.push({ id: `done-${today}-${todays.length}`, tone: "green", icon: <ClipboardList size={18} />, text: `You've recorded ${todays.length} ${todays.length === 1 ? "item" : "items"} today. Thanks!`, to: "/restaurant/staff/records" });
        }
    }
    // the weekly summary is ready on Home or Overview
    if (role === "household" || role === "manager") {
        const summary = await getList("weeklySummary");
        if (summary && summary.hasData) {
            notes.push({ id: `summary-${summary.weekStart}`, tone: "grey", icon: <CalendarCheck size={18} />, text: `Your weekly summary is ready: ${moneyFormat(summary.lastWeek)} wasted last week`, to: role === "household" ? "/household" : "/restaurant/manager" });
        }
    }

    // the most urgent first: red, then amber, then the rest
    const order = { red: 0, amber: 1, grey: 2, green: 3 };
    return notes.sort((a, b) => order[a.tone] - order[b.tone]);
}

// the bell in the top bar, the number shows notifications you have not opened yet
function Notifications() {
    const role = localStorage.getItem("userRole");
    const [notes, setNotes] = useState([]);
    const [open, setOpen] = useState(false);
    const [seen, setSeen] = useState(() => JSON.parse(localStorage.getItem("seenNotes") || "[]"));
    const boxRef = useRef(null);

    useEffect(() => {
        loadNotes(role).then(setNotes);
    }, [role]);

    // closes when you click somewhere else or press Esc
    useEffect(() => {
        if (!open) return;
        function clickedOutside(event) {
            if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
        }
        function pressedKey(event) {
            if (event.key === "Escape") setOpen(false);
        }
        document.addEventListener("mousedown", clickedOutside);
        document.addEventListener("keydown", pressedKey);
        return () => {
            document.removeEventListener("mousedown", clickedOutside);
            document.removeEventListener("keydown", pressedKey);
        };
    }, [open]);

    const unseen = notes.filter((note) => !seen.includes(note.id)).length;

    // opening the bell counts as seeing them all
    function toggle() {
        if (!open) {
            const ids = notes.map((note) => note.id);
            localStorage.setItem("seenNotes", JSON.stringify(ids));
            setSeen(ids);
        }
        setOpen(!open);
    }

    return (
        <div className="notes" ref={boxRef}>
            <button type="button" className="icon-button" onClick={toggle} aria-expanded={open} aria-label={unseen ? `Notifications, ${unseen} new` : "Notifications"} data-tip={open ? undefined : unseen ? `${unseen} new ${unseen === 1 ? "notification" : "notifications"}` : "Notifications"}>
                <Bell size={20} />
                {unseen > 0 && <span className="notes-count">{unseen}</span>}
            </button>
            {open && (
                <div className="notes-panel" role="dialog" aria-label="Notifications">
                    <strong className="notes-title">Notifications</strong>
                    {notes.length === 0 && <p className="subtext notes-empty">You're all caught up.</p>}
                    {notes.map((note) => (
                        <Link key={note.id} to={note.to} className={`notes-row notes-${note.tone}`} onClick={() => setOpen(false)}>
                            <span className="notes-icon">{note.icon}</span>
                            <span>{note.text}</span>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Notifications;
