import { useState, useEffect } from "react";
import InfoTip from "./InfoTip";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { authorizationHeaders, shortDate, unitPriceText, apiUrl } from "./api";
import Layout from "./Layout";
import PurchaseRows from "./PurchaseRows";

// the household records food they have bought and sees the purchase history
function HousePurchases() {
    const [purchases, setPurchases] = useState([]);

     // gets the purchases of this household for the history table
     function loadPurchases() {
            fetch(`${apiUrl}/api/housePurchases`, {headers: authorizationHeaders()})
            .then((result) => result.json())
            .then((data) => setPurchases(Array.isArray(data) ? data : []));
        }


        // load the history once when the page opens
        useEffect(() => {
            loadPurchases();
        }, []); 


    // food is added on My Food now, so this page only shows the history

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
