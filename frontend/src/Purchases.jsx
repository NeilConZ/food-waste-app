import { useState, useEffect } from "react";
import InfoTip from "./InfoTip";
import { Link } from "react-router-dom";
import { Check, CircleAlert } from "lucide-react";
import { authorizationHeaders, moneyFormat, shortDate, unitPriceText, apiUrl, localDay } from "./api";
import Layout from "./Layout";
import PurchaseRows from "./PurchaseRows";

// the manager records food the restaurant has bought and sees the purchase history
function Purchases() {
    // what is typed into the form, the date starts as today
    const [foodItem, setFoodItem] = useState('');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [foodUnit, setFoodUnit] = useState('kg');
    const [totalPrice, setTotalPrice] = useState('');
    const [purchaseDate, setPurchaseDate] = useState(localDay(0));
    const [response, setResponse] = useState('');
    const [purchases, setPurchases] = useState([]);
    // true while the purchase is being saved, so a double tap can not save it twice
    const [saving, setSaving] = useState(false);

    // today, so the date box can not go past it
    const today = localDay(0);

    // the symbol for the restaurant's currency
    const currencySymbol = { GBP: "£", EUR: "€", USD: "$" }[localStorage.getItem("currency")] || "£";


     // gets the purchases of this restaurant for the history table
     function loadPurchases() {
            fetch(`${apiUrl}/api/purchases`, {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(Array.isArray(data) ? data : []));
        }


        // load the history once when the page opens
        useEffect(() => {
            loadPurchases();
        }, []); 


    // runs when the purchase form is sent
    async function Submit(event) {
        event.preventDefault();

        // already saving, so ignore another tap
        if (saving) return;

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

        // food can not have been bought on a day that has not happened yet
        if (purchaseDate === "" || purchaseDate > today) {
            setResponse("please enter a date that is not in the future.");
            return;
        }

        setSaving(true);
        try {
            const result = await fetch(`${apiUrl}/api/purchases`, {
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
            setResponse(`Purchase Saved: ${foodQuantity} ${foodUnit} of ${foodItem} for ${moneyFormat(Number(totalPrice))} on ${purchaseDate}`);


       

            setFoodItem("");
            setFoodQuantity("");
            setTotalPrice("");
            loadPurchases();
        } catch {
            setResponse("Could not save, please check your connection and try again.");
        } finally {
            setSaving(false);
        }

    }

    // true when the last message was a save and not an error, so it shows with a tick and not as an error
    const savedMessage = response.startsWith("Purchase Saved");

    return (
        <Layout title="Purchases">
            <div className="page-header">
                <div>
                    <h1>Purchases</h1>
                    <p className="subtext">{purchases.length} {purchases.length === 1 ? "purchase" : "purchases"}</p>
                </div>
            </div>

            <div className="purchase-layout">
            {/* the purchase form */}
            <form onSubmit={Submit} className="card form-card add-food" noValidate>
                <h3>Record a purchase</h3>

                {response && !savedMessage && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response.charAt(0).toUpperCase() + response.slice(1)}</strong>
                    </div>
                )}
                {savedMessage && <div className="found-message"><Check size={18} /> {response}</div>}

                <div className="field">
                    <label htmlFor="buy-item">Food name</label>
                    <input id="buy-item" placeholder="e.g. Chicken thighs" value={foodItem} onChange={(event) => setFoodItem(event.target.value)} />
                </div>

                <div className="two-columns">
                    <div className="field">
                        <label htmlFor="buy-quantity">Quantity</label>
                        <input id="buy-quantity" type="number" step={0.01} placeholder="e.g. 2" value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="buy-unit">Unit</label>
                        <select id="buy-unit" value={foodUnit} onChange={(event) => setFoodUnit(event.target.value)}>
                            <option value="kg">kg</option>
                            <option value="g">g</option>
                            <option value="servings">servings</option>
                            <option value="items">items</option>
                        </select>
                    </div>
                </div>

                {/* on a phone the date box was cut off next to the price, so these two stack */}
                <div className="two-columns stack-on-phone">
                    <div className="field">
                        <label htmlFor="buy-price">Price paid ({currencySymbol})</label>
                        <input id="buy-price" type="number" step= {0.01} placeholder="0.00" value={totalPrice} onChange={(event) => setTotalPrice(event.target.value)} />
                    </div>

                    <div className="field">
                        <label htmlFor="buy-date">Date bought</label>
                        <input id="buy-date" type="date" max={today} value={purchaseDate} onChange={(event) => setPurchaseDate(event.target.value)}/>
                    </div>
                </div>

                <button type="submit" className="button button-green" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </form>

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
                                       <td>{unitPriceText(purchase.totalPrice, purchase.foodQuantity, purchase.foodUnit)}</td>
                                       <td>{moneyFormat(purchase.totalPrice)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <PurchaseRows purchases={purchases} />
                    </>
                )}
            </div>

            </div>

        </Layout>
    );
}

export default Purchases;
