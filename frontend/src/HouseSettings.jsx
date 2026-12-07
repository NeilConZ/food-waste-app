import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Pencil } from "lucide-react";
import Layout from "./Layout";
import { AccountCard, ProfileCard, Sheet } from "./AccountParts";
import { authorizationHeaders } from "./api";

// household settings, figma H17: profile, reminders and account
// the Household card is extra, so the name and people from sign up can be changed
function HouseSettings() {
    const [household, setHousehold] = useState(null);
    const [editingHousehold, setEditingHousehold] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch("http://localhost:3001/api/myHousehold", { headers: authorizationHeaders() })
        .then((result) => result.ok ? result.json() : null)
        .then((data) => setHousehold(data));
    }, []);

    // saves straight away when a reminder box is ticked or unticked
    async function saveHousehold(changes) {
        const result = await fetch("http://localhost:3001/api/myHousehold", {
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
                            <input type="checkbox" checked={household.useByReminder === 1} onChange={reminderChanged} /> 2 days before a use-by date
                        </label>
                        <p className="subtext">Shows food that needs eating first at the top of your Home page.</p>
                    </div>
                )}

                <AccountCard onDelete={() => setDeleting(true)} />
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
            {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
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

// figma H26, asks for the password because it can not be undone
function DeleteAccount({ onClose }) {
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [response, setResponse] = useState("");

    async function deleteAccount(event) {
        event.preventDefault();
        if (password === "") {
            setResponse("Please enter your password.");
            return;
        }
        const result = await fetch("http://localhost:3001/api/me", {
            method: "DELETE",
            headers: authorizationHeaders(),
            body: JSON.stringify({ password }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        localStorage.clear();
        navigate("/");
    }

    return (
        <Sheet title="Delete your account?" onClose={onClose} onSubmit={deleteAccount} response={response} saveText="Delete account" danger>
            <p className="subtext">This permanently removes your household's food and waste records.</p>
            <div className="field">
                <label htmlFor="delete-password">Password</label>
                <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
        </Sheet>
    );
}

export default HouseSettings;
