import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LabelList, PieChart, Pie, Cell, Legend } from "recharts";

import { TrendingDown } from "lucide-react";
import { authorizationHeaders, shortDate } from "./api";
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


    // chart colours come from the brand: dark green bars and amber for the latest week

    
    // biggest reason first, for the "Most wasted" bars
    const topReasons = [...reasonData].sort((a, b) => b.cost - a.cost);
    const biggestReason = topReasons.length ? topReasons[0].cost : 0;

    return(

        <Layout title="Analytics">
            <h1>Analytics</h1>

            <div className="card">
                <p className="headline"><TrendingDown size={22} /> £{totalwasteCost.toFixed(2)} wasted so far</p>
                <p className="subtext">That's {wastePercentage.toFixed(1)}% of the £{totalSpent.toFixed(2)} spent on food.</p>
            </div>

            <div className="insight-grid">
                <div className="card">
                    <h3>Waste cost per week</h3>
                    {trends.length === 0 ? (
                        <p className="subtext">No waste recorded</p>
                    ) : (
                        <div className="chart-box">
                            <ResponsiveContainer>
                                <BarChart data={trends} margin={{ top: 20, right: 8, bottom: 0, left: -12 }}>
                                    <CartesianGrid vertical={false} stroke="#e5e5de" />
                                    <XAxis dataKey="weekStart" tickFormatter={shortDate} tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                    <YAxis tickFormatter={(value) => `£${value}`} tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                    <Tooltip formatter={(value) => `£${value.toFixed(2)}`} labelFormatter={(label) => `Week of ${shortDate(label)}`} />
                                    <Bar dataKey="totalCost" name="Estimated cost" barSize={26} radius={[2, 2, 0, 0]}>
                                        {/* the newest week is amber like the design, the rest are green */}
                                        {trends.map((week, index) => (
                                            <Cell key={week.weekStart} fill={index === trends.length - 1 ? "#ff9f0a" : "#0b3d2e"} />
                                        ))}
                                        <LabelList dataKey="totalCost" position="top" formatter={(value) => `£${value.toFixed(2)}`} style={{ fontSize: 11, fontWeight: 600, fill: "#13201b" }} />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                <div className="card">
                    <h3>Most wasted</h3>
                    {topReasons.length === 0 ? (
                        <p className="subtext">No waste recorded yet.</p>
                    ) : (
                        <div className="bar-list">
                            {topReasons.map((entry) => (
                                <div key={entry.reason} className="bar-row">
                                    <span>{entry.reason}</span>
                                    <span className="bar-track"><span className="bar-fill" style={{ display: "block", width: `${(entry.cost / biggestReason) * 100}%` }}></span></span>
                                    <strong>£{entry.cost.toFixed(2)}</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <h2 className="section-title">Current stock levels</h2>
            {stockData.length === 0 ? (
                <p className="subtext">No items in stock yet.</p>
            ) : (
                // draws a separate chart for each unit
                units.map((unit) =>(
                    <div key={unit} className="card">
                        <h3>Stock in {unit}</h3>
                        <div className="chart-box">
                        <ResponsiveContainer>
                            <BarChart data={stockData.filter((item) => item.unit === unit)} margin={{ top: 20, right: 8, bottom: 0, left: -12 }}>
                                <CartesianGrid vertical={false} stroke="#e5e5de" />
                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: "#5e6b64" }} axisLine={false} tickLine={false} />
                                <Tooltip />
                                <Bar dataKey="remainingStock" name="Remaining stock" fill="#0b3d2e" barSize={26} radius={[2, 2, 0, 0]}>
                                <LabelList dataKey="remainingStock" position="top" style={{ fontSize: 11, fontWeight: 600, fill: "#13201b" }} />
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
