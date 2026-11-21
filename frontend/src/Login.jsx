import { useState } from "react";
import { useNavigate, Link} from "react-router-dom";
import Logo from "./Logo";

function Login() {
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [response, setResponse] = useState("");

    const navigate = useNavigate();


    async function Submit(event) {
        event.preventDefault();

        if (userEmail.trim() === "" || userPassword === "") {
            setResponse("Please enter your email and password");
            return;
        }

         const result = await fetch("http://localhost:3001/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({userEmail: userEmail.trim(), userPassword}),

        });

        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);

        if (data.userRole === "manager") {
            navigate("/restaurant/manager");
        } else if (data.userRole === "staff") {
            navigate("/restaurant/staff")
        } else {
            navigate("/household")
        }
    }


    return(
        <div className="login">
            <div className="login-panel">
                
                <div className="logo"><Logo light /></div>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>

            <div className="login-main">
                <form className="login-form" onSubmit={Submit}>
                    <Link to="/restaurant" className="back-link">← Back</Link>
                    <div className="logo"><Logo /></div>
                    <h1>Log in</h1>
                    <p className="subtext">Welcome back.</p>
                    
                    {response && <div className="error-message">{response}</div>}

                    <div className="field">
                        <label>Email address</label>
                        <input type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                    </div>

                    <div className="field">
                        <label>Password</label>
                        <input type="password" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />
                    </div>

                    <button type="submit" className="button button-green">Log in</button>

                    <p className="login-footer">New to CashCrumb? <Link to="/signup">Create an account</Link></p>
                </form>
            </div>
        </div>
    );
}

export default Login;