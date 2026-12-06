import { useEffect, useState } from "react";
import { Check, CircleAlert } from "lucide-react";
import { authorizationHeaders } from "./api";

// the Profile and Change password boxes, used on every Settings page
function AccountCards() {
    const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
    const [userEmail, setUserEmail] = useState("");
    const [nameMessage, setNameMessage] = useState("");
    const [nameError, setNameError] = useState("");

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [passwordMessage, setPasswordMessage] = useState("");
    const [passwordError, setPasswordError] = useState("");

    useEffect(() => {
        fetch("http://localhost:3001/api/me", { headers: authorizationHeaders() })
        .then((result) => result.json())
        .then((data) => {
            if (data.userName) setUserName(data.userName);
            if (data.userEmail) setUserEmail(data.userEmail);
        });
    }, []);

    async function saveName(event) {
        event.preventDefault();
        setNameMessage("");
        setNameError("");

        if (userName.trim() === "") {
            setNameError("Please enter your name.");
            return;
        }

        const result = await fetch("http://localhost:3001/api/me", {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ userName }),
        });
        const data = await result.json();
        if (!result.ok) {
            setNameError(data.error);
            return;
        }

        // the top bar reads the name from here
        localStorage.setItem("userName", data.userName);
        window.dispatchEvent(new Event("namechange"));
        setNameMessage("Name saved");
    }

    async function savePassword(event) {
        event.preventDefault();
        setPasswordMessage("");
        setPasswordError("");

        if (currentPassword === "" || newPassword === "") {
            setPasswordError("Please fill in both passwords.");
            return;
        }
        if (newPassword.length < 8) {
            setPasswordError("Password must be atleast 8 characters.");
            return;
        }

        const result = await fetch("http://localhost:3001/api/me/password", {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await result.json();
        if (!result.ok) {
            setPasswordError(data.error);
            return;
        }

        setCurrentPassword("");
        setNewPassword("");
        setPasswordMessage("Password changed");
    }

    return (
        <>
            <form onSubmit={saveName} className="card form-card" noValidate>
                <h3>Profile</h3>
                {nameError && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{nameError}</strong></div>}
                {nameMessage && <div className="found-message"><Check size={18} /> {nameMessage}</div>}
                <div className="field">
                    <label htmlFor="profile-name">Name</label>
                    <input id="profile-name" maxLength={60} value={userName} onChange={(event) => setUserName(event.target.value)} />
                </div>
                <div className="field">
                    <label htmlFor="profile-email">Email</label>
                    <input id="profile-email" value={userEmail} readOnly />
                </div>
                <button type="submit" className="button button-green">Save</button>
            </form>

            <form onSubmit={savePassword} className="card form-card" noValidate>
                <h3>Change password</h3>
                {passwordError && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{passwordError}</strong></div>}
                {passwordMessage && <div className="found-message"><Check size={18} /> {passwordMessage}</div>}
                <div className="field">
                    <label htmlFor="current-password">Current password</label>
                    <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
                </div>
                <div className="field">
                    <label htmlFor="new-password">New password</label>
                    <input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                    <span className="subtext">At least 8 characters</span>
                </div>
                <button type="submit" className="button button-green">Change password</button>
            </form>
        </>
    );
}

export default AccountCards;
