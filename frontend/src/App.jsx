import { Routes, Route, Link } from "react-router-dom";
// different page features are imported here
import Household from "./Household";
import Restaurant from "./Restaurant";
import Manager from "./Manager";
import Staff from "./Staff";
import Purchases from "./Purchases";
import SignUp from "./SignUp";
import Login from "./Login";
import Help from "./Help";

// main page which is what the user first sees.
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

// this feature enables the correct page to show depending on the URL address from the link clicked.
function App() {
    return (
        <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/household" element={<Household />} />
            <Route path="/restaurant" element={<Restaurant /> } />
            <Route path="/restaurant/staff" element={<Staff /> } />
            <Route path="/restaurant/manager" element={<Manager /> } />
            <Route path="/restaurant/manager/purchases" element={<Purchases /> } />
            <Route path="/signup" element={<SignUp /> } />
            <Route path="/login" element={< Login/>} />
            <Route path="/restaurant/help" element={<Help/>} />
        </Routes>
    );
}

export default App;