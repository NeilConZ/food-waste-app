import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import { apiUrl } from "./api";

// the green panel and the form box, the same as the log in page
function PasswordPage({ children }) {
    return (
        <div className="login">
            <div className="login-panel">
                <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo light /></Link>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>
            <div className="login-main">{children}</div>
        </div>
    );
}

// forgot password, you type your email and get a link that works once
export function ForgotPassword() {
    const [userEmail, setUserEmail] = useState("");
    const [response, setResponse] = useState("");
    const [sent, setSent] = useState("");
    const [resetLink, setResetLink] = useState("");

    async function send(event) {
        event.preventDefault();
        if (userEmail.trim() === "") {
            setResponse("Please enter your email address.");
            return;
        }
        const result = await fetch(`${apiUrl}/api/forgotPassword`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userEmail: userEmail.trim() }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        setResponse("");
        setSent(data.message);
        // only there when the backend is set up to show it, for the demo
        setResetLink(data.resetLink || "");
    }

    return (
        <PasswordPage>
            <form className="login-form" onSubmit={send} noValidate>
                <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                <div className="form-heading">
                    <h1>Forgot password</h1>
                    <p className="subtext">Enter the email you log in with and we'll send you a link to set a new password.</p>
                </div>

                {response && <div className="error-summary" role="alert"><CircleAlert size={20} /><strong>{response}</strong></div>}

                {sent ? (
                    <>
                        <div className="found-message"><Check size={18} /> {sent}</div>
                        {resetLink && (
                            <p className="subtext">
                                No email service yet, so here is the link: <Link to={resetLink.replace(/^https?:\/\/[^/]+/, "")}>Set a new password</Link>
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        <div className="field">
                            <label htmlFor="forgot-email">Email address</label>
                            <input id="forgot-email" type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                        </div>
                        <button type="submit" className="button button-green">Send reset link</button>
                    </>
                )}

                <p className="login-footer"><Link to="/login">Back to log in</Link></p>
            </form>
        </PasswordPage>
    );
}

// the page the reset link opens, the code in the address says which account it is
export function ResetPassword() {
    const [searchParams] = useSearchParams();
    const code = searchParams.get("code") || "";
    const [newPassword, setNewPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [response, setResponse] = useState("");
    const [done, setDone] = useState(false);
    const navigate = useNavigate();

    async function save(event) {
        event.preventDefault();
        if (newPassword.length < 8) {
            setResponse("Password must be atleast 8 characters.");
            return;
        }
        const result = await fetch(`${apiUrl}/api/resetPassword`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, newPassword }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        setDone(true);
    }

    return (
        <PasswordPage>
            <form className="login-form" onSubmit={save} noValidate>
                <Link to="/" className="logo" aria-label="CashCrumb, back to the welcome page"><Logo /></Link>
                <div className="form-heading">
                    <h1>Set a new password</h1>
                    {!done && <p className="subtext">This link works once.</p>}
                </div>

                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <div>
                            <strong>{response}</strong>
                            {response.includes("run out") && <p><Link to="/forgot-password">Get a new link</Link></p>}
                        </div>
                    </div>
                )}

                {done ? (
                    <>
                        <div className="found-message"><Check size={18} /> Password changed.</div>
                        <button type="button" className="button button-green" onClick={() => navigate("/login")}>Log in</button>
                    </>
                ) : (
                    <>
                        <div className="field">
                            <label htmlFor="reset-password">New password</label>
                            <div className="password-box">
                                <input id="reset-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
                                <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                            <span className="subtext">At least 8 characters</span>
                        </div>
                        <button type="submit" className="button button-green">Save new password</button>
                    </>
                )}
            </form>
        </PasswordPage>
    );
}
