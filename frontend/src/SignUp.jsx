import { useState } from "react";
import {Link, useNavigate} from "react-router-dom";
import Logo from "./Logo";

function SignUp() {

    const [step, setStep] = useState("account");
    const [userName, setUserName] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [AgreedTerms, setAgreedTerms] = useState(false);
    const [response, setResponse] = useState("");
    const[accountType, setAccountType] = useState("");
    const[userRole, setUserRole] = useState("");

    //household step
    const [householdName, setHouseholdName] = useState("");
    const [householdPeople, setHouseholdPeople] = useState("2");
    const [useByDateReminder, setUseByDateReminder] = useState(true);

    //manager step
    const [restaurantName, setRestaurantName] = useState("");
    const [restaurantType, setRestaurantType] = useState("Casual dining");
    const [currency, setCurrency] = useState("GBP");

    //staff step
    const [inviteCode, setInviteCode] = useState("");
    const [foundRestaurant, setFoundRestaurant] = useState("");
    const [workArea, setWorkArea] = useState("Kitchen");

    const [newInviteCode, setNewInviteCode] = useState("");





    const navigate = useNavigate();


    function afterAccount(event) {
        event.preventDefault();

        if(userName.trim() === "" || userEmail.trim() === "" || userPassword === "" ) {
            setResponse("please fill in every field.");
            return;
        }

        if (userPassword.length <8){
            setResponse("Password must be atleast 8 characters");
            return;
        }

         if (!AgreedTerms){
            setResponse("Please agree to the terms and privacy policy.");
            return;
        }

        setResponse("");
        setStep("type");

        
    }

    function chooseType(type) {
        setAccountType(type);
        if (type === "household") {
            setStep ("household");
        } else {
            setStep("role");
        }
    }

    function chooseRole(role) {
        setUserRole(role);
        if (role === "manager") {
            setStep("restaurant");
        } else {
            setStep("join");
        }
    }

    async function inviteCodeCheck(code) {
        setInviteCode(code);

        if (code.trim().length < 7) {
            setFoundRestaurant("");
            return;
        }

        const result = await fetch(`http://localhost:3001/api/restaurants/${code.trim()}`);

        if (result.ok) {
            const data = await result.json();
            setFoundRestaurant(data.restaurantName);
            setResponse("")
        } else {
            setFoundRestaurant("");
        }
    }

    async function accountCreation(event) {
        event.preventDefault();

        if (userRole === "manager" && restaurantName.trim() === "") {
            setResponse("please enter your restaurant name.");
            return;
        }

        if (userRole === "staff" && !foundRestaurant) {
            setResponse("please enter a valid invite code.");
            return;
        }

        const result = await fetch("http://localhost:3001/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                userName: userName.trim(),
                userEmail: userEmail.trim(),
                userPassword,
                accountType,
                userRole,
                restaurantName: restaurantName.trim(),
                restaurantType,
                currency,
                inviteCode: inviteCode.trim(),
                workArea,
            }),
        });

        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        setResponse("");

        if (userRole === "manager") {
            setNewInviteCode(data.inviteCode);
            setStep("ready");
        } else {
            navigate("/login");
        }

    }

    function copyCode() {
        navigator.clipboard.writeText(newInviteCode);
        setResponse("Code copied.")
    }

    async function viewOverview() {
        const result = await fetch("http://localhost:3001/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userEmail: userEmail.trim(), userPassword }),
        });

        const data = await result.json();

        if (!result.ok) {
            navigate("/login");
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);
        navigate("/restaurant/manager");
    }

    return(
        <div className="login">
            <div className="login-panel">
               
                <div className="logo"><Logo light /></div>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>

            <div className="login-main">
            {step === "account" && (
                <form className="login-form" onSubmit={afterAccount}>
                    <Link to="/" className="back-link">← Back</Link>
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 1 of 3 · Account </p>
                    <h1>Create your account</h1>
                    
                    {response && <div className="error-message">{response}</div>}

                    <div className="field">
                        <label>Full name</label>
                        <input value={userName} onChange={(event) => setUserName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label>Email address</label>
                        <input type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                    </div>

                    <div className="field">
                        <label>Password</label>
                        <input type="password" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />
                        <p className="hint">At least 8 characters</p>
                    </div>

                    <label className="checkbox">
                        <input type="checkbox" checked={AgreedTerms} onChange={(event) => setAgreedTerms(event.target.checked)} />
                        I agree to the Terms and Privacy Policy                    
                    </label>


                    <button type="submit" className="button button-green">Continue</button>

                    <p className="login-footer">Have an account? <Link to="/login">Log in</Link></p>
                </form>
            )}

            {step === "type" && (
                <div className="login-form">
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 2 of 3 · Account type </p>
                    <h1>How will you use CashCrumb?</h1>

                    <button type="button" className="choice" onClick={() => chooseType("household")}>
                        <strong>Household</strong>
                        <span>Track food at home and waste less.</span>
                    </button>

                    <button type="button" className="choice" onClick={() => chooseType("restaurant")}>
                        <strong>Restaurant</strong>
                        <span>Record and monitor kitchen waste.</span>
                    </button>

                    <button type="button" className="back-button" onClick={() => setStep("account")}>← Back</button>
                </div>

            )}

            {step === "role" && (
                <div className="login-form">
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 2 of 3 · Your Role </p>
                    <h1>What's your role?</h1>

                    <button type="button" className="choice" onClick={() => chooseRole("manager")}>
                        <strong>Manager / Owner</strong>
                        <span>Set up the restaurant, review all records, costs, trends and insights.</span>
                    </button>

                    <button type="button" className="choice" onClick={() => chooseRole("staff")}>
                        <strong>Staff</strong>
                        <span>Record waste and view the records. Requires an invite code.</span>
                    </button>

                    <button type="button" className="back-button" onClick={() => setStep("type")}>← Back</button>
                </div>
            )}

            {step === "household" && (
                <form className="login-form" onSubmit={accountCreation}>
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 3 of 3 · Household </p>
                    <h1>Your household</h1>

                    {response && <div className="error-message">{response}</div>}


                     <div className="field">
                        <label>Household name</label>
                        <input value={householdName} placeholder="e.g. The Watsons" onChange={(event) => setHouseholdName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label>People</label>
                        <select value={householdPeople} onChange={(event) => setHouseholdPeople(event.target.value)}>
                            <option value="1">1 person</option>
                            <option value="2">2 people</option>
                            <option value="3">3 people</option>
                            <option value="4">4 people</option>
                            <option value="5">5 people or more</option>
                        </select>
                    </div>

                    <label className="checkbox">
                        <input type="checkbox" checked={useByDateReminder} onChange={(event) => setUseByDateReminder(event.target.checked)} />
                        Remind me 2 days before a use-by date                    
                    </label>

                    <button type="submit" className="button button-green">Continue</button>

                    <button type="button" className="back-button" onClick={() => setStep("type")}>← Back</button>
                </form>
            )}

            {step === "restaurant" && (
                <form className="login-form" onSubmit={accountCreation}>
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 3 of 3 · Restaurant </p>
                    <h1>Your restaurant</h1>

                    {response && <div className="error-message">{response}</div>}

                    <div className="field">
                        <label>Restaurant name</label>
                        <input value={restaurantName} placeholder="e.g. The Green Fork" onChange={(event) => setRestaurantName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label>Type</label>
                        <select value={restaurantType} onChange={(event) => setRestaurantType(event.target.value)}>
                            <option>Casual dining</option>
                            <option>Fine dining</option>
                            <option>Cafe</option>
                            <option>Pub</option>
                            <option>Takeaway</option>
                        </select>
                    </div>

                    <div className="field">
                        <label>Currency</label>
                        <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
                            <option value="GBP">£ GBP</option>
                            <option value="EUR">€ EUR</option>
                            <option value="USD">$ USD</option>
                        </select>
                    </div>

                    <button type="submit" className="button button-green">Create restaurant</button>

                    <button type="button" className="back-button" onClick={() => setStep("role")}>← Back</button>
                </form>
            )}

            {step === "join" && (
                <form className="login-form" onSubmit={accountCreation}>
                    <div className="logo"><Logo /></div>
                    <p className="step-label">Step 3 of 3 · Join </p>
                    <h1>Join your restaurant</h1>
                    <p className="subtext">Enter your restaurant code from your manager.</p>

                    {response && <div className="error-message">{response}</div>}

                    <div className="field">
                        <label>Invite Code</label>
                        <input value={inviteCode} placeholder="e.g. GF-5362" onChange={(event) => inviteCodeCheck(event.target.value)} />
                    </div>

                    {foundRestaurant && <div className="found-message">✓ {foundRestaurant} </div>}

                    <div className="field">
                        <label>Where do you work?</label>
                        <select value={workArea} onChange={(event) => setWorkArea(event.target.value)}>
                            <option>Kitchen</option>
                            <option>Front of house</option>
                            <option>Bar</option>
                        </select>
                    </div>

                    <button type="submit" className="button button-green">Join restaurant</button>

                    <button type="button" className="back-button" onClick={() => setStep("role")}>← Back</button>
                </form>
            )}

            {step === "ready" && (
                <div className="login-form">
                    <div className="logo"><Logo /></div>
                    <h1>{restaurantName} is ready</h1>
                    <p className="subtext">Share this code with your staff so they can join.</p>

                    <div className="invite-box">
                        <span className="invite-code">{newInviteCode}</span>
                        <button type="button" className="button button-white" onClick={copyCode}>Copy</button>
                    </div>

                    {response && <div className="found-message">{response}</div>}

                    <button type="submit" className="button button-green" onClick={viewOverview}> Go to Overview</button>
                    </div>
            )}
            </div>
        </div>

        
    );

}
        
export default SignUp;