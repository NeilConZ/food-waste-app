import { useState } from "react";;
import { useNavigate, Link} from "react-router-dom";

function LogIn() {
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
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("userName", data.userName);
        localStorage.setItem("userRole", data.userRole);

        if (data.userRole === "manager") {
            navigate("/restaurant/manger");
        
        }


        
    }
}