import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, CircleAlert, LogOut, Trash2, X } from "lucide-react";
import Layout from "./Layout";
import AccountCards from "./AccountCards";
import { authorizationHeaders } from "./api";

// household settings, figma H17: profile, household, reminders and the account buttons
function HouseSettings() {
    const navigate = useNavigate();
    const [householdName, setHouseholdName] = useState("");
    const [householdPeople, setHouseholdPeople] = useState("2");
    const [useByReminder, setUseByReminder] = useState(true);
    const [response, setResponse] = useState("");
    const [saved, setSaved] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetch("http://localhost:3001/api/myHousehold", { headers: authorizationHeaders() })
        .then((result) => result.ok ? result.json() : null)
        .then((data) => {
            if (!data) return;
            setHouseholdName(data.householdName);
            setHouseholdPeople(String(data.householdPeople));
            setUseByReminder(data.useByReminder === 1);
        });
    }, []);

    async function saveHousehold(event) {
        event.preventDefault();
        setSaved(false);
        setResponse("");

        if (householdName.trim() === "") {
            setResponse("Please enter the name of your household");
            return;
        }

        const result = await fetch("http://localhost:3001/api/myHousehold", {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ householdName, householdPeople, useByReminder }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        // the top bar shows the household name
        localStorage.setItem("householdName", data.householdName);
        setSaved(true);
    }

    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    return (
        <Layout title="Settings">
            <div className="settings-page">
            <h1>Settings</h1>

            <AccountCards />

            <form onSubmit={saveHousehold} className="card form-card" noValidate>
                <h3>Household</h3>
                {response && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{response}</strong></div>}
                {saved && <div className="found-message"><Check size={18} /> Household saved</div>}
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
                </div>
                <h3>Reminders</h3>
                <label className="checkbox">
                    <input type="checkbox" checked={useByReminder} onChange={(event) => setUseByReminder(event.target.checked)} /> 2 days before a use-by date
                </label>
                <p className="subtext">Shows the Use soon list on your Home page.</p>
                <button type="submit" className="button button-green">Save</button>
            </form>

            <div className="card">
                <h3>Account</h3>
                <div className="account-buttons">
                    <button type="button" className="button button-outline" onClick={logOut}><LogOut size={18} /> Sign out</button>
                    <button type="button" className="delete-button" onClick={() => setDeleting(true)}><Trash2 size={18} /> Delete account</button>
                </div>
            </div>

            </div>

            {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
        </Layout>
    );
}

// asks for the password before deleting, because it can not be undone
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
        <div className="sheet-backdrop">
            <form onSubmit={deleteAccount} className="card form-card sheet" noValidate role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title">
                <div className="sheet-header">
                    <h3 id="delete-account-title">Delete your account?</h3>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>
                <p className="subtext">Your food, waste records and goal will be deleted. This can not be undone.</p>
                {response && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{response}</strong></div>}
                <div className="field">
                    <label htmlFor="delete-password">Password</label>
                    <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
                <div className="sheet-buttons">
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="submit" className="button button-red">Delete account</button>
                </div>
            </form>
        </div>
    );
}

export default HouseSettings;
