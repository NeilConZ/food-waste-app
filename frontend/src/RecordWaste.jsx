import InfoTip from "./InfoTip";
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CircleAlert, CircleCheck, CircleHelp, Clock, Plus } from "lucide-react";
import Layout from "./Layout";
import BinTip from "./BinTip";
import { authorizationHeaders, moneyFormat, apiUrl, localDay, roundAmount, restaurantReasons } from "./api";

// page where staff record thrown food

function RecordWaste() {
    // the quick record buttons on the home page put the item name in the address
    // so when the page opens that item is already picked
    const [searchParams] = useSearchParams();
    const [foodItem, setFoodItem] = useState(searchParams.get("item") || '');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [wasteUnit, setWasteUnit] = useState('');
    const [wasteReason, setWasteReason] = useState('');
    const [wasteDate, setWasteDate] =useState(localDay(0));
    // the date is today unless they press Change, like figma S2 and S13
    const [changingDate, setChangingDate] = useState(false);
    const [response, setResponse] = useState("");
    const [foodItems, setFoodItems] = useState([]);
    // what was just saved, so we can show the "Waste recorded" screen
    const [saved, setSaved] = useState(null);
    // true while the record is being saved, so a double tap can not save it twice
    const [saving, setSaving] = useState(false);

      // managers and staff go back to their correct corresponding home page
    const homePage = localStorage.getItem("userRole") === "manager" ? "/restaurant/manager" : "/restaurant/staff";



    // gets the items this restaurant has bought and how much is left, for the dropdown
    function loadFoodItems() {
        fetch(`${apiUrl}/api/items`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(Array.isArray(data) ? data : []));
    }


    // load the items once when the page opens
    useEffect(() => {
        loadFoodItems();
    }, []);

    // if an item came from the home page, set its unit once the items have loaded
    useEffect(() => {
        if (foodItem !== "" && wasteUnit === "") {
            itemChosen(foodItem);
        }
    }, [foodItems]);

    // all the details of the item picked in the dropdown
    const selectedItem = foodItems.find((item) => item.foodItem === foodItem);

    // food that has run out can not be thrown away, so it is left out of the lists
    const inStock = foodItems.filter((item) => item.remainingStock > 0);

    // kg and g can be swapped, anything else like items or servings must use its own unit
    let unitOptions = [];
    if (selectedItem) {
        if (selectedItem.foodUnit === 'kg' || selectedItem.foodUnit === 'g') {
            unitOptions = ['kg', 'g'];
        } else {
            unitOptions = [selectedItem.foodUnit];
        }
    }

    //estimates the waste cost
    let costEstimated = 0;
    if (selectedItem && foodQuantity > 0) {
        let quantity = Number(foodQuantity);
        if (wasteUnit === 'g' && selectedItem.foodUnit === 'kg') {
            quantity = quantity / 1000;
        } else if (wasteUnit === 'kg' && selectedItem.foodUnit === 'g') {
            quantity = quantity * 1000;
        }
        costEstimated = quantity * selectedItem.unitPrice;
    }    


    function itemChosen(name) {
        setFoodItem(name);
        const item = foodItems.find((i) => i.foodItem === name);
        setWasteUnit(item ? item.foodUnit : '');
    }
    
    // runs when the waste form is sent
    async function Submit(event) {

        event.preventDefault();

        // already saving, so ignore another tap
        if (saving) return;

        // quick checks so we do not send half a form
        if (foodItem === "") {
            setResponse('please enter a food item.');
            return;
        }

        if (foodQuantity === "" || foodQuantity <=0) {
            setResponse("please enter a quantity above 0.");
            return;
        }

        if (wasteReason === ""){
            setResponse("please enter a reason");
            return;
        }

        setSaving(true);
        try {
            const result = await fetch (`${apiUrl}/api/waste`, {
                method: 'POST',
                headers: authorizationHeaders(),
                body: JSON.stringify({ foodItem, foodQuantity, wasteUnit, wasteReason, wasteDate}),
        

            });

            // the backend says why it did not save, for example not enough stock
            if (!result.ok) {
                const errorReason = await result.json();
                setResponse(errorReason.error);
                return;
            }


            // show what was saved, then clear the form and update the stock
            setResponse("");
            setSaved({ foodItem, foodQuantity, wasteUnit, wasteReason, cost: costEstimated });

            setFoodItem("");
            setFoodQuantity("");
            setWasteUnit("");
            setWasteReason("");
            loadFoodItems();
        } catch {
            setResponse("Could not save, please check your connection and try again.");
        } finally {
            setSaving(false);
        }

    }


    // after saving, show what was recorded like the "Record saved" screen in the design
    if (saved) {
        return (
            <Layout title="Record waste">
                <div className="saved-page">
                    <span className="ready-icon"><CircleCheck size={30} /></span>
                    <h1 className="keep-title">Waste recorded</h1>

                    <div className="list-card">
                        <div className="list-row">
                            <div>
                                <strong>{saved.foodItem} · {saved.foodQuantity} {saved.wasteUnit}</strong>
                                <div className="subtext">Food</div>
                            </div>
                        </div>
                        <div className="list-row">
                            <div>
                                <strong>{saved.wasteReason}</strong>
                                <div className="subtext">Reason</div>
                            </div>
                        </div>
                        <div className="list-row">
                            <div>
                                <strong>{moneyFormat(saved.cost)}</strong>
                                <div className="subtext">Estimated cost</div>
                            </div>
                        </div>
                    </div>

                    <BinTip restaurant />

                    <button type="button" className="button button-green" onClick={() => setSaved(null)}><Plus size={18} /> Record another</button>
                    <Link to={homePage} className="button button-outline">Back to Home</Link>
                    <Link to="/restaurant/staff/records" className="text-button"><ArrowRight size={18} /> View my records</Link>
                </div>
            </Layout>
        );
    }

    return (
        <Layout title="Record waste">
            <div className="record-page">
                <h1>Record waste</h1>

                <form onSubmit={Submit} className="card form-card" noValidate>
                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response.charAt(0).toUpperCase() + response.slice(1)}</strong>
                    </div>
                )}

                {/* buttons for the first 6 items, clicking one picks it in the form */}
                <div className="quick-buttons">
                    {inStock.slice(0, 6).map((item) => (
                        <button key ={item.id} type="button" className="quick-button" onClick={() => itemChosen(item.foodItem)} data-tip={`${roundAmount(item.remainingStock)} ${item.foodUnit} left`}>{item.foodItem}</button>
                    ))}
                </div>

                    <div className="field">
                        <label htmlFor="record-item">Food item </label>
                        <select id="record-item" value={foodItem} onChange={(event) => itemChosen(event.target.value)}>
                            <option value="">Pick an item</option>
                            {/* one option for every item the restaurant still has in stock */}
                            {inStock.map((item) => (
                                <option key ={item.id} value={item.foodItem}>{item.foodItem}</option>
                            ))}
                        </select>
                    </div>

                    <div className="two-columns">
                        <div className="field">
                            <label htmlFor="record-quantity">Quantity </label>
                            <input
                                id="record-quantity"
                                type="number"
                                step={0.01}
                                placeholder="0"
                                value={foodQuantity}
                                onChange={(event) => setFoodQuantity(event.target.value)}
                            />
                        </div>

                        <div className="field">
                            <label htmlFor="record-unit">Unit</label>
                            {/* only shows kg and g, or the unit the item was bought in */}
                            <select id="record-unit" value={wasteUnit} onChange={(event) => setWasteUnit(event.target.value)}>
                                {unitOptions.length === 0 && <option value="">Select...</option>}
                                {unitOptions.map((unit) => (
                                    <option key={unit} value={unit}>{unit}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {selectedItem && <p className="subtext remaining-stock">{roundAmount(selectedItem.remainingStock)} {selectedItem.foodUnit} available</p>}

                    <div className="field">
                        <label htmlFor="record-reason">Reason</label>
                        <select id="record-reason" value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                            <option value="">Choose a reason</option>
                            {restaurantReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                        </select>
                    </div>

                    <Link to ="/restaurant/help" className="help-link"><CircleHelp size={16}/>Which reason?</Link>

                    {/* cost updates itself while typing, so it is not a box you can type in */}
                    <div className="cost-row">
                        <span>Estimated cost<InfoTip text="The amount thrown away × the price paid for it. It updates while you type." /></span>
                        <strong>{moneyFormat(costEstimated)}</strong>
                    </div>

                    {changingDate ? (
                        <div className="field">
                            <label htmlFor="record-date">Date</label>
                            <input id="record-date" type="date" max={localDay(0)} value={wasteDate} onChange={(event) => setWasteDate(event.target.value)}/>
                        </div>
                    ) : (
                        <div className="date-line">
                            <span><Clock size={16} /> {wasteDate === localDay(0) ? "Today, now" : wasteDate}</span>
                            <button type="button" className="text-button" onClick={() => setChangingDate(true)}>Change</button>
                        </div>
                    )}

                    <button type="submit" className="button button-green" disabled={saving}>{saving ? "Saving..." : "Submit"}</button>
                </form>
            </div>
        </Layout>
    );
}

export default RecordWaste;
