import { Link } from "react-router-dom";
import Logo from "./Logo";

// shown for an address the app does not have, instead of a blank page
function NotFound() {
    const role = localStorage.getItem("userRole");
    const home = role === "manager" ? "/restaurant/manager" : role === "staff" ? "/restaurant/staff" : role === "household" ? "/household" : "/";

    return (
        <div className="not-found">
            <Logo height={32} />
            <h1>Page not found</h1>
            <p className="subtext">This page doesn't exist, or the link is out of date.</p>
            <Link to={home} className="button button-green button-small">{role ? "Back to Home" : "Go to CashCrumb"}</Link>
        </div>
    );
}

export default NotFound;
