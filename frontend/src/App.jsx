import { Routes, Route, Link } from "react-router-dom";
// different page features are imported here
import Household from "./Household";
import HousePurchases from "./HousePurchases";
import HouseWaste from "./HouseWaste";
import HouseRecordWaste from "./HouseRecordWaste";
import HouseAnalytics from "./HouseAnalytics";
import Restaurant from "./Restaurant";
import Manager from "./Manager";
import Staff from "./Staff";
import Purchases from "./Purchases";
import SignUp from "./SignUp";
import Login from "./Login";
import Help from "./Help";
import Logo from "./Logo";
import LogoIcon from "./logo-icon.png";

// main page which is what the user first sees.
function HomeScreen() {
    return (
        <div className="home">
            <div className="home-content">
                <div className="logo"><Logo light height={36} /></div>
                <h1>Make Food<br />Count.</h1>
                <p>Track food, record waste and see what it really costs - at home or in your restaurant.</p>
                <div className="home-buttons">
                    <Link to="/restaurant" className="button button-white">Restaurant</Link>
                    <Link to="/household" className="button button-text">Household</Link>
                </div>
            </div>
            <div className="home-logo"><img src={LogoIcon} width="260" alt = "" /></div>
        </div>
    );
}

// this feature enables the correct page to show depending on the URL address from the link clicked.
function App() {
    return (
        <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/household" element={<Household />} />
            <Route path="/household/housePurchases" element={<HousePurchases />} />
            <Route path="/household/houseWaste" element={<HouseWaste />} />
            <Route path="/household/houseRecordWaste" element={<HouseRecordWaste />} />
            <Route path="/household/houseAnalytics" element={<HouseAnalytics />} />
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