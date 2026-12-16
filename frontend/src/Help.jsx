import { Check, Clock, List, Recycle, Scale, Wallet } from "lucide-react";
import { restaurantBin } from "./api";
import Layout from "./Layout";
import { ReplayCard } from "./GettingStarted";


// help page for staff on how to log waste properly, it is just text
// laid out in four cards like the guidance screen in the design
function Help() {
    // the same six reasons the record waste form uses
    const reasons = [
        ["Preparation waste", "Peel, trim, bones"],
        ["Spoiled", "Went off early"],
        ["Expired", "Past use-by"],
        ["Incorrect order", "Wrong or sent back"],
        ["Overproduction", "Made too much"],
        ["Customer leftovers", "Left on plates"],
    ];

    return (
        <Layout title="Guidance">
            <h1>Guidance</h1>

            <div className="guide-grid">
                <div className="card guide-card">
                    <h3><Clock size={20} /> When to record</h3>
                    <p><Check size={16} /> As soon as food is thrown away, not at the end of the day.</p>
                    <p><Check size={16} /> Anything binned, spoiled or sent back.</p>
                </div>

                <div className="card guide-card">
                    <h3><Scale size={20} /> How to measure</h3>
                    <p><Check size={16} /> Weigh loose food in kg or g, it converts between them.</p>
                    <p><Check size={16} /> Count items or portions.</p>
                </div>

                <div className="card guide-card">
                    <h3><List size={20} /> Which reason?</h3>
                    <div className="reason-list">
                        {reasons.map(([reason, meaning]) => (
                            <div key={reason}>
                                <strong>{reason}</strong>
                                <span>{meaning}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card guide-card">
                    <h3><Wallet size={20} /> Estimated cost</h3>
                    <p><Check size={16} /> Worked out from the price your manager paid.</p>
                    <p><Check size={16} /> Item not in the list? Ask your manager to add the purchase.</p>
                </div>

                <div className="card guide-card">
                    <h3><Recycle size={20} /> Where does it go?</h3>
                    <p><Check size={16} /> Food: {restaurantBin.bin.toLowerCase()}, never general waste.</p>
                    <p><Check size={16} /> {restaurantBin.tip}</p>
                </div>

                <ReplayCard />
            </div>
        </Layout>
    );
}

export default Help;
