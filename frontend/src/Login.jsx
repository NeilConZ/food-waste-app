import { useState } from "react";
import { useNavigate, Link} from "react-router-dom";
import Logo from "./Logo";

// log in page, it checks the details with the backend and sends you to the right page
function Login() {
    // what is typed in the boxes, and any error message to show
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [response, setResponse] = useState("");

    const navigate = useNavigate();


    // runs when the form is sent
    async function Submit(event) {
        // stops the browser reloading the page
        event.preventDefault();

        // do not send anything if a box is empty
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

        // wrong email or password, show the message from the backend
        if (!result.ok) {
            setResponse(data.error);
            return;
        }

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


    return(
        <div className="login">
            {/* green panel on the left with the slogan */}
            <div className="login-panel">
                
                <div className="logo"><Logo light /></div>
                <h1> Make Food<br />Count.</h1>
                <p>Every ingredient has value.</p>
            </div>

            {/* the log in form */}
            <div className="login-main">
                <form className="login-form" onSubmit={Submit}>
                    <Link to="/restaurant" className="back-link">← Back</Link>
                    <div className="logo"><Logo /></div>
                    <h1>Log in</h1>
                    <p className="subtext">Welcome back.</p>
                    
                    {/* only shows when there is an error */}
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