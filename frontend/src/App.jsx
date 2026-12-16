import { Routes, Route, Link, Navigate } from "react-router-dom";
// different page features are imported here
import Household from "./Household";
import HousePurchases from "./HousePurchases";
import HouseWaste from "./HouseWaste";
import HouseRecordWaste from "./HouseRecordWaste";
import HouseAnalytics from "./HouseAnalytics";
import Manager from "./Manager";
import Staff from "./Staff";
import Purchases from "./Purchases";
import SignUp from "./SignUp";
import Login from "./Login";
import Help from "./Help";
import Logo from "./Logo";
import LogoIcon from "./logo-icon.png";
import RecordWaste from "./RecordWaste";
import MyRecords from "./MyRecords";
import Recipes from "./Recipes";
import Records from "./Records";
import Analytics from "./Analytics";
import Team from "./Team";
import Settings from "./Settings";
import Insights from "./Insights";
import MyFood from "./MyFood";
import FoodItem from "./FoodItem";
import HouseSettings from "./HouseSettings";
import HouseHelp from "./HouseHelp";
import StaffSettings from "./StaffSettings";
import More from "./More";
import RecordDetails from "./RecordDetails";
import NotFound from "./NotFound";
import { ForgotPassword, ResetPassword } from "./ForgotPassword";

// the page each type of account should go to if they open a page that is not for them
function homePage(userRole) {
    if (userRole === "manager") return "/restaurant/manager";
    if (userRole === "staff") return "/restaurant/staff";
    return "/household";
}

// only shows a page to the right people
// roles is who is allowed in and children is the page itself
function PageProtected({ roles, children}) {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");

    // not logged in at all, so go to the log in page
    if (!token) {
        return <Navigate to="/login" replace />;
    }


    // the middle part of the token says when it runs out
    // if it has run out, clear it and make them log in again
    let tokenData;
    try {
        // tokens use - and _ where atob wants + and /, so swap them back first
        // without this about one login in four failed and went straight back to Log in
        const middle = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        tokenData = JSON.parse(atob(middle));
    } catch {
        tokenData = null;
    }

    if (!tokenData || tokenData.exp * 1000 < Date.now()) {
        localStorage.clear();
        return <Navigate to="/login" replace />;
    }

    // logged in but the wrong type of account, like staff opening the manager page
    if (!roles.includes(userRole)) {
        return <Navigate to={homePage(userRole)} replace />;
    }

    // everything is fine so show the page
    return children;
}

// main page which is what the user first sees.
function HomeScreen() {
    return (
        <div className="home">
            <div className="home-content">
                <div className="logo"><Logo light height={36} /></div>
                <h1>Make Food<br />Count.</h1>
                <p>Track food, record waste and see what it really costs — at home or in your restaurant.</p>
                <div className="home-buttons">
                    <Link to="/signup" className="button button-white">Create account</Link>
                    <Link to="/login" className="button button-text">Log in</Link>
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
            {/* household pages, only for household accounts */}
            <Route path="/household" element={<PageProtected roles= {["household"]}><Household /></PageProtected>} />
            <Route path="/household/myFood" element={<PageProtected roles= {["household"]}><MyFood /></PageProtected>} />
            <Route path="/household/myFood/:id" element={<PageProtected roles= {["household"]}><FoodItem /></PageProtected>} />
            <Route path="/household/housePurchases" element={<PageProtected roles= {["household"]}><HousePurchases /></PageProtected>} />
            <Route path="/household/houseWaste" element={<PageProtected roles= {["household"]}><HouseWaste /></PageProtected>} />
            <Route path="/household/houseRecordWaste" element={<PageProtected roles= {["household"]}><HouseRecordWaste /></PageProtected>} />
            <Route path="/household/houseAnalytics" element={<PageProtected roles= {["household"]}><HouseAnalytics /></PageProtected>} />
            <Route path="/household/recipes" element={<PageProtected roles= {["household"]}><Recipes /></PageProtected>} />
            <Route path="/household/settings" element={<PageProtected roles= {["household"]}><HouseSettings /></PageProtected>} />
            <Route path="/household/help" element={<PageProtected roles= {["household"]}><HouseHelp /></PageProtected>} />
            <Route path="/household/more" element={<PageProtected roles= {["household"]}><More /></PageProtected>} />
            {/* old restaurant page link goes to the welcome page now, the rest need the right role */}
            <Route path="/restaurant" element={<Navigate to="/" replace />} />
            <Route path="/restaurant/staff" element={<PageProtected roles= {["staff", "manager"]}><Staff /></PageProtected>} />
            <Route path="/restaurant/staff/record" element={<PageProtected roles= {["staff", "manager"]}><RecordWaste /></PageProtected>} />
            <Route path="/restaurant/staff/records" element={<PageProtected roles= {["staff", "manager"]}><MyRecords /></PageProtected>} />
            <Route path="/restaurant/staff/settings" element={<PageProtected roles= {["staff"]}><StaffSettings /></PageProtected>} />
            <Route path="/restaurant/manager" element={<PageProtected roles= {["manager"]}><Manager/></PageProtected>} />
            <Route path="/restaurant/manager/purchases" element={<PageProtected roles= {["manager"]}><Purchases/></PageProtected>} />
            <Route path="/restaurant/manager/records" element={<PageProtected roles= {["manager"]}><Records/></PageProtected>} />
            <Route path="/restaurant/manager/records/:id" element={<PageProtected roles= {["manager"]}><RecordDetails/></PageProtected>} />
            <Route path="/restaurant/manager/analytics" element={<PageProtected roles= {["manager"]}><Analytics/></PageProtected>} />
            <Route path="/restaurant/manager/insights" element={<PageProtected roles= {["manager"]}><Insights/></PageProtected>} />
            <Route path="/restaurant/manager/team" element={<PageProtected roles= {["manager"]}><Team/></PageProtected>} />
            <Route path="/restaurant/manager/settings" element={<PageProtected roles= {["manager"]}><Settings/></PageProtected>} />
            <Route path="/restaurant/manager/recipes" element={<PageProtected roles= {["manager"]}><Recipes /></PageProtected>} />
            <Route path="/restaurant/manager/more" element={<PageProtected roles= {["manager"]}><More /></PageProtected>} />
            {/* sign up and log in are open to everyone */}
            <Route path="/signup" element={<SignUp /> } />
            <Route path="/login" element={< Login/>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/restaurant/help" element={<PageProtected roles= {["staff", "manager"]}><Help /></PageProtected>} />
            {/* any other address */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}

export default App;