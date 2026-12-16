import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";

// true when the app is already open from the home screen
function isInstalled() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

// iphones and ipads have no install button in safari, people use share then add to home screen
function isApple() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

// shows an install button when the browser allows it, or the steps on an iphone
// light is for the green welcome screen
function InstallApp({ light = false }) {
    const [canInstall, setCanInstall] = useState(Boolean(window.installPrompt));
    const [showSteps, setShowSteps] = useState(false);

    useEffect(() => {
        const ready = () => setCanInstall(true);
        const done = () => setCanInstall(false);
        window.addEventListener("install-ready", ready);
        window.addEventListener("appinstalled", done);
        return () => {
            window.removeEventListener("install-ready", ready);
            window.removeEventListener("appinstalled", done);
        };
    }, []);

    if (isInstalled()) return null;

    async function install() {
        const prompt = window.installPrompt;
        if (!prompt) return;
        prompt.prompt();
        await prompt.userChoice;
        // the browser only lets the prompt be used once
        window.installPrompt = null;
        setCanInstall(false);
    }

    const style = `install-app${light ? " install-app-light" : ""}`;

    if (canInstall) {
        return (
            <button type="button" className={style} onClick={install}>
                <Download size={18} /> Install the app
            </button>
        );
    }

    if (isApple()) {
        return (
            <div className={style}>
                <button type="button" className="install-app-link" onClick={() => setShowSteps(!showSteps)} aria-expanded={showSteps}>
                    <Download size={18} /> Add to your home screen
                </button>
                {showSteps && (
                    <p className="install-steps">
                        In Safari tap <Share size={15} aria-label="Share" /> Share, then <strong>Add to Home Screen</strong>.
                    </p>
                )}
            </div>
        );
    }

    return null;
}

export default InstallApp;
