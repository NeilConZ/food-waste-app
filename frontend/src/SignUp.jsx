import { useState } from "react";
import {Link} from "react-router-dom";

function SignUp() {
    const [userName, setUserName] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [userPassword, setUserPassword] = useState("");
    const [userRole, setUserRole] = useState("");
    const [response, setResponse] = useState("");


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

        setResponse("Account Created, Please Login");

        setUserName("");
        setUserEmail("");
        setUserPassword("");
        setUserRole("");

    }

    return (
        <div>
            <h1>Sign Up</h1>
            
            <form onSubmit={Submit}>
                <label>Name</label>
                <input value={userName} onChange={(event) => setUserName(event.target.value)} />

                <label>Email</label>
                <input type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />

                <label>Password</label>
                <input type="password" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />

                <label>Role</label>
            <select value={userRole} onChange={(event) => setUserRole(event.target.value)}>
                <option value="">Choose a role</option>
                <option value="manager">Manager / Owner</option>
                <option value="staff">Staff</option>
            </select>

            <button type="submit">Sign up</button>
            </form>

            <p>{response}</p>


            <Link to ="/login">Already have an account? Log in here</Link>
        </div>
    );
}


export default SignUp;