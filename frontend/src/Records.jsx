import { useState, useEffect } from "react";
import Layout from "./Layout";
import { Check, Download } from "lucide-react";
import ExportRecords from "./ExportRecords";
import { authorizationHeaders, moneyFormat, shortDate } from "./api";

// shows the first letters of the users name
function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

// manager page with every waste record in the restaurant and who logged it
function Records() {
    const [records, setRecords] = useState([]);
    const [reasonFilter, setReasonFilter] = useState("");
    const [personFilter, setPersonFilter] = useState("");
    const [exporting, setExporting] = useState(false);
    const [exported, setExported] = useState("");


    // loads all of the records once when the page opens
    useEffect(() => {
        fetch('http://localhost:3001/api/waste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    // count how many records each reason and each person has, for the numbers on the buttons
    const reasonCounts = {};
    const personCounts = {};
    for (const record of records) {
        reasonCounts[record.wasteReason] = (reasonCounts[record.wasteReason] || 0) + 1;
        personCounts[record.userName] = (personCounts[record.userName] || 0) + 1;
    }

    // only keep the records that match both filters
    const recordsShown = records.filter((record) =>
        (reasonFilter === "" || record.wasteReason === reasonFilter) &&
        (personFilter === "" || record.userName === personFilter)
    );

    // add up the cost of the records that are shown
    let totalCost = 0;
    for (const record of recordsShown) {
        totalCost = totalCost + record.foodQuantity * record.unitPrice;
    }

    return (
        <Layout title="Records">
            <div className="page-header">
                <h1>Records</h1>
                <button type="button" className="button button-outline button-small header-end" onClick={() => { setExported(""); setExporting(true); }} disabled={recordsShown.length === 0}><Download size={18} /> Export</button>
            </div>
            <p className="page-note">{recordsShown.length} {recordsShown.length === 1 ? "record" : "records"}, {moneyFormat(totalCost)} in total.</p>
            {exported && <div className="found-message"><Check size={18} /> Export ready · {exported}</div>}
            
            {/* if you use a reason button it filters the list and the total */}
            <div className="filter-chips">
                <button type="button" className={reasonFilter === "" ? "filter-chip active" : "filter-chip"} onClick={() => setReasonFilter("")}>
                    {reasonFilter === "" && <Check size={14} />} All reasons <span>{records.length}</span>
                </button>
                {Object.entries(reasonCounts).map(([reason, count]) => (
                    <button type="button" key={reason} className={reasonFilter === reason ? "filter-chip active" : "filter-chip"} onClick={() => setReasonFilter(reason)}>
                        {reasonFilter === reason && <Check size={14} />} {reason} <span>{count}</span>
                    </button>
                ))}
            </div>

    
            <div className="filter-chips">
                <button type="button" className={personFilter === "" ? "filter-chip active" : "filter-chip"} onClick={() => setPersonFilter("")}>
                    {personFilter === "" && <Check size={14} />} Everyone
                </button>
                {Object.entries(personCounts).map(([person, count]) => (
                    <button type="button" key={person} className={personFilter === person ? "filter-chip active" : "filter-chip"} onClick={() => setPersonFilter(person)}>
                        {personFilter === person && <Check size={14} />} {person} <span>{count}</span>
                    </button>
                ))}
            </div>
            <div className="list-card">
                {recordsShown.length === 0 && <p className="subtext list-empty">No waste recorded yet.</p>}

                {recordsShown.map((record) => (
                    <div key={record.id} className="list-row">
                        <div className="row-left">
                            <span className="avatar avatar-small">{initialsOf(record.userName)}</span>
                            <div>
                                <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                                <div className="subtext">{record.userName} · {record.wasteReason} · {shortDate(record.wasteDate)}</div>
                            </div>
                        </div>
                        <strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong>
                    </div>
                ))}
            </div>
            {/* exports the records that match the filters above */}
            {exporting && (
                <ExportRecords
                    records={recordsShown}
                    onClose={() => setExporting(false)}
                    onDone={(fileName) => { setExporting(false); setExported(fileName); }}
                />
            )}
        </Layout>
    );
}

export default Records;