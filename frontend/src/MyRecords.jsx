import { useState, useEffect } from "react";
import Layout from "./Layout";
import { authorizationHeaders, moneyFormat } from "./api";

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
        <Layout title="My Records">
            <h1>My records</h1>
            <p className="subtext">{records.length} {records.length === 1 ? "record" : "records"}, {moneyFormat(totalCost)} in total</p>

            <div className="card">
               
                {records.length === 0 && <p className="subtext">You have not recorded any waste yet.</p>}

                {records.map((record) => (
                    <div key={record.id} className="list-row">
                        <div>
                            <strong>{record.foodItem}, {record.foodQuantity} {record.foodUnit}</strong>
                            <div className="subtext">{record.wasteReason} on {record.wasteDate}</div>
                        </div>
                        <strong>{moneyFormat(record.foodQuantity * record.unitPrice)}</strong>
                    </div>
                ))}
            </div>
        </Layout>
    );

}

export default MyRecords;
