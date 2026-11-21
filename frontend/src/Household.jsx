//this page will show the household section
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { authorizationHeaders } from "./api";
function Household(){
    const [purchases, setPurchases] = useState([]);
    const [foodItems, setFoodItems] = useState([]);
     function loadPurchases() {
            fetch("http://localhost:3001/api/housePurchases", {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(data));
        }

    function loadFoodItems(){
        fetch("http://localhost:3001/api/houseItems", {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(data));
    }
        useEffect(() => {
            loadPurchases();
            loadFoodItems();
        }, []); 

    return (
        <div>
            <h1>Household</h1>
            <Link to="/household/housePurchases">Record a new purchase</Link><br />
            <Link to="/household/houseWaste">Manage Waste</Link><br />
            <Link to="/household/houseAnalytics">View Analytics</Link>

            <h2>Current Stock</h2>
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

        </div>
    );
}


export default Household;