import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { House, BookOpen, LayoutDashboard, ShoppingCart, Trash2, ChartColumn, LogOut, Plus, ClipboardList, Utensils, ChevronDown, Users, Cog, Lightbulb, Package, CircleHelp, Ellipsis, SlidersHorizontal} from "lucide-react"
import LogoIcon from "./logo-icon.png"
import { authorizationHeaders } from "./api";



//Layout for every page, the side menu and top bar follow the figma tablet screens
//on a phone the side menu turns into the bottom tab bar
function Layout ({ title, children}) {
    const navigate = useNavigate()
    const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
    const userRole = localStorage.getItem("userRole");
    const restaurantName = localStorage.getItem("restaurantName");
    const workArea = localStorage.getItem("workArea");
    const [householdName, setHouseholdName] = useState(localStorage.getItem("householdName") || "");
    const [menuOpen, setMenuOpen] = useState(false);

    // households get their name from the backend once, then it is saved
    useEffect(() => {
        if (userRole !== "household" || householdName) return;
        fetch("http://localhost:3001/api/myHousehold", { headers: authorizationHeaders() })
            .then((res) => res.json())
            .then((data) => {
                if (data.householdName) {
                    localStorage.setItem("householdName", data.householdName);
                    setHouseholdName(data.householdName);
                }
            })
            .catch(() => {});
    }, [userRole, householdName]);

    // Settings sends this when the name is changed, so the top bar shows the new name straight away
    useEffect(() => {
        function nameChanged() {
            setUserName(localStorage.getItem("userName") || "");
        }
        window.addEventListener("namechange", nameChanged);
        return () => window.removeEventListener("namechange", nameChanged);
    }, []);

    // displays initals in the top bar
    const initials = userName.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();

    //forgets the login and goes back to login page
    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    // different links for each account type.
    // hideOnPhone links go in the More page on a phone, phoneOnly links are only in the phone tab bar
    // the phone tabs follow the figma tab bars: 5 tabs for each account type
    let links = [];
    let roleName = "";

    if (userRole === "manager") {
        roleName = "Manager";
        links = [
            { to: "/restaurant/manager", label: "Overview", icon: <LayoutDashboard size={22} /> },
            { to: "/restaurant/manager/records", label: "Records", icon: <ClipboardList size={22} /> },
            { to: "/restaurant/manager/analytics", label: "Analytics", icon: <ChartColumn size={22} /> },
            { to: "/restaurant/manager/insights", label: "Insights", icon: <Lightbulb size={22} /> },
            { to: "/restaurant/manager/purchases", label: "Purchases", icon: <ShoppingCart size={22} />, hideOnPhone: true },
            { to: "/restaurant/staff/record", label: "Log waste", icon: <Trash2 size={22} />, hideOnPhone: true },
            { to: "/restaurant/help", label: "Guidance", icon: <BookOpen size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/recipes", label: "Recipes", icon: <Utensils size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/team", label: "Team", icon: <Users size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/more", label: "More", icon: <Ellipsis size={22} />, phoneOnly: true },
        ];
    } else if (userRole === "staff") {
        roleName = "Staff";
        links = [
            { to: "/restaurant/staff", label: "Home", icon: <House size={22} /> },
            { to: "/restaurant/staff/record", label: "Record", icon: <Plus size={22} /> },
            { to: "/restaurant/staff/records", label: "My records", icon: <ClipboardList size={22} /> },
            { to: "/restaurant/help", label: "Guidance", icon: <BookOpen size={22} /> },
            { to: "/restaurant/staff/settings", label: "Settings", icon: <SlidersHorizontal size={22} /> },
        ];
    } else {
        roleName = "Household";
        links = [
            { to: "/household", label: "Home", icon: <House size={22} /> },
            { to: "/household/myFood", label: "My Food", icon: <Package size={22} /> },
            { to: "/household/housePurchases", label: "Purchases", icon: <ShoppingCart size={22} />, hideOnPhone: true },
            { to: "/household/houseWaste", label: "Waste", icon: <Trash2 size={22} /> },
            { to: "/household/houseAnalytics", label: "Insights", icon: <ChartColumn size={22} /> },
            { to: "/household/recipes", label: "Recipes", icon: <Utensils size={22} />, hideOnPhone: true },
            { to: "/household/more", label: "More", icon: <Ellipsis size={22} />, phoneOnly: true },
        ];
    }

    // each account type has its own settings page
    const settingsPage = userRole === "manager" ? "/restaurant/manager/settings" : userRole === "staff" ? "/restaurant/staff/settings" : "/household/settings";

    // the grey part before the page name, like "Mouad's household / Home"
    const place = restaurantName || householdName || "CashCrumb";

    return (
        <div className="app">
            <nav className="sidebar">
                <img src={LogoIcon} width="36" alt="CashCrumb" className="sidebar-logo" />

                {/* one button for each link and gets higlighted if you are on that page */}
                {links.map((link) => (
                    <NavLink key={link.to} to={link.to} end className={`nav-link${link.hideOnPhone ? " hide-on-phone" : ""}${link.phoneOnly ? " phone-only" : ""}`}>
                        <span className="nav-icon">{link.icon}</span>
                        <span>{link.label}</span>
                    </NavLink>
                ))}

                <span className="avatar sidebar-avatar">{initials}</span>
            </nav>

            <div className="app-main">
                {/* bar at the top that shows where you are and who is logged in */}
                <header className="topbar">
                    <div className="crumbs">
                        <span className="subtext">{place}</span>
                        <span className="subtext">/</span>
                        <strong>{title}</strong>
                    </div>
                    <div className="user-area">
                        <button className="user" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
                            <span className="avatar">{initials}</span>
                            <span className="user-text">
                                <strong>{userName}</strong>
                                <span className="subtext">{workArea ? `${roleName} · ${workArea}` : roleName}</span>
                            </span>
                            <ChevronDown size={16} className="user-chevron" />
                        </button>

                        {/* log out lives under your name now, like a normal account menu */}
                        {menuOpen && (
                            <div className="user-menu">
                                {/* settings for everyone, help for households, staff and managers have Guidance in the menu */}
                                <button onClick={() => navigate(settingsPage)}><Cog size={18} /> Settings</button>
                                {userRole === "household" && (
                                    <button onClick={() => navigate("/household/help")}><CircleHelp size={18} /> Help</button>
                                )}
                                <button onClick={logOut}><LogOut size={18} /> Log out</button>
                            </div>
                        )}
                    </div>
                </header>

                {/* page goes here */}
                <main className="page">{children}</main>
            </div>
        </div>
    );
}

export default Layout;
