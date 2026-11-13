import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

function Manager() {

    const [records, setRecords] = useState([]);
    const [recordFilter, setRecordFilter] = useState('');

    const navigate = useNavigate();

    function logOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("userName");
        localStorage.removeItem("userRole");
        navigate("/login");
    }



    useEffect(() =>  {
        fetch('http://localhost:3001/api/waste')
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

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
