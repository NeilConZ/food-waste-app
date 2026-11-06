import { useState, useEffect } from "react";

function Manager() {

    const [records, setRecords] = useState([]);
    const [recordFilter, setRecordFilter] = useState('');


    useEffect(() =>  {
        fetch('http://localhost:3001/api/waste')
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    const shownRecord = records.filter(
        (record) => recordFilter === "" || record.reason === recordFilter);


    return (
        <div>
            <h1>Manager</h1>
            <h2>Waste Record</h2>

            <label>Filter by reason</label>
            <select value={recordFilter} onChange={(event) => setRecordFilter(event.target.value)}>
                <option value="">All Reasons</option>
                <option value="Moldy">Moldy</option>
                <option value="Expired">Expired</option>
                <option value="Burnt">Burnt</option>
                <option value="Undercooked">UnderCooked</option>
                <option value="Returned by customer">Returned by customer</option>
                <option value="Damaged">Damaged</option>
            </select>

            <p>Total records: {shownRecord.length}</p>

            {/*table of waste record */}
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Reason</th>
                    </tr>
                </thead>
                <tbody>
                    {/* shows records row by row */}
                    {shownRecord.map((record) => (
                        <tr key={record.id}>
                            <td>{record.waste_date}</td>
                            <td>{record.food_item}</td>
                            <td>{record.quantity}</td>
                            <td>{record.unit}</td>
                            <td>{record.reason}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default Manager;
