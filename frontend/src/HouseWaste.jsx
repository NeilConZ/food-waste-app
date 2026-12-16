import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronRight, Plus, Trash2 } from "lucide-react";
import { amountText, authorizationHeaders, reasonMeanings, shortDate, apiUrl } from "./api";
import Layout from "./Layout";
import EditWaste from "./EditWaste";

// household waste records with a reason filter, waste history and cost for each item
function HouseWaste() {

    // records is all waste for this household, trends is the weekly totals
    const [records, setRecords] = useState([]);
    const [recordFilter, setRecordFilter] = useState('');
    const [trends, setTrends] = useState([]);
    // the record that is open in the Edit sheet
    const [editing, setEditing] = useState(null);
    const [message, setMessage] = useState("");
    const [loaded, setLoaded] = useState(false);

    // gets every waste record for this household
    function loadRecords() {
        fetch(`${apiUrl}/api/houseWaste`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => {
            setRecords(Array.isArray(data) ? data : []);
            setLoaded(true);
        });
    }

    // load the waste records once when the page opens
    useEffect(() =>  {
        loadRecords();
    }, []);

    // the Edit sheet saved or deleted a record, so load the list again
    function editDone(text) {
        setEditing(null);
        setMessage(text);
        loadRecords();
    }

    // load the weekly totals again whenever the reason filter changes
    useEffect(() =>  {
        fetch(`${apiUrl}/api/houseWaste/trends?wasteReason=` + encodeURIComponent(recordFilter), {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(data));
    }, [recordFilter]);


    // only keep the records that match the chosen reason, or all of them
    const shownRecord = records.filter(
        (record) => recordFilter === "" || record.wasteReason === recordFilter);

    // the cost box shows this month only, like the design
    const monthStart = new Date().toISOString().slice(0, 8) + "01";
    const totalCost = shownRecord
        .filter((record) => record.wasteDate >= monthStart)
        .reduce((total, record) => total + record.foodQuantity * record.unitPrice, 0);

    // the records split up by month, newest month first, like "November"
    const months = [];
    shownRecord.forEach((record) => {
        const name = new Date(record.wasteDate).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
        let month = months.find((m) => m.name === name);
        if (!month) {
            month = { name, records: [] };
            months.push(month);
        }
        month.records.push(record);
    });
    const thisYear = String(new Date().getFullYear());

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
                <Link to="/household/houseRecordWaste" className="button button-green button-small header-end header-wide"><Plus size={18} /> Record waste</Link>
            </div>

            <div className="card stat-card">
                <div>
                    <small>This month</small>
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
                    <button type="button" key={reason} className={recordFilter === reason ? "filter-chip active" : "filter-chip"} onClick={() => setRecordFilter(reason)} data-tip={reasonMeanings[reason] ? `${reasonMeanings[reason]}. Show only these.` : "Show only these"}>
                        {recordFilter === reason && <Check size={14} />} {reason} <span>{count}</span>
                    </button>
                ))}
            </div>

            {message && <div className="found-message"><Check size={18} /> {message}</div>}

            {/* every waste record, newest first, tap one to edit or delete it */}
            {loaded && records.length === 0 && (
                <div className="card empty-card">
                    <strong>Nothing thrown away yet</strong>
                    <p className="subtext">When food goes in the bin, record it here to see what it costs you.</p>
                    <Link to="/household/houseRecordWaste" className="button button-green button-small"><Plus size={18} /> Record waste</Link>
                </div>
            )}
            {loaded && records.length > 0 && shownRecord.length === 0 && (
                <div className="list-card">
                    <p className="subtext list-empty">No records with this reason</p>
                </div>
            )}
            {months.map((month) => (
                <div key={month.name} className="list-card">
                    <div className="list-card-header">
                        {/* only show the year if it is not this year */}
                        <h3>{month.name.endsWith(thisYear) ? month.name.replace(` ${thisYear}`, "") : month.name}</h3>
                    </div>
                    {month.records.map((record) => (
                        <button type="button" key={record.id} className="list-row row-button" onClick={() => { setMessage(""); setEditing(record); }} data-tip={`${record.foodQuantity} ${record.foodUnit} × £${record.unitPrice.toFixed(2)} per ${record.foodUnit}. Click to edit or delete.`}>
                            <div className="row-main">
                                <span className="lead-icon"><Trash2 size={18} /></span>
                                <div>
                                    <strong>{record.foodItem} · {amountText(record.foodQuantity, record.foodUnit)}</strong>
                                    <div className="subtext">{shortDate(record.wasteDate)} · {record.wasteReason}</div>
                                    {record.note && <div className="subtext waste-note">“{record.note}”</div>}
                                </div>
                            </div>
                            <span className="row-end">
                                <strong>£{(record.foodQuantity * record.unitPrice).toFixed(2)}</strong>
                                <ChevronRight size={18} className="row-chevron" />
                            </span>
                        </button>
                    ))}
                </div>
            ))}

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
            {editing && <EditWaste record={editing} onClose={() => setEditing(null)} onDone={editDone} />}
        </Layout>
    );
}

export default HouseWaste;
