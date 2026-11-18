import { useState } from "react";
import {Link, useNavigate} from "react-router-dom";
import Logo from "./Logo";

function SignUp() {
    const [userName, setUserName] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [userRole, setUserRole] = useState("");
    const [response, setResponse] = useState("");
    const navigate = useNavigate();


    async function Submit(event) {
        event.preventDefault();

        if(userName.trim() === "" || userEmail.trim() === "" || userPassword === "" || userRole === "") {
            setResponse("please fill in every field.");
            return;
        }

        if (userPassword.length <8){
            setResponse("Password must be atleast 8 characters");
            return;
        }

         const result = await fetch("http://localhost:3001/api/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({userName: userName.trim(), userEmail: userEmail.trim(), userPassword, userRole }),

        });

        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }

        navigate("/login");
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
                    <h1>Create your account</h1>
                    <p className="subtext">It wont take long.</p>
                    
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
                    </div>

                    <div className="field">
                        <label>Role</label>
                        <select value={userRole} onChange={(event) => setUserRole(event.target.value)}>
                            <option value="">Choose a role</option>
                            <option value="manager">Manager / Owner</option>
                            <option value="staff">Staff</option>
                        </select>
                    </div>


                    <button type="submit" className="button button-green">Continue</button>

                    <p className="login-footer">Have an account? <Link to="/login">Login</Link></p>
                </form>
            </div>
        </div>
    );
}
    


export default SignUp;