import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Pencil, Trash2, Check } from "lucide-react";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat } from "./api";
import { DeleteRecordSheet, EditRecordSheet } from "./EditRecordSheet";

// one waste record, figma M4, with Edit (M11) and Delete (M13)
function RecordDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [record, setRecord] = useState(null);
    const [missing, setMissing] = useState(false);
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch("http://localhost:3001/api/waste", { headers: authorizationHeaders() })
        .then((result) => result.json())
        .then((data) => {
            const found = Array.isArray(data) ? data.find((item) => item.id === Number(id)) : null;
            if (found) setRecord(found);
            else setMissing(true);
        });
    }, [id]);

    if (missing) {
        return (
            <Layout title="Record">
                <Link to="/restaurant/manager/records" className="back-pill"><ChevronLeft size={18} /> Back</Link>
                <div className="card"><p className="subtext">This record could not be found. It may have been deleted.</p></div>
            </Layout>
        );
    }
    if (!record) {
        return <Layout title="Record"><p className="subtext">Loading...</p></Layout>;
    }

    const date = new Date(record.wasteDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

    return (
        <Layout title="Record">
            <div className="item-page">
                <div className="item-top">
                    <Link to="/restaurant/manager/records" className="back-pill"><ChevronLeft size={18} /> Back</Link>
                </div>
                <h1 className="keep-title record-title">{record.foodItem} · {record.foodQuantity} {record.foodUnit}</h1>
                <p className="item-status"><span className="stock-tag stock-tag-amber">{record.wasteReason}</span></p>

                {message && <div className="found-message"><Check size={18} /> {message}</div>}

                <div className="list-card detail-list">
                    <div className="list-row"><div><strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong><div className="subtext">Estimated cost</div></div></div>
                    <div className="list-row"><div><strong>{date}</strong><div className="subtext">Date</div></div></div>
                    <div className="list-row"><div><strong>{record.userName || "Unknown"}</strong><div className="subtext">Recorded by</div></div></div>
                    <div className="list-row"><div><strong>{moneyFormat(record.unitPrice)} per {record.foodUnit}</strong><div className="subtext">Price paid</div></div></div>
                </div>

                <div className="item-buttons">
                    <button type="button" className="button button-outline" onClick={() => setEditing(true)}><Pencil size={18} /> Edit</button>
                    <button type="button" className="delete-button" onClick={() => setDeleting(true)}><Trash2 size={18} /> Delete</button>
                </div>
            </div>

            {editing && (
                <EditRecordSheet
                    record={record}
                    onClose={() => setEditing(false)}
                    onSaved={(updated) => { setRecord({ ...record, ...updated }); setEditing(false); setMessage("Record updated"); }}
                />
            )}
            {deleting && (
                <DeleteRecordSheet
                    record={record}
                    onClose={() => setDeleting(false)}
                    onDeleted={() => navigate("/restaurant/manager/records", { state: { message: "Record deleted" } })}
                />
            )}
        </Layout>
    );
}

export default RecordDetails;
