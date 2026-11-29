import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList } from "recharts";
import { Check, Plus, Trash2 } from "lucide-react";
import { authorizationHeaders, shortDate } from "./api";
import Layout from "./Layout";

// household waste records with a reason filter, waste history and cost for each item
function HouseWaste() {

    // records is all waste for this household, trends is the weekly totals
    const [records, setRecords] = useState([]);
    const [recordFilter, setRecordFilter] = useState('');
    const [trends, setTrends] = useState([]);

    const navigate = useNavigate();

    // forget the login and go back to the log in page
    function logOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("userName");
        localStorage.removeItem("userRole");
        navigate("/login");
    }



    // load the waste records once when the page opens
    useEffect(() =>  {
        fetch('http://localhost:3001/api/houseWaste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    // load the weekly totals again whenever the reason filter changes
    useEffect(() =>  {
        fetch('http://localhost:3001/api/houseWaste/trends?wasteReason=' + encodeURIComponent(recordFilter), {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(data));
    }, [recordFilter]);


    // only keep the records that match the chosen reason, or all of them
    const shownRecord = records.filter(
        (record) => recordFilter === "" || record.wasteReason === recordFilter);

    // add up the cost of everything shown
    const totalCost = shownRecord.reduce(
        (total, record) => total + record.foodQuantity * record.unitPrice, 0);

    // group the records by item so we can show a total for each one
    const totalCostPerItem = {};

    shownRecord.forEach((record) => {
        if (!totalCostPerItem[record.foodItem]) {
            totalCostPerItem[record.foodItem] = { foodQuantity: 0, foodUnit: record.foodUnit, foodCost: 0};
        }


        totalCostPerItem[record.foodItem].foodQuantity += record.foodQuantity;
        totalCostPerItem[record.foodItem].foodCost += record.foodQuantity * record.unitPrice;

    });

    // compare the last two weeks and write a sentence about it
    let trendMessage = "";

    if(trends.length >= 2) {
        const latest = trends[trends.length - 1];
        const previous = trends[trends.length - 2];
        const change = latest.totalCost - previous.totalCost;

        if (change > 0) {
            trendMessage = `Waste cost has gone up by £${change.toFixed(2)} in the week of ${latest.weekStart} compared with the previous week.`;    
        } else if (change < 0) {
            trendMessage = `Waste cost has gone down by £${Math.abs(change).toFixed(2)} in the week of ${latest.weekStart} compared with the previous week.`;
        } else {
            trendMessage = `Waste cost has stayed the same in the week of ${latest.weekStart}.`;
        }

    }
    


    // one chip for each reason that has been used, with how many records it has
    const reasonCounts = {};
    records.forEach((record) => {
        reasonCounts[record.wasteReason] = (reasonCounts[record.wasteReason] || 0) + 1;
    });

    return (
        <Layout title="Waste">
            <div className="page-header">
                <h1>Waste Log</h1>
                <Link to="/household/houseRecordWaste" className="button button-green button-small"><Plus size={18} /> Record waste</Link>
            </div>

            <div className="card stat-card">
                <div>
                    <small>Estimated cost</small>
                    <strong className="money-red">£{totalCost.toFixed(2)}</strong>
                </div>
                <div>
                    <small>Records</small>
                    <strong>{shownRecord.length}</strong>
                </div>
            </div>

            {/* picking a chip filters the list and the totals below */}
            <div className="filter-chips">
                <button type="button" className={recordFilter === "" ? "filter-chip active" : "filter-chip"} onClick={() => setRecordFilter("")}>
                    {recordFilter === "" && <Check size={14} />} All <span>{records.length}</span>
                </button>
                {Object.entries(reasonCounts).map(([reason, count]) => (
                    <button type="button" key={reason} className={recordFilter === reason ? "filter-chip active" : "filter-chip"} onClick={() => setRecordFilter(reason)}>
                        {recordFilter === reason && <Check size={14} />} {reason} <span>{count}</span>
                    </button>
                ))}
            </div>

            {/* every waste record, newest first */}
            <div className="list-card">
                <div className="list-card-header">
                    <h3>Waste history</h3>
                </div>
                {shownRecord.length === 0 && <p className="subtext list-empty">No waste recorded yet</p>}
                {shownRecord.map((record) => (
                    <div key={record.id} className="list-row">
                        <div className="row-main">
                            <span className="lead-icon"><Trash2 size={18} /></span>
                            <div>
                                <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                                <div className="subtext">{shortDate(record.wasteDate)} · {record.wasteReason}</div>
                            </div>
                        </div>
                        <strong>£{(record.foodQuantity * record.unitPrice).toFixed(2)}</strong>
                    </div>
                ))}
            </div>

            {/* the totals for each item */}
            <div className="list-card">
                <div className="list-card-header">
                    <h3>Cost per item</h3>
                </div>
                {Object.keys(totalCostPerItem).length === 0 && <p className="subtext list-empty">Nothing to add up yet</p>}
                {Object.entries(totalCostPerItem).map(([foodItem, totals]) => (
                    <div key={foodItem} className="list-row">
                        <div>
                            <strong>{foodItem}</strong>
                            <div className="subtext">{totals.foodQuantity} {totals.foodUnit} wasted</div>
                        </div>
                        <strong>£{totals.foodCost.toFixed(2)}</strong>
                    </div>
                ))}
            </div>
        </Layout>
    );
}

export default HouseWaste;
