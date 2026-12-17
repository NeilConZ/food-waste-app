import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleAlert, Lock, LogOut, Pencil, X } from "lucide-react";
import { authorizationHeaders, apiUrl, initialsOf } from "./api";

// the Profile card from figma H17 and S10: avatar, name, a line under it and Edit profile
export function ProfileCard({ subtitle }) {
    const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
    const [userEmail, setUserEmail] = useState("");
    const [editing, setEditing] = useState(false);

    useEffect(() => {
        fetch(`${apiUrl}/api/me`, { headers: authorizationHeaders() })
        .then((result) => result.json())
        .then((data) => {
            if (data.userName) setUserName(data.userName);
            if (data.userEmail) setUserEmail(data.userEmail);
        });
    }, []);

    return (
        <div className="card">
            <h3>Profile</h3>
            <div className="profile-row">
                <span className="avatar avatar-big">{initialsOf(userName)}</span>
                <div>
                    <strong>{userName}</strong>
                    <div className="subtext">{subtitle || userEmail}</div>
                </div>
            </div>
            <button type="button" className="button button-outline button-small" onClick={() => setEditing(true)}><Pencil size={16} /> Edit profile</button>
            {editing && (
                <EditProfile
                    userName={userName}
                    userEmail={userEmail}
                    onClose={() => setEditing(false)}
                    onSaved={(name) => { setUserName(name); setEditing(false); }}
                />
            )}
        </div>
    );
}

// figma H22, only the name can change because the email is how you log in
function EditProfile({ userName, userEmail, onClose, onSaved }) {
    const [name, setName] = useState(userName);
    const [response, setResponse] = useState("");

    async function save(event) {
        event.preventDefault();
        if (name.trim() === "") {
            setResponse("Please enter your name.");
            return;
        }
        const result = await fetch(`${apiUrl}/api/me`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ userName: name }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        // the top bar reads the name from here
        localStorage.setItem("userName", data.userName);
        window.dispatchEvent(new Event("namechange"));
        onSaved(data.userName);
    }

    return (
        <Sheet title="Edit profile" onClose={onClose} onSubmit={save} response={response} saveText="Save">
            <div className="field">
                <label htmlFor="profile-name">Full name</label>
                <input id="profile-name" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="field">
                <label htmlFor="profile-email">Email address</label>
                <input id="profile-email" value={userEmail} readOnly />
                <span className="subtext">You log in with this, so it can't be changed.</span>
            </div>
        </Sheet>
    );
}

// figma H21, the old password first then the new one
export function PasswordSheet({ onClose, onDone }) {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [response, setResponse] = useState("");

    async function save(event) {
        event.preventDefault();
        if (currentPassword === "" || newPassword === "") {
            setResponse("Please fill in both passwords.");
            return;
        }
        if (newPassword.length < 8) {
            setResponse("Password must be atleast 8 characters.");
            return;
        }
        const result = await fetch(`${apiUrl}/api/me/password`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        onDone();
    }

    return (
        <Sheet title="Change password" onClose={onClose} onSubmit={save} response={response} saveText="Update password">
            <div className="field">
                <label htmlFor="current-password">Current password</label>
                <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
            </div>
            <div className="field">
                <label htmlFor="new-password">New password</label>
                <input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                <span className="subtext">At least 8 characters</span>
            </div>
        </Sheet>
    );
}

// what happens to your data, shown before you delete the account
const deleteText = {
    household: "This permanently removes your household's food and waste records.",
    staff: "Your account is removed and you can't log in again. The waste you recorded stays in your restaurant's figures, shown as Former staff.",
    manager: "This permanently removes your restaurant, all of its records and purchases, and your staff's accounts. Export your records first if you need them.",
};

// the Account card: change password, sign out and delete account
export function AccountCard() {
    const navigate = useNavigate();
    const [deleting, setDeleting] = useState(false);
    const [changing, setChanging] = useState(false);
    const [changed, setChanged] = useState(false);

    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    return (
        <div className="card">
            <h3>Account</h3>
            {changed && <p className="found-message">Password changed</p>}
            <div className="account-stack">
                <button type="button" className="button button-outline" onClick={() => { setChanged(false); setChanging(true); }}><Lock size={18} /> Change password</button>
                <button type="button" className="button button-outline" onClick={logOut}><LogOut size={18} /> Sign out</button>
                <button type="button" className="delete-button" onClick={() => setDeleting(true)}>Delete account</button>
            </div>
            {changing && <PasswordSheet onClose={() => setChanging(false)} onDone={() => { setChanging(false); setChanged(true); }} />}
            {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
        </div>
    );
}

// figma H26, asks for the password because it can not be undone
function DeleteAccount({ onClose }) {
    const navigate = useNavigate();
    const role = localStorage.getItem("userRole") || "household";
    const [password, setPassword] = useState("");
    const [response, setResponse] = useState("");

    async function deleteAccount(event) {
        event.preventDefault();
        if (password === "") {
            setResponse("Please enter your password.");
            return;
        }
        const result = await fetch(`${apiUrl}/api/me`, {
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
            <p className="subtext">{deleteText[role]}</p>
            <div className="field">
                <label htmlFor="delete-password">Password</label>
                <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
        </Sheet>
    );
}

// a box over the page with a title, the fields, and Cancel and a save button
export function Sheet({ title, onClose, onSubmit, response, saveText, danger, children }) {
    // true while the form is being sent, so a double tap can not send it twice
    const [saving, setSaving] = useState(false);

    async function submit(event) {
        event.preventDefault();
        // already saving, so ignore another tap
        if (saving) return;
        setSaving(true);
        try {
            await onSubmit(event);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="sheet-backdrop">
            <form onSubmit={submit} className="card form-card sheet" noValidate role="dialog" aria-modal="true" aria-label={title}>
                <div className="sheet-header">
                    <h3>{title}</h3>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>
                {response && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{response}</strong></div>}
                {children}
                <div className="sheet-buttons">
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="submit" className={danger ? "button button-red" : "button button-green"} disabled={saving}>{saving ? (danger ? "Deleting..." : "Saving...") : saveText}</button>
                </div>
            </form>
        </div>
    );
}
