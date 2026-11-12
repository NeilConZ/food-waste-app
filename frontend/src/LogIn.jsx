import { useState } from "react";;
import { useNavigate, Link} from "react-router-dom";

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

         const result = await fetch("http://localhost:3001/api/Login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({userEmail: userEmail.trim(), userPassword}),

        });

        const data = await result.json();

        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);

        if (data.userRole === "manager") {
            navigate("/restaurant/manger");
        
        } else {
            navigate("restaurant/staff")
        }
    }


    return(
        <div>
            <h1>Log in</h1>
            
            <form onSubmit={Submit}>
                <label>Email</label>
                <input type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />

                <label>Password</label>
                <input type="password" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />

                <button type="submit">Sign up</button>
            </form>

            <p>{response}</p>


            <Link to ="/signup">Dont have an account? Sign up here</Link>
        </div>
    );
}