//allows links to work
import { Link } from "react-router-dom";

function Restaurant (){
    return(
        <div>
            <h1>Restaurant</h1>
            <p>Choose Manager or Staff Role</p>
            <Link to ="/restaurant/manager">Manager</Link>
            <Link to ="/restaurant/staff">Staff</Link>
        </div>
    );
}


export default Restaurant;