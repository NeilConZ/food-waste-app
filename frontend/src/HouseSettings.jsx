import { useEffect, useState } from "react";
import { Check, Pencil } from "lucide-react";
import Layout from "./Layout";
import { AccountCard, ProfileCard, Sheet } from "./AccountParts";
import { authorizationHeaders, apiUrl } from "./api";

// household settings, figma H17: profile, reminders and account
// the Household card is extra, so the name and people from sign up can be changed
function HouseSettings() {
    const [household, setHousehold] = useState(null);
    const [editingHousehold, setEditingHousehold] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch(`${apiUrl}/api/myHousehold`, { headers: authorizationHeaders() })
        .then((result) => result.ok ? result.json() : null)
        .then((data) => setHousehold(data && !data.error ? data : null));
    }, []);

    // saves straight away when a reminder box is ticked or unticked
    async function saveHousehold(changes) {
        const result = await fetch(`${apiUrl}/api/myHousehold`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ ...household, useByReminder: household.useByReminder === 1, ...changes }),
        });
        const data = await result.json();
        if (!result.ok) return data.error;

        // the top bar shows the household name
        localStorage.setItem("householdName", data.householdName);
        setHousehold(data);
        return "";
    }

    async function reminderChanged(event) {
        const checked = event.target.checked;
        const error = await saveHousehold({ useByReminder: checked });
        setMessage(error || (checked ? "Use-by reminders on" : "Use-by reminders off"));
    }

    async function daysChanged(event) {
        const days = Number(event.target.value);
        const error = await saveHousehold({ reminderDays: days });
        setMessage(error || `Reminders ${days} ${days === 1 ? "day" : "days"} before`);
    }

    return (
        <Layout title="Settings">
            <div className="settings-page">
                <h1>Settings</h1>

                <ProfileCard />

                {household && (
                    <div className="card">
                        <div className="details-header">
                            <h3>Household</h3>
                            <button type="button" className="text-button" onClick={() => setEditingHousehold(true)}><Pencil size={16} /> Edit</button>
                        </div>
                        <p className="settings-line">{household.householdName} · {household.householdPeople} {household.householdPeople === 1 ? "person" : "people"}</p>
                    </div>
                )}

                {household && (
                    <div className="card">
                        <h3>Reminders</h3>
                        {message && <p className="found-message"><Check size={18} /> {message}</p>}
                        <label className="checkbox">
                            <input type="checkbox" checked={household.useByReminder === 1} onChange={reminderChanged} /> Remind me before a use-by or best-before date
                        </label>
                        {household.useByReminder === 1 && (
                            <div className="field reminder-days">
                                <label htmlFor="reminder-days">How early</label>
                                <select id="reminder-days" value={household.reminderDays || 2} onChange={daysChanged}>
                                    <option value="1">1 day before</option>
                                    <option value="2">2 days before</option>
                                    <option value="3">3 days before</option>
                                </select>
                            </div>
                        )}
                        <p className="subtext">Food that's due shows at the top of your Home page and in the bell. Food you've used or thrown away doesn't get reminders.</p>
                    </div>
                )}

                <AccountCard />
            </div>

            {editingHousehold && (
                <EditHousehold
                    household={household}
                    onClose={() => setEditingHousehold(false)}
                    onSave={async (changes) => {
                        const error = await saveHousehold(changes);
                        if (!error) setEditingHousehold(false);
                        return error;
                    }}
                />
            )}
        </Layout>
    );
}

function EditHousehold({ household, onClose, onSave }) {
    const [householdName, setHouseholdName] = useState(household.householdName);
    const [householdPeople, setHouseholdPeople] = useState(String(household.householdPeople));
    const [response, setResponse] = useState("");

    async function save(event) {
        event.preventDefault();
        if (householdName.trim() === "") {
            setResponse("Please enter the name of your household");
            return;
        }
        setResponse(await onSave({ householdName, householdPeople }));
    }

    return (
        <Sheet title="Edit household" onClose={onClose} onSubmit={save} response={response} saveText="Save">
            <div className="field">
                <label htmlFor="settings-household">Household name</label>
                <input id="settings-household" maxLength={60} value={householdName} onChange={(event) => setHouseholdName(event.target.value)} />
            </div>
            <div className="field">
                <label htmlFor="settings-people">People</label>
                <select id="settings-people" value={householdPeople} onChange={(event) => setHouseholdPeople(event.target.value)}>
                    <option value="1">1 person</option>
                    <option value="2">2 people</option>
                    <option value="3">3 people</option>
                    <option value="4">4 people</option>
                    <option value="5">5 people or more</option>
                </select>
                <span className="subtext">Recipe ideas are made for this many people.</span>
            </div>
        </Sheet>
    );
}

export default HouseSettings;
