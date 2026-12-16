//useState allows react to remember changes to the state of "item" which is inputted below
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Plus } from "lucide-react";
import Layout from "./Layout";
import { Tip } from "./GettingStarted";
import { authorizationHeaders, moneyFormat, shortDate, apiUrl, roundAmount } from "./api";


//staff home page with a button to record waste, quick record buttons and the latest records
function Staff() {
    // the items the restaurant has bought and the last 5 waste records
    const [foodItems, setFoodItems] = useState([]);
    const [records, setRecords] = useState([]);

    // for hello message
    const firstName = (localStorage.getItem("userName") || "").split(" ")[0];

    // gets the items this restaurant has bought and how much is left, for the dropdown
    function loadFoodItems() {
        fetch(`${apiUrl}/api/items`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(Array.isArray(data) ? data : []));
    }


    //gets records for recent list
    function loadRecords() {
        fetch(`${apiUrl}/api/waste/recent`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setRecords(Array.isArray(data) ? data : []));
    }


    // load the items once when the page opens
    useEffect(() => {
        loadFoodItems();
        loadRecords();
    }, []);



    return (
        <Layout title="Home">
            <h1 className="hello keep-title">Hi {firstName}</h1>
            <Tip id="staff-home">Record waste as soon as it's thrown away, not at the end of your shift. You can fix your own records from today and yesterday.</Tip>

            <div className="card card-green">
                <h2>Threw something away?</h2>
                <Link to="/restaurant/staff/record" className="button button-white record-button"><Plus size={18} /> Record waste</Link>
            </div>

            <div className="card">
                <h3>Quick record</h3>
                <div className="quick-buttons">
                    {foodItems.filter((item) => item.remainingStock > 0).slice(0, 6).map((item) => (
                        <Link key ={item.id} to={`/restaurant/staff/record?item=${encodeURIComponent(item.foodItem)}`} className="quick-button" data-tip={`${roundAmount(item.remainingStock)} ${item.foodUnit} left · tap to record waste`}>{item.foodItem}</Link>
                    ))}
                </div>   
            </div>

            <div className="list-card">
                <div className="list-card-header">
                    <h3>Recent</h3>
                    <Link to="/restaurant/staff/records" className="text-button"><ArrowRight size={18} /> My records</Link>
                </div>

                {records.length === 0 && <p className="subtext list-empty">There is no waste recorded yet</p>}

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

            <Link to ="/restaurant/help" className="guide-link"><BookOpen size={18}/> How to record waste</Link>
        </Layout>

    );
}

export default Staff;