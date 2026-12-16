import { useState, useEffect } from "react";
import Layout from "./Layout";
import { authorizationHeaders, shortDate, apiUrl } from "./api";
import { Sheet } from "./AccountParts";
import { Check, Link2, UserMinus } from "lucide-react";

// shows the first letters of the users name
function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

// "5 records · last 6 Dec" or "No records yet"
function recordsText(person) {
    if (person.totalRecords === 0) return "No records yet";
    return `${person.totalRecords} ${person.totalRecords === 1 ? "record" : "records"} · last ${shortDate(person.lastRecord)}`;
}

// manager page with everyone in the restaurant and the invite code for new staff
function Team() {
    const [team, setTeam] = useState([]);
    const [restaurant, setRestaurant] = useState(null);
    const [copied, setCopied] = useState("");
    const [removing, setRemoving] = useState(null);
    const [message, setMessage] = useState("");

    function loadTeam() {
        fetch(`${apiUrl}/api/team`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTeam(Array.isArray(data) ? data : []));
    }

    // load the people and the restaurant details once when the page opens
    useEffect(() => {
        loadTeam();

        fetch(`${apiUrl}/api/myRestaurant`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRestaurant(data && !data.error ? data : null));
    }, []);

    // the link opens sign up with the code already filled in
    const inviteLink = restaurant ? `${window.location.origin}/signup?invite=${restaurant.inviteCode}` : "";

    // copy the invite code or the link and change that button to say Copied
    function copy(what) {
        navigator.clipboard.writeText(what === "link" ? inviteLink : restaurant.inviteCode);
        setCopied(what);
    }

    return (
        <Layout title="Team">
            <h1>Team</h1>
            <p className="page-note">{team.length} {team.length === 1 ? "person" : "people"} in your restaurant.</p>
            {message && <p className="found-message"><Check size={18} /> {message}</p>}

            <div className="list-card">
                {team.length === 0 && <p className="subtext list-empty">Nobody has joined yet.</p>}

                {team.map((person) => (
                    <div key={person.id} className="list-row">
                        <div className="row-left">
                            <span className="avatar avatar-small" data-tip={person.userRole === "manager" ? "Manager, can see everything and record purchases" : `Staff in ${person.workArea}, can record waste and see their own records`}>{initialsOf(person.userName)}</span>
                            <div>
                                <strong>{person.userName}</strong>
                                {/* managers have no work area, so only staff show one */}
                                <div className="subtext">{person.userRole === "manager" ? "Manager" : `Staff · ${person.workArea}`}</div>
                                {/* on a phone the records line goes under the name, there is no room next to it */}
                                <div className="subtext phone-only-text">{recordsText(person)}</div>
                            </div>
                        </div>
                        <div className="row-end">
                            <div className="subtext phone-hide">{recordsText(person)}</div>
                            {person.userRole === "staff" && (
                                <button type="button" className="icon-button" aria-label={`Remove ${person.userName}`} data-tip="Remove from the team" onClick={() => { setMessage(""); setRemoving(person); }}>
                                    <UserMinus size={18} />
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* the same invite code box as the overview, so new staff can join */}
            {restaurant && (
                <div className="card">
                    <h3>Add staff</h3>
                    <p className="subtext">Send new staff the invite link, it opens sign up with the code filled in. Or share the code and they type it in to join {restaurant.restaurantName}.</p>
                    <div className="invite-card">
                        <span className="invite-code" data-tip="New staff pick Staff when they sign up and type this code to join">{restaurant.inviteCode}</span>
                        <button type="button" className="button button-outline" onClick={() => copy("code")}>{copied === "code" ? "Copied" : "Copy code"}</button>
                    </div>
                    <button type="button" className="button button-green button-small invite-link-button" onClick={() => copy("link")}>
                        <Link2 size={18} /> {copied === "link" ? "Link copied" : "Copy invite link"}
                    </button>
                </div>
            )}

            {removing && (
                <RemoveStaff
                    person={removing}
                    onClose={() => setRemoving(null)}
                    onDone={(text) => { setRemoving(null); setMessage(text); loadTeam(); }}
                />
            )}
        </Layout>
    );
}

// asks first, because they can not log in any more after this
function RemoveStaff({ person, onClose, onDone }) {
    const [response, setResponse] = useState("");

    async function remove(event) {
        event.preventDefault();
        const result = await fetch(`${apiUrl}/api/team/${person.id}`, {
            method: "DELETE",
            headers: authorizationHeaders(),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        onDone(data.message);
    }

    return (
        <Sheet title={`Remove ${person.userName}?`} onClose={onClose} onSubmit={remove} response={response} saveText="Remove" danger>
            <p className="subtext">They won't be able to log in or record waste any more. The {person.totalRecords} {person.totalRecords === 1 ? "record" : "records"} they made stay in your figures.</p>
        </Sheet>
    );
}

export default Team;