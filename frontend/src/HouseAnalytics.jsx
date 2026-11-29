import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList, PieChart, Pie, Cell, Legend } from "recharts";

import { authorizationHeaders } from "./api";
import Layout from "./Layout";
// household analytics with spending and waste, a weekly chart, waste by reason and stock levels
function HouseAnalytics() {

    const [records, setRecords] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
    const [trends, setTrends] = useState([]);

    // load everything the charts need once when the page opens
    useEffect(() => {
        fetch('http://localhost:3001/api/houseWaste', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(data));
    }, []);

    useEffect(() => {
        fetch('http://localhost:3001/api/housePurchases', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setPurchases(data));
    }, []);

    useEffect(() => {
        fetch('http://localhost:3001/api/houseItems', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(data));
    }, []);

    useEffect(() => {
        // an empty reason means every reason is counted
        fetch('http://localhost:3001/api/houseWaste/trends?wasteReason=', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setTrends(data));
    }, []);



    //Top page summary totals
    const totalwasteCost = records.reduce(
        (total, record) => total + record.foodQuantity * record.unitPrice, 0);

    const totalSpent = purchases.reduce(
    (total, purchase) => total + purchase.totalPrice, 0);

    let wastePercentage = 0
    if (totalSpent > 0) {
        wastePercentage = (totalwasteCost / totalSpent) * 100;
    }


    //adds the reasons for waste up individually
    const costperReason = {};

    records.forEach((record) => {
        if (!costperReason[record.wasteReason]){
            costperReason[record.wasteReason] =0;
        }

        costperReason[record.wasteReason] += record.foodQuantity * record.unitPrice;
    }
    );

    //makes it so the piechart can use it
    const reasonData = Object.entries(costperReason).map(([reason, cost]) => ({
        reason: reason,
        cost: Number(cost.toFixed(2)),
    }));



    //Stock Levels
    // changes the item list into the shape the stock chart needs
    const stockData = foodItems.map((item) => ({
        name: item.foodItem,
        unit: item.foodUnit,
        remainingStock: item.remainingStock,
    }));


    //list of the differet units
    // one stock chart for each unit, because kg and items cannot share the same scale
    const units = [...new Set(stockData.map((item) => item.unit))]


    //piechart colours need to add more and variety but idk what the design team wants for that gonna ask mouad on monday probably
    const colours = ["#14FF00", "#35912D", "#98F092"]
    
    return(

        <Layout title="Analytics">
            <h1>Analytics</h1>
            <Link to="/household">Dashboard</Link><br />
            <Link to="/household/houseWaste">Waste Records</Link>

            <h2>Summary</h2>
            <p>Total spent: £{totalSpent.toFixed(2)}</p>
            <p>Total wasted: £{totalwasteCost.toFixed(2)}</p>
            <p>Waste as % of spending: {wastePercentage.toFixed(1)}%</p>


            <h2>Waste Cost Weekly</h2>
            {trends.length === 0 ? (
                <p>No waste recorded</p>
            ) : (
                <div style={{ width : "100%", height: 300 }}>
                    <ResponsiveContainer>
                        <BarChart data={trends} margin={{ top: 10, right: 20, bottom: 25, left: 20}}>
                            <CartesianGrid strokeDasharray="3, 3" />
                            <XAxis dataKey="weekStart" label={{ value: "Week Starting", position: "insideBottom", offset: -15}} />
                            <YAxis label={{ value: "Cost (£)", angle: -90, position: "insideLeft"}} />
                            <Tooltip formatter={(value) => `£${value.toFixed(2)}`} />
                            <Bar dataKey="totalCost" name="Estimated cost" fill="green">
                            <LabelList dataKey="totalCost" position="top" formatter={(value) => `£${value.toFixed(2)}`}/>
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
            <h2>Waste Cost by Reason</h2>
            {reasonData.length === 0 ? (
                <p>No waste recorded yet.</p>
            ) : (
                <div style={{ width : "100%", height: 300 }}>
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie data={reasonData} dataKey="cost" nameKey="reason" outerRadius={100} label={(entry) => `£${entry.cost.toFixed(2)}`}>
                                {reasonData.map((entry, index) => (
                                    <Cell key={entry.reason} fill={colours[index % colours.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => `£${value.toFixed(2)}`} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}

            <h2>Current Stock Levels</h2>
            {stockData.length === 0 ? (
                <p>No items in stock yet.</p>
            ) : (
                // draws a separate chart for each unit
                units.map((unit) =>(
                    <div key={unit}>
                        <h3>Stock in {unit}</h3>
                        <div style={{ width : "100%", height: 300 }}>
                        <ResponsiveContainer>
                            <BarChart data={stockData.filter((item) => item.unit === unit)} margin={{ top: 10, right: 20, bottom: 25, left: 20 }}>
                                <CartesianGrid strokeDasharray="3, 3" />
                                <XAxis dataKey="name" />
                                <YAxis label={{ value: unit, angle: -90, position :"insideLeft"}} />
                                <Tooltip />
                                <Bar dataKey="remainingStock" name="Remaining stock" fill="green">
                                <LabelList dataKey="remainingStock" position="top" />
                                </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        ))
    )}
        </Layout>
    );
}    

export default HouseAnalytics;