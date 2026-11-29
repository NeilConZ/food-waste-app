import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { authorizationHeaders } from "./api";
import Layout from "./Layout";

// the household records food they have bought and sees the purchase history
function HousePurchases() {
    // what is typed into the form, the date starts as today
    const [foodItem, setFoodItem] = useState('');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [foodUnit, setFoodUnit] = useState('kg');
    const [totalPrice, setTotalPrice] = useState('');
    const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
    const [response, setResponse] = useState('');
    const [purchases, setPurchases] = useState([]);


     // gets the purchases of this household for the history table
     function loadPurchases() {
            fetch("http://localhost:3001/api/housePurchases", {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(data));
        }


        // load the history once when the page opens
        useEffect(() => {
            loadPurchases();
        }, []); 


    // runs when the purchase form is sent
    async function Submit(event) {
        event.preventDefault();

        // quick checks before sending anything
        if (foodItem.trim() === "") {
            setResponse('please enter a food item.');
            return;
        }

        if (foodQuantity === "" || foodQuantity <=0) {
            setResponse("please enter a quantity above 0.");
            return;
        }

        if (totalPrice === "" || totalPrice <=0) {
            setResponse("please enter a price above 0.");
            return;
        }


        const result = await fetch("http://localhost:3001/api/housePurchases", {
            method: "POST",
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodItem: foodItem.trim(), foodQuantity, foodUnit, totalPrice, purchaseDate }),

        });


        // for example the item was already bought in a different unit
        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }

        // show what was saved, clear the form and update the history
        setResponse(`Purchase Saved: ${foodQuantity} ${foodUnit} of ${foodItem} for £${totalPrice} on ${purchaseDate}`);


       

        setFoodItem("");
        setFoodQuantity("");
        setTotalPrice("");
        loadPurchases();

    }

    return (
        <Layout title="Purchases">
            <h1>Purchases</h1>
            <Link to="/household">Back to dashboard</Link>
            <h2>Record a Purchase</h2>

            {/* the purchase form */}
            <form onSubmit={Submit}>

            <label>Item</label>
            <input value={foodItem} onChange={(event) => setFoodItem(event.target.value)} />
            
            <label>Quantity</label>
            <input type="number" step={0.01} value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />

            <label>unit</label>
            <select value={foodUnit} onChange={(event) => setFoodUnit(event.target.value)}>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="servings">servings</option>
                <option value="items">items</option>
            </select>

            <label>Total Price Paid (£)</label>
            <input type="number" step= {0.01} value={totalPrice} onChange={(event) => setTotalPrice(event.target.value)} />

            <label>Date Purchased</label>
            <input type="date" value={purchaseDate} onChange={(event) => setPurchaseDate(event.target.value)}/>

            
            <button type="submit">Submit</button>
            </form>
            <p>{response}</p>

            <h2>Purchase History</h2>

            {/* purchase history, newest first */}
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

export default HousePurchases;