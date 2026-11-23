import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, } from "recharts";
import { Wallet, Scale, ClipboardList } from "lucide-react";
import { authorizationHeaders, moneyFormat } from "./api";



//shows initals next to records
function initialsOf(name) {
    return (name || "").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}


// waste record cost
function recordCost(record) {
    return record.foodQuantity * record.unitPrice;
}



// manager page with the invite code, weekly waste chart, waste history and cost for each item
function Manager() {

    // records is all waste for this restaurant, trends is the weekly totals for the chart
    const [records, setRecords] = useState([]);
    const [trends, setTrends] = useState([]);
    // the restaurant name and invite code, empty until it loads
    const [restaurant, setRestaurant] = useState(null);
    const [copied, setCopied] = useState(false);

    // copy the invite code and change the button to say Copied
    function copyCode() {
        navigator.clipboard.writeText(restaurant.inviteCode);
        setCopied(true);
    }

   

    


    // load the waste records once when the page opens
    useEffect(() =>  {
        fetch('http://localhost:3001/api/waste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));

        fetch('http://localhost:3001/api/waste/trends', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(data));
    

        fetch('http://localhost:3001/api/myRestaurant', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRestaurant(data));
    }, []);


    //gets the dates from 4 and 8 weeks ago
    const fourWeekAgo = new Date();
    fourWeekAgo.setDate(fourWeekAgo.getDate() - 28);
    const eightWeekAgo = new Date();
    fourWeekAgo.setDate(fourWeekAgo.getDate() - 56);

    //gets record from 4 and 8 weeks ago
    const lastFourWeeks = records.filter((record) => new Date(record.wasteDate) >= fourWeekAgo);

    const fourWeekBefore = records.filter((record) => new Date(record.wasteDate) >= eightWeekAgo && new Date(record.wasteDate) < fourWeekAgo);


    //adds up cost from those times
    const totalCost = lastFourWeeks.reduce((total, record) => total + recordCost(record), 0);

    const previousCost = fourWeekBefore.reduce((total, record) => total + recordCost(record), 0);

    
    let textChange = "There is nothing to compare with yet";
    if (previousCost > 0) {
        const percentage = Math.round(((totalCost - previousCost) / previousCost) * 100);
        if (percentage < 0) {
            textChange = `${Math.abs(percentage)}% lower than the last period`;
        } else if (percent > 0) {
            textChange = `${Math.abs(percentage)}% higher than the last period`;
        } else { 
            textChange = "The same as last period";
    }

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
        <div>
            <h1>Manager</h1>
            <button onClick={logOut}>Log out</button>
            <Link to = "/restaurant/manager/purchases">Record a Purchase</Link>
            {/* only shows once the restaurant details have loaded */}
            {restaurant && (
                <div className="restaurant-info">
                    <h2>{restaurant.restaurantName}</h2>
                    <p className="hint">Staff invite code: share this with staff members so they can join.</p>
                    <div className="invite-box">
                        <span className="invite-code">{restaurant.inviteCode}</span>
                        <button type="button" className="button button-white" onClick={copyCode}>
                            {copied ? "Copied" : "Copy"}
                        </button>
                    </div>
                </div>
            )}
            <h2>Waste Record</h2>

            {/* changing this updates the chart and both tables */}
            <label>Filter by reason</label>
            <select value={recordFilter} onChange={(event) => setRecordFilter(event.target.value)}>
                <option value="">All Reasons</option>
                <option value="Preparation waste">Preparation waste</option>
                <option value="Spoiled">Spoiled</option>
                <option value="Expired">Expired</option>
                <option value="Incorrect order">Incorrect order</option>
                <option value="Overproduction">Overproduction</option>
                <option value="Customer leftovers">Customer leftovers</option>
            </select>

            <h2>Waste Cost per week</h2>
            {/* bar chart of waste cost each week, or a message if there is nothing yet */}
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
        </div>
    );
}

export default Manager;
