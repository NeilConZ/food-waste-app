import { useEffect, useState } from "react";
import {Link, useNavigate, useSearchParams} from "react-router-dom";
import { House, Store, ChartColumn, ClipboardList, ChevronLeft, CircleAlert, CircleCheck, Check, Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import { apiUrl } from "./api";

// sign up is split into steps on one page and step decides which screen is showing
// first the account, then the account type, then the details for that type
function SignUp() {

    // step 1, the basic account details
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

    // the code the backend makes for a new restaurant, shown on the last screen
    const [newInviteCode, setNewInviteCode] = useState("");
    const [showPassword, setShowPassword] = useState(false);





    const navigate = useNavigate();

    // an invite link from a manager looks like /signup?invite=GF-5362
    // then the person is staff and the code is already filled in
    const [searchParams] = useSearchParams();
    const inviteFromLink = (searchParams.get("invite") || "").trim().toUpperCase();
    const [invitedTo, setInvitedTo] = useState("");

    useEffect(() => {
        if (!inviteFromLink) return;
        fetch(`${apiUrl}/api/restaurants/${encodeURIComponent(inviteFromLink)}`)
            .then((result) => result.ok ? result.json() : null)
            .then((data) => setInvitedTo(data ? data.restaurantName : ""))
            .catch(() => {});
    }, [inviteFromLink]);


    // checks the account details before moving to step 2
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

        // invited staff skip picking the account type and role
        if (invitedTo) {
            setAccountType("restaurant");
            setUserRole("staff");
            inviteCodeCheck(inviteFromLink);
            setStep("join");
            return;
        }

        setStep("type");

        
    }

    // households go straight to their details, restaurants pick a role first
    function chooseType(type) {
        setAccountType(type);
        if (type === "household") {
            setStep ("household");
        } else {
            setStep("role");
        }
    }

    // managers set up a new restaurant, staff join one with a code
    function chooseRole(role) {
        setUserRole(role);
        if (role === "manager") {
            setStep("restaurant");
        } else {
            setStep("join");
        }
    }

    // runs every time staff type in the invite code box
    // once the code is long enough it asks the backend which restaurant it belongs to
    async function inviteCodeCheck(code) {
        setInviteCode(code);

        // a restaurant with a one word name gets a code like N-4821, which is only 6 letters long
        if (code.trim().length < 6) {
            setFoundRestaurant("");
            return;
        }

        const result = await fetch(`${apiUrl}/api/restaurants/${code.trim()}`);

        if (result.ok) {
            const data = await result.json();
            setFoundRestaurant(data.restaurantName);
            setResponse("")
        } else {
            setFoundRestaurant("");
        }
    }

    // the last step for everyone, this makes the account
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

        if (accountType === "household" && householdName.trim() === "") {
            setResponse("Please enter the name of your household.");
            return;
        }

        // send everything, the backend only uses what it needs for this type of account
        const result = await fetch(`${apiUrl}/api/signup`, {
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
                householdName: householdName.trim(),
                householdPeople,
                useByDateReminder,
            }),
        });

        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        setResponse("");

        // managers see their invite code next, everyone else goes to log in
        if (userRole === "manager") {
            setNewInviteCode(data.inviteCode);
            setStep("ready");
        } else {
            navigate("/login");
        }

    }

    // copies the invite code so the manager can send it to their staff
    function copyCode() {
        navigator.clipboard.writeText(newInviteCode);
        setResponse("Code copied.")
    }

    // the Go to Overview button logs the new manager in straight away
    // so they do not have to type their details again
    async function viewOverview() {
        const result = await fetch(`${apiUrl}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userEmail: userEmail.trim(), userPassword }),
        });

        const data = await result.json();

        if (!result.ok) {
            navigate("/login");
            return;
        }


        // clear anything left from the last person on this browser first
        localStorage.clear();

        //displays saved details
        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);
        localStorage.setItem("restaurantName", data.restaurantName || "");
        localStorage.setItem("currency", data.currency || "GBP");
        localStorage.setItem("workArea", data.workArea || "");
        navigate("/restaurant/manager");
    }

    // the bar under "Step 1 of 3", one green line for each step done
    function StepBar({ number, label }) {
        return (
            <div className="stepper">
                <p className="step-label">Step {number} of 3 · {label}</p>
                <div className="step-lines">
                    {[1, 2, 3].map((line) => <span key={line} className={line <= number ? "done" : ""}></span>)}
                </div>
            </div>
        );
    }

    // round white back button, same one the rest of the app uses
    function BackButton({ to }) {
        return (
            <button type="button" className="back-pill" onClick={() => { setResponse(""); setStep(to); }}>
                <ChevronLeft size={20} /> Back
            </button>
        );
    }

    // red box at the top of a form when something is wrong
    const errorBox = response && (
        <div className="error-summary" role="alert">
            <CircleAlert size={20} />
            <strong>{response.charAt(0).toUpperCase() + response.slice(1)}</strong>
        </div>
    );

    return(
        <div className="login">
            <div className="login-panel">

                <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo light /></Link>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>

            <div className="login-main">
            {/* step 1, name, email, password and terms */}
            {step === "account" && (
                <form className="login-form" onSubmit={afterAccount} noValidate>
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={1} label="Account" />
                    <div className="form-heading">
                        <h1>Create your account</h1>
                        {invitedTo && <p className="subtext">You've been invited to join <strong>{invitedTo}</strong> as staff.</p>}
                    </div>

                    {errorBox}

                    <div className="field">
                        <label htmlFor="signup-name">Full name</label>
                        <input id="signup-name" maxLength={60} value={userName} onChange={(event) => setUserName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-email">Email address</label>
                        <input id="signup-email" type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-password">Password</label>
                        <div className="password-box">
                            <input id="signup-password" type={showPassword ? "text" : "password"} value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />
                            <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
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

            {/* step 2, household or restaurant */}
            {step === "type" && (
                <div className="login-form">
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={2} label="Account type" />
                    <div className="form-heading"><h1>How will you use CashCrumb?</h1></div>

                    <div className="choices">
                        <button type="button" className="choice" onClick={() => chooseType("household")}>
                            <span className="choice-icon"><House size={22} /></span>
                            <span className="choice-text">
                                <strong>Household</strong>
                                <span>Track food at home and waste less.</span>
                            </span>
                            <span className="choice-radio"></span>
                        </button>

                        <button type="button" className="choice" onClick={() => chooseType("restaurant")}>
                            <span className="choice-icon"><Store size={22} /></span>
                            <span className="choice-text">
                                <strong>Restaurant</strong>
                                <span>Record and review kitchen waste as a team.</span>
                            </span>
                            <span className="choice-radio"></span>
                        </button>
                    </div>

                    <BackButton to="account" />
                </div>

            )}

            {/* step 2 for restaurants, manager or staff */}
            {step === "role" && (
                <div className="login-form">
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={2} label="Your role" />
                    <div className="form-heading"><h1>What's your role?</h1></div>

                    <div className="choices">
                        <button type="button" className="choice" onClick={() => chooseRole("manager")}>
                            <span className="choice-icon"><ChartColumn size={22} /></span>
                            <span className="choice-text">
                                <strong>Manager / Owner</strong>
                                <span>Set up the restaurant, review all records, costs and trends.</span>
                            </span>
                            <span className="choice-radio"></span>
                        </button>

                        <button type="button" className="choice" onClick={() => chooseRole("staff")}>
                            <span className="choice-icon"><ClipboardList size={22} /></span>
                            <span className="choice-text">
                                <strong>Staff</strong>
                                <span>Record waste and see your own records. Needs an invite code.</span>
                            </span>
                            <span className="choice-radio"></span>
                        </button>
                    </div>

                    <BackButton to="type" />
                </div>
            )}

            {/* step 3 for households, household details */}
            {step === "household" && (
                <form className="login-form" onSubmit={accountCreation} noValidate>
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={3} label="Household" />
                    <div className="form-heading"><h1>Your household</h1></div>

                    {errorBox}

                     <div className="field">
                        <label htmlFor="signup-household">Household name</label>
                        <input id="signup-household" maxLength={60} value={householdName} placeholder="e.g. The Watsons" onChange={(event) => setHouseholdName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-people">People</label>
                        <select id="signup-people" value={householdPeople} onChange={(event) => setHouseholdPeople(event.target.value)}>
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

                    <div className="form-buttons">
                        <BackButton to="type" />
                        <button type="submit" className="button button-green">Continue</button>
                    </div>
                </form>
            )}

            {/* step 3 for managers, set up the restaurant */}
            {step === "restaurant" && (
                <form className="login-form" onSubmit={accountCreation} noValidate>
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={3} label="Restaurant" />
                    <div className="form-heading"><h1>Your restaurant</h1></div>

                    {errorBox}

                    <div className="field">
                        <label htmlFor="signup-restaurant">Restaurant name</label>
                        <input id="signup-restaurant" maxLength={60} value={restaurantName} placeholder="e.g. The Green Fork" onChange={(event) => setRestaurantName(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="signup-type">Type</label>
                        <select id="signup-type" value={restaurantType} onChange={(event) => setRestaurantType(event.target.value)}>
                            <option>Casual dining</option>
                            <option>Fine dining</option>
                            <option>Cafe</option>
                            <option>Pub</option>
                            <option>Takeaway</option>
                        </select>
                    </div>

                    <div className="field">
                        <label htmlFor="signup-currency">Currency</label>
                        <select id="signup-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
                            <option value="GBP">£ GBP</option>
                            <option value="EUR">€ EUR</option>
                            <option value="USD">$ USD</option>
                        </select>
                    </div>

                    <div className="form-buttons">
                        <BackButton to="role" />
                        <button type="submit" className="button button-green">Create restaurant</button>
                    </div>
                </form>
            )}

            {/* step 3 for staff, join with an invite code */}
            {step === "join" && (
                <form className="login-form" onSubmit={accountCreation} noValidate>
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <StepBar number={3} label="Join" />
                    <div className="form-heading">
                        <h1>Join your restaurant</h1>
                        <p className="subtext">Enter the code from your manager.</p>
                    </div>

                    {errorBox}

                    <div className="field">
                        <label htmlFor="signup-code">Invite code</label>
                        <input id="signup-code" value={inviteCode} placeholder="e.g. GF-5362" onChange={(event) => inviteCodeCheck(event.target.value)} />
                    </div>

                    {/* shows the restaurant name once a real code is typed */}
                    {foundRestaurant && <div className="found-message"><Check size={18} /> {foundRestaurant}</div>}

                    <div className="field">
                        <label htmlFor="signup-area">Where you work</label>
                        <select id="signup-area" value={workArea} onChange={(event) => setWorkArea(event.target.value)}>
                            <option>Kitchen</option>
                            <option>Front of house</option>
                            <option>Bar</option>
                        </select>
                    </div>

                    <div className="form-buttons">
                        <BackButton to="role" />
                        <button type="submit" className="button button-green">Join restaurant</button>
                    </div>
                </form>
            )}

            {/* the manager is done, show their new invite code */}
            {step === "ready" && (
                <div className="login-form">
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <span className="ready-icon"><CircleCheck size={30} /></span>
                    <div className="form-heading">
                        <h1>{restaurantName} is ready</h1>
                        <p className="subtext">Share this code so your staff can join.</p>
                    </div>

                    <div className="invite-card">
                        <span className="invite-code">{newInviteCode}</span>
                        <button type="button" className="button button-outline" onClick={copyCode}>Copy code</button>
                    </div>

                    {response && <div className="found-message"><Check size={18} /> {response}</div>}

                    <button type="submit" className="button button-green" onClick={viewOverview}>Go to Overview</button>
                    </div>
            )}
            </div>
        </div>


    );

}

export default SignUp;
