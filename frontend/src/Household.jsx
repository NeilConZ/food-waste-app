//this page will show the household section
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
function Household(){
    const [purchases, setPurchases] = useState([]);
     function loadPurchases() {
            fetch("http://localhost:3001/api/housePurchases")
            .then((result) => result.json())
            .then((data) => setPurchases(data));
        }

        useEffect(() => {
            loadPurchases();
        }, []); 

    return (
        <div>
            <h1>Household</h1>
            <Link to="/household/housePurchases">Record a new purchase</Link><br />
            <Link to="/household/houseWaste">Manage Waste</Link>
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