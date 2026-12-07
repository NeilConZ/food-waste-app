import { useState, useEffect } from "react";
import InfoTip from "./InfoTip";
import { Link } from "react-router-dom";
import { Check, CircleAlert, Plus } from "lucide-react";
import { authorizationHeaders, shortDate, unitPriceText } from "./api";
import Layout from "./Layout";
import PurchaseRows from "./PurchaseRows";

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
    const [useByDate, setUseByDate] = useState('');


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

        if (useByDate && useByDate < purchaseDate) {
            setResponse("the use-by date can not be before the date bought.");
            return;
        }

        if (totalPrice === "" || totalPrice <=0) {
            setResponse("please enter a price above 0.");
            return;
        }


        const result = await fetch("http://localhost:3001/api/housePurchases", {
            method: "POST",
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodItem: foodItem.trim(), foodQuantity, foodUnit, totalPrice, purchaseDate, useByDate }),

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
        setUseByDate("");
        loadPurchases();

    }

    // the backend and the checks above both use response, a saved message starts with "Purchase Saved"
    const savedMessage = response.startsWith("Purchase Saved");

    return (
        <Layout title="Purchases">
            <div className="page-header">
                <div>
                    <h1>Purchases</h1>
                    <p className="subtext">{purchases.length} {purchases.length === 1 ? "purchase" : "purchases"}</p>
                </div>
                {/* food is added on My Food, this opens the Add food sheet there straight away */}
                <Link to="/household/myFood?add=1" className="button button-green button-small header-end header-wide"><Plus size={18} /> Add food</Link>
            </div>

            {/* purchase history, newest first */}
            <div className="list-card">
                <div className="list-card-header">
                    <h3>Purchase history</h3>
                    <span className="count-tag">{purchases.length}</span>
                </div>
                {purchases.length === 0 ? (
                    <p className="subtext list-empty">Nothing bought yet</p>
                ) : (
                    <>
                    <div className="table-scroll has-rows">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Food</th>
                                    <th>Quantity</th>
                                    <th>Date</th>
                                     <th>Use by</th>
                                    <th>Price per unit<InfoTip text="What you paid divided by the amount bought. Food bought in grams shows the price per kg. Waste costs use this price." /></th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {purchases.map((purchase) => (
                                    <tr key={purchase.id}>
                                       <td>{purchase.foodItem}</td>
                                       <td>{purchase.foodQuantity} {purchase.foodUnit}</td>
                                       <td>{shortDate(purchase.purchaseDate)}</td>
                                       <td>{purchase.useByDate ? shortDate(purchase.useByDate) : "-"}</td>
                                       <td>{unitPriceText(purchase.totalPrice, purchase.foodQuantity, purchase.foodUnit)}</td>
                                       <td>£{purchase.totalPrice.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <PurchaseRows purchases={purchases} showUseBy />
                    </>
                )}
            </div>

        </Layout>
    );
}

export default HousePurchases;
