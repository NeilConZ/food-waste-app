import { useState, useEffect } from "react";
import { Check, CircleAlert } from "lucide-react";
import Layout from "./Layout";
import { authorizationHeaders, apiUrl } from "./api";
import { AccountCard, ProfileCard, Sheet } from "./AccountParts";

// manager settings
function Settings() {
    const [restaurantName, setRestaurantName] = useState("");
    const [restaurantType, setRestaurantType] = useState("Casual dining");
    const [currency, setCurrency] = useState("GBP");
    const [menu, setMenu] = useState("");
    const [inviteCode, setInviteCode] = useState("");
    const [response, setResponse] = useState("");
    const [saved, setSaved] = useState(false);
    const [codeMessage, setCodeMessage] = useState("");
    // asks first, because the old code and invite links stop working
    const [confirmingCode, setConfirmingCode] = useState(false);

    // fill the form with the details that are saved now
    useEffect(() => {
        fetch(`${apiUrl}/api/myRestaurant`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => {
            setRestaurantName(data.restaurantName);
            setRestaurantType(data.restaurantType);
            setCurrency(data.currency);
            setMenu(data.menu || "");
            setInviteCode(data.inviteCode);
        });
    }, []);

    // save the details
    async function saveDetails(event) {
        event.preventDefault();
        setSaved(false);

        if (restaurantName.trim() === "") {
            setResponse("Please enter your restaurant name");
            return;
        }

        const result = await fetch(`${apiUrl}/api/myRestaurant`, {
            method: "PUT",
            headers: { "Content-Type": "application/json", ...authorizationHeaders() },
            body: JSON.stringify({ restaurantName, restaurantType, currency, menu }),
        });
        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        localStorage.setItem("restaurantName", data.restaurantName);
        localStorage.setItem("currency", data.currency);
        setResponse("");
        setSaved(true);
    }

    // ask for a new code, the old one stops working
    async function newCode(event) {
        event.preventDefault();
        const result = await fetch(`${apiUrl}/api/myRestaurant/newCode`, {
            method: "POST",
            headers: authorizationHeaders(),
        });
        const data = await result.json();

        setConfirmingCode(false);
        if (result.ok) {
            setInviteCode(data.inviteCode);
            setCodeMessage("New code made. The old code no longer works.");
        }
    }

    return (
        <Layout title="Settings">
            <div className="settings-page">
            <h1>Settings</h1>

            <form onSubmit={saveDetails} className="card form-card" noValidate>
                <h3>Restaurant details</h3>

                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response}</strong>
                    </div>
                )}
                {saved && <div className="found-message"><Check size={18} /> Restaurant details saved</div>}

                <div className="field">
                    <label htmlFor="settings-name">Restaurant name</label>
                    <input id="settings-name" maxLength={60} value={restaurantName} onChange={(event) => setRestaurantName(event.target.value)} />
                </div>

                <div className="two-columns">
                    <div className="field">
                        <label htmlFor="settings-type">Type</label>
                        <select id="settings-type" value={restaurantType} onChange={(event) => setRestaurantType(event.target.value)}>
                            <option>Casual dining</option>
                            <option>Fine dining</option>
                            <option>Cafe</option>
                            <option>Pub</option>
                            <option>Takeaway</option>
                        </select>
                    </div>

                    <div className="field">
                        <label htmlFor="settings-currency">Currency</label>
                        <select id="settings-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
                            <option value="GBP">£ GBP</option>
                            <option value="EUR">€ EUR</option>
                            <option value="USD">$ USD</option>
                        </select>
                    </div>
                </div>
                {/* optional, the kitchen assistant uses it so its ideas fit the menu */}
                <div className="field">
                    <label htmlFor="settings-menu">What you serve (optional)</label>
                    <input id="settings-menu" maxLength={200} placeholder="e.g. Burgers, fries and milkshakes" value={menu} onChange={(event) => setMenu(event.target.value)} />
                    <span className="subtext">Helps the kitchen assistant suggest deals and dishes that fit your menu.</span>
                </div>

                <button type="submit" className="button button-green">Save</button>
            </form>

            <div className="card">
                <h3>Staff invite code</h3>
                <p className="subtext">If the code has been shared with the wrong people, make a new one. Staff who have already joined stay in your team.</p>
                {codeMessage && <div className="found-message"><Check size={18} /> {codeMessage}</div>}
                <div className="invite-card">
                    <span className="invite-code" data-tip="New staff type this code when they sign up. Making a new one stops the old one working.">{inviteCode}</span>
                    <button type="button" className="button button-outline" onClick={() => { setCodeMessage(""); setConfirmingCode(true); }}>Make new code</button>
                </div>
            </div>

            {confirmingCode && (
                <Sheet title="Make a new code?" onClose={() => setConfirmingCode(false)} onSubmit={newCode} response="" saveText="Make new code">
                    <p className="subtext">The old code and any invite links that use it will stop working. Staff who have already joined stay in your team.</p>
                </Sheet>
            )}

            {/* figma M8 has the account buttons under the restaurant, the profile card is extra */}
            <ProfileCard subtitle="Manager" />
            <AccountCard />
            </div>
        </Layout>
    );
}

export default Settings;