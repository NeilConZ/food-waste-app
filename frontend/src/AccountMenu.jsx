import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, CircleHelp, Cog, LogOut } from "lucide-react";

// the account menu, opened from your name in the top bar or your initials at the bottom of the side menu
// it closes when you click somewhere else or press Esc
function AccountMenu({ userName, subtitle, settingsPage, helpPage, helpLabel, onClose, className }) {
    const navigate = useNavigate();
    const menuRef = useRef(null);

    useEffect(() => {
        function clickedOutside(event) {
            // the button that opened it handles its own click, so ignore clicks on it
            if (menuRef.current && !menuRef.current.contains(event.target) && !event.target.closest("[data-menu-button]")) {
                onClose();
            }
        }
        function pressedKey(event) {
            if (event.key === "Escape") onClose();
        }
        document.addEventListener("mousedown", clickedOutside);
        document.addEventListener("keydown", pressedKey);
        return () => {
            document.removeEventListener("mousedown", clickedOutside);
            document.removeEventListener("keydown", pressedKey);
        };
    }, [onClose]);

    function go(path) {
        onClose();
        navigate(path);
    }

    function logOut() {
        localStorage.clear();
        navigate("/login");
    }

    return (
        <div className={`user-menu ${className || ""}`} ref={menuRef} role="menu">
            <div className="user-menu-head">
                <strong>{userName}</strong>
                <span className="subtext">{subtitle}</span>
            </div>
            <button role="menuitem" onClick={() => go(settingsPage)}><Cog size={18} /> Settings</button>
            <button role="menuitem" onClick={() => go(helpPage)}>{helpLabel === "Guidance" ? <BookOpen size={18} /> : <CircleHelp size={18} />} {helpLabel}</button>
            <button role="menuitem" className="user-menu-signout" onClick={logOut}><LogOut size={18} /> Sign out</button>
        </div>
    );
}

export default AccountMenu;
