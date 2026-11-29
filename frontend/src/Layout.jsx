import { NavLink, useNavigate } from "react-router-dom";
import { House, BookOpen, LayoutDashboard, ShoppingCart, Trash2, ChartColumn, LogOut, Plus, ClipboardList, Utensils} from "lucide-react"
import LogoIcon from "./logo-icon.png"


//Layout for every page
function Layout ({ title, children}) {
    const navigate = useNavigate()
    const userName = localStorage.getItem("userName") || "";
    const userRole = localStorage.getItem("userRole");
    const restaurantName = localStorage.getItem("restaurantName");
    const workArea = localStorage.getItem("workArea");
    
    

    // displays initals in the top bar
    const initials = userName.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();

    //forgets the login and goes back to login page
    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    // different links for each account type.
    let links = [];
    let roleName = "";

    if (userRole === "manager") {
        roleName = "Manager";
        links = [
            { to: "/restaurant/manager", label: "Overview", icon: <LayoutDashboard size={22} /> },
            { to: "/restaurant/manager/purchases", label: "Purchases", icon: <ShoppingCart size={22} /> },
            { to: "/restaurant/staff/record", label: "Log waste", icon: <Trash2 size={22} /> },
            { to: "/restaurant/help", label: "Guidance", icon: <BookOpen size={22} /> },
            { to: "/restaurant/manager/recipes", label: "Recipes", icon: <Utensils size={22} /> },
        ];
    } else if (userRole === "staff") {
        roleName = "Staff";
        links = [
            { to: "/restaurant/staff", label: "Home", icon: <House size={22} /> },
            { to: "/restaurant/staff/record", label: "Record", icon: <Plus size={22} /> },
            { to: "/restaurant/staff/records", label: "My records", icon: <ClipboardList size={22} /> },
            { to: "/restaurant/help", label: "Guidance", icon: <BookOpen size={22} /> },
        ];
    } else {
        roleName = "Household";
        links = [
            { to: "/household", label: "Home", icon: <House size={22} /> },
            { to: "/household/housePurchases", label: "Purchases", icon: <ShoppingCart size={22} /> },
            { to: "/household/houseWaste", label: "Waste", icon: <Trash2 size={22} /> },
            { to: "/household/houseAnalytics", label: "Analytics", icon: <ChartColumn size={22} /> },
            { to: "/household/recipes", label: "Recipes", icon: <Utensils size={22} /> },
        ];
    }

    return (
        <div className="app">
            <nav className="sidebar">
                <img src={LogoIcon} width="36" alt="CashCrumb" className="sidebar-logo" />

                {/* one button for each link and gets higlighted if you are on that page */}
                {links.map((link) => (
                    <NavLink key={link.to} to={link.to} end className="nav-link">

                        {link.icon}
                        <span>{link.label}</span>
                    </NavLink>
                ))}

                <button className="nav-link logout" onClick={logOut}>
                    <LogOut size={22} />
                    <span>Log out</span>
                </button>
            </nav>
            
            <div className="app-main">
                {/* bar at the top that shows user logged in and name of page */}
                <header className="topbar">
                    <div><span className="subtext">{restaurantName || "CashCrumb"} / </span><strong>{title}</strong></div>
                    <div className="user">
                        <span className="avatar">{initials}</span>
                        <div>
                            <strong>{userName}</strong>
                            <div className="subtext">{workArea ? `${roleName} · ${workArea}` : roleName} </div>
                        </div>
                    </div>
                </header>

                {/* page goes here */}
                <main className="page">{children}</main>
            </div>
        </div>
    );
}

export default Layout;