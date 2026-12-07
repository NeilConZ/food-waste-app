import { useState, useEffect } from "react";
import Layout from "./Layout";
import { Check, ChevronRight, Lock } from "lucide-react";
import { authorizationHeaders, moneyFormat, shortDate } from "./api";
import { DeleteRecordSheet, EditRecordSheet } from "./EditRecordSheet";

// staff can change their own records from today and yesterday, like figma S7 and S11
function canEdit(record) {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return record.wasteDate >= yesterday;
}

function MyRecords() {
    const [records, setRecords] = useState([]);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [message, setMessage] = useState("");

    function loadRecords() {
        fetch('http://localhost:3001/api/waste/mine', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(Array.isArray(data) ? data : []));
    }

    useEffect(() => {
        loadRecords();
    }, []);

    let totalCost = 0;
    for (const record of records) {
        totalCost = totalCost + record.foodQuantity * record.unitPrice;
    }

    function done(text) {
        setEditing(null);
        setDeleting(null);
        setMessage(text);
        loadRecords();
    }

    return (
        <Layout title="My records">
            <h1>My records</h1>
            <p className="page-note"><Lock size={16} /> Only your records are shown. {records.length} {records.length === 1 ? "record" : "records"}, {moneyFormat(totalCost)} in total.</p>
            {message && <div className="found-message"><Check size={18} /> {message}</div>}

            <div className="list-card">
                {records.length === 0 && <p className="subtext list-empty">You have not recorded any waste yet.</p>}
                {records.map((record) => {
                    const inside = (
                        <>
                            <div>
                                <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                                <div className="subtext">{record.wasteReason} · {shortDate(record.wasteDate)}</div>
                            </div>
                            <span className="row-end">
                                <strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong>
                                {canEdit(record) && <ChevronRight size={18} className="row-chevron" />}
                            </span>
                        </>
                    );
                    // older records can not be changed, so they are not buttons
                    return canEdit(record) ? (
                        <button type="button" key={record.id} className="list-row row-button" onClick={() => { setMessage(""); setEditing(record); }}>{inside}</button>
                    ) : (
                        <div key={record.id} className="list-row">{inside}</div>
                    );
                })}
            </div>
            <p className="subtext">You can change your records from today and yesterday. Ask your manager to change older ones.</p>

            {editing && (
                <EditRecordSheet
                    record={editing}
                    onClose={() => setEditing(null)}
                    onSaved={() => done("Record updated")}
                    onDelete={() => { setDeleting(editing); setEditing(null); }}
                />
            )}
            {deleting && <DeleteRecordSheet record={deleting} onClose={() => setDeleting(null)} onDeleted={() => done("Record deleted")} />}
        </Layout>
    );
}

export default MyRecords;
