import { Routes, Route, Link } from "react-router-dom";
import Household from "./Household";
import Restaurant from "./Restaurant";
import Manager from "./Manager";
import Staff from "./Staff";

function HomeScreen() {
    return (
        <div>
            <h1>CashCrumb</h1>
            <p>Are you a household or restaurant?</p>
            <Link to="/household">Household</Link>
            <Link to="/restaurant">Restaurant</Link>
        </div>
    );
}



function App() {
    return (
        <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/household" element={<Household />} />
            <Route path="/restaurant" element={<Restaurant /> } />
            <Route path="/restaurant/manager" element={<Manager /> } />
            <Route path="/restaurant/staff" element={<Staff /> } />
        </Routes>
    );
}

export default App;