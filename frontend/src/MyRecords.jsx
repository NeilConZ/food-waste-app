import { useState, useEffect } from "react";
import Layout from "./Layout";
import { Lock } from "lucide-react";
import { authorizationHeaders, moneyFormat, shortDate } from "./api";

function MyRecords() {
    const [records, setRecords] = useState([]);



    useEffect(() => {
        fetch('http://localhost:3001/api/waste/mine', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);


    let totalCost = 0;
    for (const record of records) {
        totalCost = totalCost + record.foodQuantity * record.unitPrice;
    }


    return (
        <Layout title="My records">
            <h1>My records</h1>
            <p className="page-note"><Lock size={16} /> Only your records are shown. {records.length} {records.length === 1 ? "record" : "records"}, {moneyFormat(totalCost)} in total.</p>

            <div className="list-card">

                {records.length === 0 && <p className="subtext list-empty">You have not recorded any waste yet.</p>}

                {records.map((record) => (
                    <div key={record.id} className="list-row">
                        <div>
                            <strong>{record.foodItem} · {record.foodQuantity} {record.foodUnit}</strong>
                            <div className="subtext">{record.wasteReason} · {shortDate(record.wasteDate)}</div>
                        </div>
                        <strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong>
                    </div>
                ))}
            </div>
        </Layout>
    );

}

export default MyRecords;
