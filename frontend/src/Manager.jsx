import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList } from "recharts";
import { authorizationHeaders } from "./api";

function Manager() {

    const [records, setRecords] = useState([]);
    const [recordFilter, setRecordFilter] = useState('');
    const [trends, setTrends] = useState([]);

    const navigate = useNavigate();

    function logOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("userName");
        localStorage.removeItem("userRole");
        navigate("/login");
    }



    useEffect(() =>  {
        fetch('http://localhost:3001/api/waste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    useEffect(() =>  {
                fetch('http://localhost:3001/api/waste/trends?wasteReason=' + encodeURIComponent(recordFilter), {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(data));
    }, [recordFilter]);


    const shownRecord = records.filter(
        (record) => recordFilter === "" || record.wasteReason === recordFilter);

    const totalCost = shownRecord.reduce(
        (total, record) => total + record.foodQuantity * record.unitPrice, 0);

    const totalCostPerItem = {};

    shownRecord.forEach((record) => {
        if (!totalCostPerItem[record.foodItem]) {
            totalCostPerItem[record.foodItem] = { foodQuantity: 0, foodUnit: record.foodUnit, foodCost: 0};
        }


        totalCostPerItem[record.foodItem].foodQuantity += record.foodQuantity;
        totalCostPerItem[record.foodItem].foodCost += record.foodQuantity * record.unitPrice;

    });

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
    


    return (
        <div>
            <h1>Manager</h1>
            <button onClick={logOut}>Log out</button>
            <Link to = "/restaurant/manager/purchases">Record a Purchase</Link>
            <h2>Waste Record</h2>

            <label>Filter by reason</label>
            <select value={recordFilter} onChange={(event) => setRecordFilter(event.target.value)}>
                <option value="">All Reasons</option>
                <option value="Moldy">Moldy</option>
                <option value="Expired">Expired</option>
                <option value="Burnt">Burnt</option>
                <option value="Undercooked">Undercooked</option>
                <option value="Returned by customer">Returned by customer</option>
                <option value="Damaged">Damaged</option>
            </select>

            <h2>Waste Cost per week</h2>
            {trends.length === 0 ? (
                <p>No waste recorded yet.</p>
            ) : (
                <div style={{ width : "100%", height: 300 }}>
                    <ResponsiveContainer>
                        <BarChart data={trends} margin={{ top: 10, right: 20, bottom: 25, left: 20 }}>
                            <CartesianGrid strokeDasharray="3, 3" />
                            <XAxis dataKey="weekStart" label ={{ value: "Week Starting", position: "insideBottom", offset: -15 }} />
                            <YAxis label={{ value: "Cost (£)", angle: -90, position :"insideLeft"}} />
                            <Tooltip formatter={(value) => `£${value.toFixed(2)}`} />
                            <Bar dataKey="totalCost" name="Estimated cost" fill="green">
                            <LabelList dataKey="totalCost" position="top" formatter={(value) => `£${value.toFixed(2)}`}/>
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            <p>{trendMessage}</p>
            

            {/*table of waste record */}

            <h2>Waste History</h2>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Reason</th>
                        <th>Unit Price</th>
                        <th>Estimated Cost</th>
                    </tr>
                </thead>
                <tbody>
                    {/* shows records row by row */}
                    {shownRecord.map((record) => (
                        <tr key={record.id}>
                            <td>{record.wasteDate}</td>
                            <td>{record.foodItem}</td>
                            <td>{record.foodQuantity}</td>
                            <td>{record.foodUnit}</td>
                            <td>{record.wasteReason}</td>
                            <td>£{record.unitPrice.toFixed(2)}</td>
                            <td>£{(record.foodQuantity * record.unitPrice).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <h2>Estimated Cost per Item</h2>

            <p>Total records: {shownRecord.length}</p>
            <p>Estimated cost of waste: £{totalCost.toFixed(2)}</p>

            <table>
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Total Wasted</th>
                        <th>Estimated Cost</th>
                    </tr>
                </thead>
                <tbody>
                    {Object.entries(totalCostPerItem).map(([foodItem, totals]) => (
                        <tr key={foodItem}>
                            <td>{foodItem}</td>
                            <td>{totals.foodQuantity} {totals.foodUnit}</td>
                            <td>£{totals.foodCost.toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default Manager;
