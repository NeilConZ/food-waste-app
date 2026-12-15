import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, ChevronRight, Download, Search, SlidersHorizontal, X } from "lucide-react";
import Layout from "./Layout";
import { Tip } from "./GettingStarted";
import ExportRecords from "./ExportRecords";
import { Sheet } from "./AccountParts";
import { authorizationHeaders, moneyFormat, reasonMeanings, shortDate } from "./api";

// shows the first letters of the users name
function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

// manager page with every waste record in the restaurant, figma M2
// search by food, filter by reason or person, tap a record to see it
function Records() {
    const location = useLocation();
    const [records, setRecords] = useState([]);
    const [search, setSearch] = useState("");
    const [reasonFilter, setReasonFilter] = useState("");
    const [personFilter, setPersonFilter] = useState("");
    const [filtering, setFiltering] = useState(false);
    const [exporting, setExporting] = useState(false);
    // "Record deleted" comes back from the details page
    const [message, setMessage] = useState(location.state?.message || "");

    // loads all of the records once when the page opens
    useEffect(() => {
        fetch('http://localhost:3001/api/waste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(Array.isArray(data) ? data : []));
    }, []);

    // only keep the records that match the search and both filters
    const recordsShown = records.filter((record) =>
        record.foodItem.toLowerCase().includes(search.trim().toLowerCase()) &&
        (reasonFilter === "" || record.wasteReason === reasonFilter) &&
        (personFilter === "" || record.userName === personFilter)
    );

    // add up the cost of the records that are shown
    let totalCost = 0;
    for (const record of recordsShown) {
        totalCost = totalCost + record.foodQuantity * record.unitPrice;
    }

    const reasons = [...new Set(records.map((record) => record.wasteReason))];
    const people = [...new Set(records.map((record) => record.userName).filter(Boolean))];
    const filterCount = (reasonFilter ? 1 : 0) + (personFilter ? 1 : 0);

    return (
        <Layout title="Records">
            <div className="page-header">
                <div>
                    <h1>Records</h1>
                    <p className="subtext">{recordsShown.length} {recordsShown.length === 1 ? "record" : "records"} · {moneyFormat(totalCost)}</p>
                </div>
                <button type="button" className="button button-outline button-small header-end" onClick={() => { setMessage(""); setExporting(true); }} disabled={recordsShown.length === 0} data-tip={recordsShown.length === 0 ? "No records to export yet" : "Download the records shown as a spreadsheet"}><Download size={18} /> Export</button>
            </div>

            {message && <div className="found-message"><Check size={18} /> {message}</div>}
            <Tip id="records">Open a record to correct or delete it. Export gives you a spreadsheet or a PDF report for the owner.</Tip>

            <div className="search-filter">
                <div className="search-box">
                    <Search size={18} />
                    <input type="search" placeholder="Search records" aria-label="Search records" value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
                <button type="button" className={filterCount ? "button button-outline filter-button active" : "button button-outline filter-button"} onClick={() => setFiltering(true)} data-tip="Show only one reason or one person">
                    <SlidersHorizontal size={18} /> Filter{filterCount ? ` · ${filterCount}` : ""}
                </button>
            </div>

            {/* the filters in use, tap the x to take one off */}
            {filterCount > 0 && (
                <div className="filter-chips">
                    {reasonFilter && <button type="button" className="filter-chip active" onClick={() => setReasonFilter("")}>{reasonFilter} <X size={14} /></button>}
                    {personFilter && <button type="button" className="filter-chip active" onClick={() => setPersonFilter("")}>{personFilter} <X size={14} /></button>}
                </div>
            )}

            <div className="list-card">
                {records.length === 0 && <p className="subtext list-empty">No waste recorded yet. Records your staff make show up here.</p>}
                {records.length > 0 && recordsShown.length === 0 && <p className="subtext list-empty">No records match. Try a different search or filter.</p>}
                {recordsShown.map((record) => (
                    <Link key={record.id} to={`/restaurant/manager/records/${record.id}`} className="list-row food-row">
                        <div className="row-left">
                            <span className="avatar avatar-small" data-tip={`Recorded by ${record.userName}`}>{initialsOf(record.userName)}</span>
                            <div>
                                <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                                <div className="subtext"><span data-tip={reasonMeanings[record.wasteReason]}>{record.wasteReason}</span> · {shortDate(record.wasteDate)}</div>
                            </div>
                        </div>
                        <span className="row-end">
                            <span className="row-money">
                                <strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong>
                                <span className="subtext">{(record.userName || "").split(" ")[0]}</span>
                            </span>
                            <ChevronRight size={18} className="row-chevron" />
                        </span>
                    </Link>
                ))}
            </div>

            {filtering && (
                <FilterSheet
                    reasons={reasons}
                    people={people}
                    reasonFilter={reasonFilter}
                    personFilter={personFilter}
                    onClose={() => setFiltering(false)}
                    onApply={(reason, person) => { setReasonFilter(reason); setPersonFilter(person); setFiltering(false); }}
                />
            )}

            {/* exports the records that match the search and filters */}
            {exporting && (
                <ExportRecords
                    records={recordsShown}
                    onClose={() => setExporting(false)}
                    onDone={(fileName) => { setExporting(false); setMessage(`Export ready · ${fileName}`); }}
                />
            )}
        </Layout>
    );
}

// the Filter sheet from figma M2b, nothing changes until Apply is pressed
function FilterSheet({ reasons, people, reasonFilter, personFilter, onClose, onApply }) {
    const [reason, setReason] = useState(reasonFilter);
    const [person, setPerson] = useState(personFilter);

    function apply(event) {
        event.preventDefault();
        onApply(reason, person);
    }

    const chip = (value, current, set, label, tip) => (
        <button type="button" key={label} className={current === value ? "filter-chip active" : "filter-chip"} onClick={() => set(value)} data-tip={tip}>
            {current === value && <Check size={14} />} {label}
        </button>
    );

    return (
        <Sheet title="Filter" onClose={onClose} onSubmit={apply} saveText="Apply">
            <div className="field">
                <span className="field-label">Reason</span>
                <div className="filter-chips">
                    {chip("", reason, setReason, "All reasons")}
                    {reasons.map((name) => chip(name, reason, setReason, name, reasonMeanings[name]))}
                </div>
            </div>
            <div className="field">
                <span className="field-label">Recorded by</span>
                <div className="filter-chips">
                    {chip("", person, setPerson, "Everyone")}
                    {people.map((name) => chip(name, person, setPerson, name))}
                </div>
            </div>
            <button type="button" className="text-button reset-button" onClick={() => { setReason(""); setPerson(""); }}>Reset</button>
        </Sheet>
    );
}

export default Records;
