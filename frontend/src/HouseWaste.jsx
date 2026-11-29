import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList } from "recharts";
import { authorizationHeaders } from "./api";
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
    


    return (
        <Layout title="Waste">
            <h1>Waste</h1>
            <Link to="/household">Back to dashboard</Link><br />
            <Link to = "/household/houseRecordWaste">Record Waste</Link>
            <h2>Waste Record</h2>

            <label>Filter by reason</label>
            {/* changing this updates both tables */}
            <select value={recordFilter} onChange={(event) => setRecordFilter(event.target.value)}>
                <option value="">All Reasons</option>
                <option value="Moldy">Moldy</option>
                <option value="Expired">Expired</option>
                <option value="Burnt">Burnt</option>
                <option value="Undercooked">Undercooked</option>
                <option value="Returned by customer">Returned by customer</option>
                <option value="Damaged">Damaged</option>
            </select>
            

            {/*table of waste record */}

            <h2>Waste History</h2>
            {/* every waste record, newest first */}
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

            {/* the totals for each item */}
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
        </Layout>
    );
}

export default HouseWaste;
