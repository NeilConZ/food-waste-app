import { Link, useNavigate } from "react-router-dom";
import { BookOpen, ChevronRight, CircleHelp, LogOut, ShoppingCart, SlidersHorizontal, Sparkles, Trash2, Users } from "lucide-react";
import Layout from "./Layout";
import InstallApp from "./InstallApp";

// the More page from figma H18 and M10, the phone tab bar only has room for 5 tabs
// so everything else is listed here
function More() {
    const navigate = useNavigate();
    const isManager = localStorage.getItem("userRole") === "manager";

    const rows = isManager
        ? [
            { to: "/restaurant/manager/team", label: "Team", icon: <Users size={20} /> },
            { to: "/restaurant/manager/recipes", label: "Kitchen assistant", icon: <Sparkles size={20} /> },
            { to: "/restaurant/manager/purchases", label: "Purchases", icon: <ShoppingCart size={20} /> },
            { to: "/restaurant/staff/record", label: "Log waste", icon: <Trash2 size={20} /> },
            { to: "/restaurant/manager/settings", label: "Settings", icon: <SlidersHorizontal size={20} /> },
            { to: "/restaurant/help", label: "Guidance", icon: <BookOpen size={20} /> },
        ]
        : [
            { to: "/household/recipes", label: "Recipe assistant", icon: <Sparkles size={20} /> },
            { to: "/household/housePurchases", label: "Purchases", icon: <ShoppingCart size={20} /> },
            { to: "/household/settings", label: "Settings", icon: <SlidersHorizontal size={20} /> },
            { to: "/household/help", label: "Help", icon: <CircleHelp size={20} /> },
        ];

    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    return (
        <Layout title="More">
            <h1>More</h1>
            <div className="list-card more-list">
                {rows.map((row) => (
                    <Link key={row.to} to={row.to} className="list-row more-row">
                        <span className="more-label">{row.icon} {row.label}</span>
                        <ChevronRight size={18} className="row-chevron" />
                    </Link>
                ))}
                <button type="button" className="list-row more-row more-signout" onClick={logOut}>
                    <span className="more-label"><LogOut size={20} /> Sign out</span>
                    <ChevronRight size={18} className="row-chevron" />
                </button>
            </div>
            <InstallApp />
        </Layout>
    );
}

export default More;
