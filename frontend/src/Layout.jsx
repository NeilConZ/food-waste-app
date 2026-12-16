import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { ChevronLeft, House, BookOpen, LayoutDashboard, ShoppingCart, Trash2, ChartColumn, Plus, ClipboardList, Utensils, ChevronDown, Users, Lightbulb, Package, Ellipsis, SlidersHorizontal, WifiOff} from "lucide-react"
import LogoIcon from "./logo-icon.png"
import { authorizationHeaders, apiUrl, initialsOf } from "./api";
import AccountMenu from "./AccountMenu";
import Notifications from "./Notifications";
import Tooltips from "./Tooltips";



//Layout for every page, the side menu and top bar follow the figma tablet screens
//on a phone the side menu turns into the bottom tab bar
// parent is the page above this one, like { label: "My Food", to: "/household/myFood" }
// onBack is for pages that open something inside themselves, like a recipe
function Layout ({ title, parent, onBack, children}) {
    const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
    const userRole = localStorage.getItem("userRole");
    const restaurantName = localStorage.getItem("restaurantName");
    const workArea = localStorage.getItem("workArea");
    const [householdName, setHouseholdName] = useState(localStorage.getItem("householdName") || "");
    // menuOpen is "top" for the menu under your name, "side" for the one from the side menu initials
    const [menuOpen, setMenuOpen] = useState("");
    // the installed app can open with no internet, so say so instead of every page showing errors
    const [offline, setOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const goneOffline = () => setOffline(true);
        const backOnline = () => setOffline(false);
        window.addEventListener("offline", goneOffline);
        window.addEventListener("online", backOnline);
        return () => {
            window.removeEventListener("offline", goneOffline);
            window.removeEventListener("online", backOnline);
        };
    }, []);

    const navigate = useNavigate();
    const { pathname } = useLocation();
    const navigationType = useNavigationType();

    // a new page starts at the top, not where the last page was scrolled to
    // going back is left alone so the browser can put you back where you were
    // focus moves to the page so screen readers start reading the new page
    useEffect(() => {
        if (navigationType === "POP") return;
        window.scrollTo(0, 0);
        const page = document.getElementById("page");
        if (page) page.focus({ preventScroll: true });
    }, [pathname, navigationType]);

    // checks the account is still allowed in, staff who were removed get sent to log in straight away
    useEffect(() => {
        fetch(`${apiUrl}/api/me`, { headers: authorizationHeaders() })
            .then((result) => {
                if (result.status === 401) {
                    localStorage.clear();
                    navigate("/login?ended=1", { replace: true });
                }
            })
            .catch(() => {});
    }, [navigate]);

    // the browser tab shows the page name, like "My Food · CashCrumb"
    useEffect(() => {
        document.title = `${title} · CashCrumb`;
    }, [title]);

    // Esc or a click on the dark area behind a sheet closes it, by pressing its close or Cancel button
    useEffect(() => {
        function closeSheet(sheet) {
            const close = sheet.querySelector(".sheet-close") || [...sheet.querySelectorAll("button")].find((button) => button.textContent.trim() === "Cancel");
            if (close) close.click();
        }
        function pressedKey(event) {
            if (event.key !== "Escape") return;
            const sheets = document.querySelectorAll(".sheet-backdrop");
            if (sheets.length) closeSheet(sheets[sheets.length - 1]);
        }
        function clicked(event) {
            if (event.target.classList && event.target.classList.contains("sheet-backdrop")) closeSheet(event.target);
        }
        document.addEventListener("keydown", pressedKey);
        document.addEventListener("mousedown", clicked);
        return () => {
            document.removeEventListener("keydown", pressedKey);
            document.removeEventListener("mousedown", clicked);
        };
    }, []);

    // households get their name from the backend once, then it is saved
    useEffect(() => {
        if (userRole !== "household" || householdName) return;
        fetch(`${apiUrl}/api/myHousehold`, { headers: authorizationHeaders() })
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

    // the initials in the top bar
    const initials = initialsOf(userName);


    // different links for each account type.
    // hideOnPhone links go in the More page on a phone, phoneOnly links are only in the phone tab bar
    // the phone tabs follow the figma tab bars: 5 tabs for each account type
    let links = [];
    let roleName = "";

    if (userRole === "manager") {
        roleName = "Manager";
        links = [
            { to: "/restaurant/manager", label: "Overview", tip: "Waste cost, totals and the goal for this period", icon: <LayoutDashboard size={22} /> },
            { to: "/restaurant/manager/records", label: "Records", tip: "Every waste record your team has made", icon: <ClipboardList size={22} /> },
            { to: "/restaurant/manager/analytics", label: "Analytics", tip: "Weekly trends and what gets wasted most", icon: <ChartColumn size={22} /> },
            { to: "/restaurant/manager/insights", label: "Insights", tip: "Patterns found in the last 4 weeks", icon: <Lightbulb size={22} /> },
            { to: "/restaurant/manager/purchases", label: "Purchases", tip: "Record what the restaurant buys, this sets the prices", icon: <ShoppingCart size={22} />, hideOnPhone: true },
            { to: "/restaurant/staff/record", label: "Log waste", tip: "Record food that was thrown away", icon: <Trash2 size={22} />, hideOnPhone: true },
            { to: "/restaurant/help", label: "Guidance", tip: "How to record waste and pick a reason", icon: <BookOpen size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/recipes", label: "Recipes", tip: "Deals, specials and staff meals to use up stock", icon: <Utensils size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/team", label: "Team", tip: "Your staff and the invite code", icon: <Users size={22} />, hideOnPhone: true },
            { to: "/restaurant/manager/more", label: "More", icon: <Ellipsis size={22} />, phoneOnly: true },
        ];
    } else if (userRole === "staff") {
        roleName = "Staff";
        links = [
            { to: "/restaurant/staff", label: "Home", tip: "Quick record and your latest records", icon: <House size={22} /> },
            { to: "/restaurant/staff/record", label: "Record", tip: "Record food that was thrown away", icon: <Plus size={22} /> },
            { to: "/restaurant/staff/records", label: "My records", tip: "Only the records you made", icon: <ClipboardList size={22} /> },
            { to: "/restaurant/help", label: "Guidance", tip: "How to record waste and pick a reason", icon: <BookOpen size={22} /> },
            { to: "/restaurant/staff/settings", label: "Settings", tip: "Your name, password and sign out", icon: <SlidersHorizontal size={22} /> },
        ];
    } else {
        roleName = "Household";
        links = [
            { to: "/household", label: "Home", tip: "What to eat first and this week's goal", icon: <House size={22} /> },
            { to: "/household/myFood", label: "My Food", tip: "Everything you have, soonest dates first", icon: <Package size={22} /> },
            { to: "/household/housePurchases", label: "Purchases", tip: "Everything you have bought", icon: <ShoppingCart size={22} />, hideOnPhone: true },
            { to: "/household/houseWaste", label: "Waste", tip: "Food you threw away and what it cost", icon: <Trash2 size={22} /> },
            { to: "/household/houseAnalytics", label: "Insights", tip: "Your waste by month and category", icon: <ChartColumn size={22} /> },
            { to: "/household/recipes", label: "Recipes", tip: "Recipe ideas with food that needs eating first", icon: <Utensils size={22} />, hideOnPhone: true },
            { to: "/household/more", label: "More", icon: <Ellipsis size={22} />, phoneOnly: true },
        ];
    }

    // the first page for each account type, the logo and the first crumb go here
    const homePage = links[0].to;

    // pages in the menu do not need a back button, everything else does
    // on a phone the pages behind More need one too, an installed app has no browser back button
    const menuLink = links.find((link) => link.to === pathname);
    const backOnDesktop = Boolean(parent || onBack || !menuLink);
    const backOnPhone = Boolean(backOnDesktop || (menuLink && menuLink.hideOnPhone));
    const morePage = links.find((link) => link.phoneOnly);

    function goBack() {
        if (onBack) {
            onBack();
            return;
        }
        // go back in the history if we came from inside the app, otherwise to the page above
        if (window.history.state && window.history.state.idx > 0) {
            navigate(-1);
            return;
        }
        const phone = window.matchMedia("(max-width: 768px)").matches;
        // on a phone the pages that are not tabs are opened from More, so back goes there
        navigate(parent ? parent.to : phone && morePage ? morePage.to : homePage);
    }

    // each account type has its own settings page
    const settingsPage = userRole === "manager" ? "/restaurant/manager/settings" : userRole === "staff" ? "/restaurant/staff/settings" : "/household/settings";

    // households get Help, staff and managers get the Guidance page
    const helpPage = userRole === "household" ? "/household/help" : "/restaurant/help";
    const helpLabel = userRole === "household" ? "Help" : "Guidance";

    // the grey part before the page name, like "Mouad's household / Home"
    const place = restaurantName || householdName || "CashCrumb";

    // the line under your name in the account menu, like "Staff · Kitchen · The Green Fork"
    const menuSubtitle = [workArea ? `${roleName} · ${workArea}` : roleName, place !== "CashCrumb" ? place : ""].filter(Boolean).join(" · ");

    return (
        <div className="app">
            <nav className="sidebar">
                <Link to={homePage} className="sidebar-logo" aria-label="CashCrumb, go to home" data-tip="Home" data-tip-side="right">
                    <img src={LogoIcon} width="36" alt="" />
                </Link>

                {/* one button for each link and is highlighted when you are on that page */}
                {/* the first link only lights up on its own page, the others also on the pages under them */}
                {links.map((link, index) => (
                    <NavLink key={link.to} to={link.to} end={index === 0 || link.phoneOnly} data-tip={link.tip} data-tip-side="right" className={`nav-link${link.hideOnPhone ? " hide-on-phone" : ""}${link.phoneOnly ? " phone-only" : ""}`}>
                        <span className="nav-icon">{link.icon}</span>
                        <span>{link.label}</span>
                    </NavLink>
                ))}

                {/* your initials open the account menu, so they are not just a picture */}
                <div className="sidebar-account">
                    <button type="button" className="avatar sidebar-avatar" data-menu-button onClick={() => setMenuOpen(menuOpen === "side" ? "" : "side")} aria-expanded={menuOpen === "side"} aria-label={`Account menu for ${userName}`} data-tip={`${userName} · settings and sign out`} data-tip-side="right">{initials}</button>
                    {menuOpen === "side" && (
                        <AccountMenu userName={userName} subtitle={menuSubtitle} settingsPage={settingsPage} helpPage={helpPage} helpLabel={helpLabel} onClose={() => setMenuOpen("")} className="side-menu" />
                    )}
                </div>
            </nav>

            <div className="app-main">
                <a href="#page" className="skip-link">Skip to content</a>
                {/* bar at the top that shows where you are and who is logged in */}
                <header className="topbar">
                    <div className="topbar-left">
                        {(backOnDesktop || backOnPhone) && (
                            <button type="button" className={`topbar-back${backOnDesktop ? "" : " phone-only-flex"}`} onClick={goBack} aria-label="Go back" data-tip="Back">
                                <ChevronLeft size={20} /> <span>Back</span>
                            </button>
                        )}
                        {/* each part before the page name is a link, so you can jump back up */}
                        <nav className="crumbs" aria-label="You are here">
                            <Link to={homePage} className="crumb-link">{place}</Link>
                            <span className="crumb-slash" aria-hidden="true">/</span>
                            {parent && (
                                <>
                                    <Link to={parent.to} className="crumb-link">{parent.label}</Link>
                                    <span className="crumb-slash" aria-hidden="true">/</span>
                                </>
                            )}
                            <strong aria-current="page">{title}</strong>
                        </nav>
                    </div>
                    <div className="user-area">
                        <Notifications />
                        <button className="user" data-menu-button onClick={() => setMenuOpen(menuOpen === "top" ? "" : "top")} aria-expanded={menuOpen === "top"}>
                            <span className="avatar">{initials}</span>
                            <span className="user-text">
                                <strong>{userName}</strong>
                                <span className="subtext">{workArea ? `${roleName} · ${workArea}` : roleName}</span>
                            </span>
                            <ChevronDown size={16} className="user-chevron" />
                        </button>

                        {/* settings, help and sign out live under your name, like a normal account menu */}
                        {menuOpen === "top" && (
                            <AccountMenu userName={userName} subtitle={menuSubtitle} settingsPage={settingsPage} helpPage={helpPage} helpLabel={helpLabel} onClose={() => setMenuOpen("")} />
                        )}
                    </div>
                </header>

                {/* page goes here */}
                <main className="page" id="page" tabIndex={-1}>
                    {offline && (
                        <div className="offline-note" role="status">
                            <WifiOff size={18} /> You're offline. Your food and records will load again when you're back online, and nothing can be saved until then.
                        </div>
                    )}
                    {children}
                </main>
                <Tooltips />
            </div>
        </div>
    );
}

export default Layout;
