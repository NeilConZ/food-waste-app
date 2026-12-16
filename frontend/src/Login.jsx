import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import { apiUrl } from "./api";

// log in page, it checks the details with the backend and sends you to the right page
function Login() {
    // what is typed in the boxes, and any error message to show
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [response, setResponse] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [tried, setTried] = useState(false);

    const navigate = useNavigate();

    // ended=1 means the app logged them out, like when a manager removed them
    const [searchParams] = useSearchParams();
    const sessionEnded = searchParams.get("ended") === "1";


    // runs when the form is sent
    async function Submit(event) {
        // stops the browser reloading the page
        event.preventDefault();
        setTried(true);

        // do not send anything if a box is empty
        if (userEmail.trim() === "" || userPassword === "") {
            setResponse("Please enter your email and password");
            return;
        }

         const result = await fetch(`${apiUrl}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({userEmail: userEmail.trim(), userPassword}),

        });

        const data = await result.json();

        // wrong email or password, show the message from the backend
        if (!result.ok) {
            setResponse(data.error.charAt(0).toUpperCase() + data.error.slice(1));
            return;
        }

        // clear anything left from the last person on this browser first
        // otherwise their household name and read notifications showed for the new person
        localStorage.clear();

        // save the token so every page after this can send it to the backend
        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);
        localStorage.setItem("restaurantName", data.restaurantName || "");
        localStorage.setItem("currency", data.currency || "GBP");
        localStorage.setItem("workArea", data.workArea || "");


        // each type of account has its own first page
        if (data.userRole === "manager") {
            navigate("/restaurant/manager");
        } else if (data.userRole === "staff") {
            navigate("/restaurant/staff")
        } else {
            navigate("/household")
        }
    }


    // which boxes to show in red after a failed try
    const emailMissing = tried && userEmail.trim() === "";
    const passwordMissing = tried && userPassword === "";

    return(
        <div className="login">
            {/* green panel on the left with the slogan */}
            <div className="login-panel">

                <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo light /></Link>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>

            {/* the log in form */}
            <div className="login-main">
                <form className="login-form" onSubmit={Submit} noValidate>
                    <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                    <div className="form-heading">
                        <h1>Log in</h1>
                        <p className="subtext">Welcome back.</p>
                    </div>

                    {sessionEnded && !response && <p className="subtext login-note">You were signed out. Please log in again.</p>}

                    {/* only shows when there is an error */}
                    {response && (
                        <div className="error-summary" role="alert">
                            <CircleAlert size={20} />
                            <div>
                                <strong>{response}</strong>
                                {response.toLowerCase().includes("incorrect") && <p>Check both and try again.</p>}
                            </div>
                        </div>
                    )}

                    <div className={emailMissing ? "field field-error" : "field"}>
                        <label htmlFor="login-email">Email address</label>
                        <input id="login-email" type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                        {emailMissing && <span className="field-help"><CircleAlert size={14} /> Enter your email address</span>}
                    </div>

                    <div className={passwordMissing ? "field field-error" : "field"}>
                        <label htmlFor="login-password">Password</label>
                        <div className="password-box">
                            <input id="login-password" type={showPassword ? "text" : "password"} value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />
                            <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {passwordMissing && <span className="field-help"><CircleAlert size={14} /> Enter your password</span>}
                        <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
                    </div>

                    <button type="submit" className="button button-green">Log in</button>

                    <p className="login-footer">New to CashCrumb? <Link to="/signup">Create an account</Link></p>
                </form>
            </div>
        </div>
    );
}

export default Login;