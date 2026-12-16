import { Link } from "react-router-dom";
import { CalendarClock, Lock, Recycle, Wallet, Utensils } from "lucide-react";
import { binGuide } from "./api";
import Layout from "./Layout";
import { ReplayCard } from "./GettingStarted";

// household help, figma H24, short answers to the common questions
function HouseHelp() {
    return (
        <Layout title="Help">
            <h1>Help</h1>
            <div className="guide-grid">
                <div className="card guide-card">
                    <h3><CalendarClock size={20} /> Use-by or best-before?</h3>
                    <p>Use-by is about safety: don't eat food after it. Best-before is about quality: check it first.</p>
                </div>
                <div className="card guide-card">
                    <h3><Wallet size={20} /> How is cost worked out?</h3>
                    <p>From the price you enter when you add food, split by the amount wasted.</p>
                </div>
                <div className="card guide-card">
                    <h3><Lock size={20} /> Who can see my data?</h3>
                    <p>Only people in your household.</p>
                </div>
                <div className="card guide-card">
                    <h3><Utensils size={20} /> Food to use up?</h3>
                    <p className="guide-text">The <Link to="/household/recipes">recipe assistant</Link> suggests meals with the food that needs eating first.</p>
                </div>
                <ReplayCard />
            </div>

            {/* extra: which bin each kind of food goes in */}
            <div className="card bin-guide">
                <h3><Recycle size={20} /> Where does it go?</h3>
                <p className="subtext">Food waste should go in your council's food caddy, not the general bin. It gets turned into energy and fertiliser. Rules differ a bit between councils, so check yours.</p>
                <div className="bin-rows">
                    {Object.entries(binGuide).map(([category, guide]) => (
                        <div key={category} className="bin-row">
                            <strong>{category}</strong>
                            <span>{guide.bin}</span>
                            <span className="subtext">{guide.tip}</span>
                        </div>
                    ))}
                </div>
            </div>
        </Layout>
    );
}

export default HouseHelp;
