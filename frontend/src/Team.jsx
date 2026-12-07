import { useState, useEffect } from "react";
import Layout from "./Layout";
import { authorizationHeaders, shortDate } from "./api";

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
    const [copied, setCopied] = useState(false);

    // load the people and the restaurant details once when the page opens
    useEffect(() => {
        fetch('http://localhost:3001/api/team', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTeam(data));

        fetch('http://localhost:3001/api/myRestaurant', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRestaurant(data));
    }, []);

    // copy the invite code and change the button to say Copied
    function copyCode() {
        navigator.clipboard.writeText(restaurant.inviteCode);
        setCopied(true);
    }

    return (
        <Layout title="Team">
            <h1>Team</h1>
            <p className="page-note">{team.length} {team.length === 1 ? "person" : "people"} in your restaurant.</p>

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
                        <div className="subtext phone-hide">{recordsText(person)}</div>
                    </div>
                ))}
            </div>

            {/* the same invite code box as the overview, so new staff can join */}
            {restaurant && (
                <div className="card">
                    <h3>Add staff</h3>
                    <p className="subtext">Share this code with new staff. They pick Staff when they sign up and type it in to join {restaurant.restaurantName}.</p>
                    <div className="invite-card">
                        <span className="invite-code" data-tip="New staff pick Staff when they sign up and type this code to join">{restaurant.inviteCode}</span>
                        <button type="button" className="button button-outline" onClick={copyCode}>{copied ? "Copied" : "Copy code"}</button>
                    </div>
                </div>
            )}
        </Layout>
    );
}

export default Team;