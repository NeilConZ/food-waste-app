//allows links to work
import { Link } from "react-router-dom";
import Logo from "./Logo";
import LogoIcon from "./logo-icon.png";

// landing page for restaurants, it just sends people to sign up or log in
function Restaurant (){
    return(
        <div className="home">
            <div className="home-content">
                <Link to="/" className="back">← Back</Link>
                <div className="logo"><Logo light /></div>
                <h1>Restaurant</h1>
                <p>Staff record waste. Managers track purchases, costs and trends.</p>
                <div className="home-buttons">
                    <Link to="/signup" className="button button-white">Create account</Link>
                    <Link to="/login" className="button button-text">Log in</Link>
                </div>
    
            </div>
            <div className="home-logo"><img src={LogoIcon} width="260" alt = "" /></div>
        </div>
    );
}


export default Restaurant;