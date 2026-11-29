//this page will show the household section
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { authorizationHeaders } from "./api";
import Layout from "./Layout";

// household home page with the household name, links to other pages, stock and purchases
function Household(){
    const [purchases, setPurchases] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
    const [household, setHousehold] = useState(null);


     // the purchase history of this household
     function loadPurchases() {
            fetch("http://localhost:3001/api/housePurchases", {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(data));
        }

    // the items the household has bought and how much of each is left
    function loadFoodItems(){
        fetch("http://localhost:3001/api/houseItems", {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(data));
    }
        // load everything once when the page opens
        useEffect(() => {
            loadPurchases();
            loadFoodItems();
            loadHousehold();
        }, []); 

    
    // the name, number of people and reminder setting from sign up
    // older accounts made before this was added do not have one, so only save it if it worked
    async function loadHousehold () {
        const result = await fetch("http://localhost:3001/api/myHousehold", {headers: authorizationHeaders()});
        if (result.ok) {
            setHousehold(await result.json());
        }
    }

    return (
        <Layout title="Home">
            {/* show the household name if we have it, if not just show Household */}
            <h1>{household ? household.householdName : "Household"}</h1>
            {household && (
                <p className="hint">
                    {household.householdPeople} {household.householdPeople === 1 ? "person" : "people"}
                    {household.useByReminder === 1 && " · Use-by reminders on"}
                </p>
            )}
            <Link to="/household/housePurchases">Record a new purchase</Link><br />
            <Link to="/household/houseWaste">Manage Waste</Link><br />
            <Link to="/household/houseAnalytics">View Analytics</Link>

            <h2>Current Stock</h2>
            {/* stock table, or a message if nothing has been bought yet */}
            {foodItems.length === 0 ? (
                <p>No Items in stock</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th>Remaining Stock</th>
                            <th>Unit</th>
                        </tr>
                    </thead>
                    <tbody>
                        {foodItems.map((item) => (
                            <tr key={item.id}>
                                <td>{item.foodItem}</td>
                                <td>{item.remainingStock <= 0 ? "Out of Stock" : item.remainingStock}</td>
                                <td>{item.foodUnit}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )    
            }
            <h2>Purchase History</h2>

            {/* everything bought, newest first */}
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Price per Unit</th>
                        <th>Total Price</th>
                        
                    </tr>
                </thead>
                <tbody>
                    {purchases.map((purchase) => (
                        <tr key={purchase.id}>
                           <td>{purchase.purchaseDate}</td>
                           <td>{purchase.foodItem}</td>
                           <td>{purchase.foodQuantity}</td>
                           <td>{purchase.foodUnit}</td>
                           <td>£{(purchase.totalPrice / purchase.foodQuantity).toFixed(2)}</td>
                           <td>£{purchase.totalPrice.toFixed(2)}</td>
                           
                        </tr>  
                    ))}
                </tbody>
            </table>

        </Layout>
    );
}


export default Household;