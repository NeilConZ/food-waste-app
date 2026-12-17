import InfoTip from "./InfoTip";
import { useState, useEffect } from "react";
import NoteField from "./NoteField";
import BinTip from "./BinTip";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CircleAlert, CircleCheck, Clock, Plus } from "lucide-react";
import { amountText, authorizationHeaders, houseReasons, apiUrl, localDay, roundAmount } from "./api";
import Layout from "./Layout";


// the household version of the staff page, it logs food the household has thrown away
function HouseRecordWaste() {
    // "Record as waste" on a food page puts the food and the pack in the address
    const [searchParams] = useSearchParams();
    const packId = searchParams.get("pack");
    const [pack, setPack] = useState(null);

    // will remember and update what is typed in the food item input box
    const [foodItem, setFoodItem] = useState(searchParams.get("item") || '');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [wasteUnit, setWasteUnit] = useState('');
    const [wasteReason, setWasteReason] = useState('');
    const [wasteDate, setWasteDate] =useState(localDay(0));
    const [note, setNote] = useState("");
    const [changingDate, setChangingDate] = useState(false);
    const [response, setResponse] = useState("");
    const [foodItems, setFoodItems] = useState([]);
    // what was just saved, so we can show the "Waste recorded" screen
    const [saved, setSaved] = useState(null);
    // true while the record is being saved, so a double tap can not save it twice
    const [saving, setSaving] = useState(false);

    // today, so the date box can not go past it
    const today = localDay(0);

    // gets the items this household has bought and how much is left, for the dropdown
    function loadFoodItems() {
        fetch(`${apiUrl}/api/houseItems`, {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(Array.isArray(data) ? data : []));
    }

    // load the items once when the page opens
    useEffect(() => {
        loadFoodItems();
    }, []);

    // the pack from the food page, used for the All and Half buttons
    useEffect(() => {
        if (!packId) return;
        fetch(`${apiUrl}/api/housePurchases/${packId}`, {headers: authorizationHeaders()})
        .then((result) => result.ok ? result.json() : null)
        .then((data) => setPack(data));
    }, [packId]);

    // when the food came from the address, set its unit once the items have loaded
    useEffect(() => {
        if (foodItem !== "" && wasteUnit === "") {
            const item = foodItems.find((i) => i.foodItem === foodItem);
            if (item) setWasteUnit(item.foodUnit);
        }
    }, [foodItems]);

    // only food that still has some left can be thrown away
    const foodLeft = foodItems.filter((item) => item.remainingStock > 0);

    // all the details of the item picked in the dropdown
    const selectedItem = foodItems.find((item) => item.foodItem === foodItem);

    // the All and Half buttons from the design use the pack if there is one, if not all of that food
    const packFits = pack && selectedItem && pack.foodItem === selectedItem.foodItem;
    const allAmount = selectedItem ? (packFits ? pack.quantityLeft : selectedItem.remainingStock) : 0;
    const halfAmount = Math.round((allAmount / 2) * 1000) / 1000;

    function pickAmount(amount) {
        setFoodQuantity(String(amount));
        setWasteUnit(selectedItem.foodUnit);
    }

    // kg and g can be swapped, anything else like items or servings must use its own unit
    let unitOptions = [];
    if (selectedItem) {
        if (selectedItem.foodUnit === 'kg' || selectedItem.foodUnit === 'g') {
            unitOptions = ['kg', 'g'];
        } else {
            unitOptions = [selectedItem.foodUnit];
        }
    }
    
    // runs when the waste form is sent
    // estimates the waste cost from the price it was bought at
    let costEstimated = 0;
    if (selectedItem && foodQuantity > 0) {
        let quantity = Number(foodQuantity);
        if (wasteUnit === "g" && selectedItem.foodUnit === "kg") {
            quantity = quantity / 1000;
        } else if (wasteUnit === "kg" && selectedItem.foodUnit === "g") {
            quantity = quantity * 1000;
        }
        costEstimated = quantity * selectedItem.unitPrice;
    }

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
            const result = await fetch (`${apiUrl}/api/houseWaste`, {
                method: 'POST',
                headers: authorizationHeaders(),
                body: JSON.stringify({ foodItem, foodQuantity, wasteUnit, wasteReason, wasteDate, packId: packFits ? pack.id : undefined, note }),
        

            });

            // the backend says why it did not save, for example not enough stock
            if (!result.ok) {
                const errorReason = await result.json();
                setResponse(errorReason.error);
                return;
            }


            // show what was saved, then clear the form and update the stock
            setResponse("");
            const answer = await result.json();
            setSaved({ foodItem, foodQuantity, wasteUnit, wasteReason, cost: costEstimated, category: answer.category });

            setFoodItem("");
            setFoodQuantity("");
            setWasteReason("");
            // the note is for this record only, so the next one starts empty
            setNote("");
            loadFoodItems();
            setWasteUnit("");
        } catch {
            setResponse("Could not save, please check your connection and try again.");
        } finally {
            setSaving(false);
        }

    }


    // after saving, show what was recorded like the record saved screen in the design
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
                                <strong>£{saved.cost.toFixed(2)}</strong>
                                <div className="subtext">Estimated cost</div>
                            </div>
                        </div>
                    </div>

                    <BinTip category={saved.category} />

                    <button type="button" className="button button-green" onClick={() => setSaved(null)}><Plus size={18} /> Record another</button>
                    <Link to="/household" className="button button-outline">Back to Home</Link>
                    <Link to="/household/houseWaste" className="text-button"><ArrowRight size={18} /> View waste log</Link>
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

            <div className="field">
                <label htmlFor="waste-item">Food item</label>
                <select id="waste-item" value={foodItem} onChange={(event) => {
                    setFoodItem(event.target.value);
                    // when an item is picked, set the unit to the one it was bought in
                    const item = foodItems.find((i) => i.foodItem === event.target.value);
                    setWasteUnit(item ? item.foodUnit : '');
                }}>
                    <option value="">Pick an item</option>
                    {/* one option for every item the household has bought */}
                    {foodLeft.map((item) => (
                        <option key ={item.id} value={item.foodItem}>{item.foodItem}</option>
                    ))}
                </select>
            </div>

            {/* quick amounts like figma H12, Other means typing it in */}
            {selectedItem && allAmount > 0 && (
                <div className="field">
                    <span className="field-label">How much?</span>
                    <div className="quick-buttons">
                        <button type="button" className={Number(foodQuantity) === allAmount && wasteUnit === selectedItem.foodUnit ? "quick-button active" : "quick-button"} onClick={() => pickAmount(allAmount)}>All · {amountText(allAmount, selectedItem.foodUnit)}</button>
                        {halfAmount > 0 && halfAmount !== allAmount && (
                            <button type="button" className={Number(foodQuantity) === halfAmount && wasteUnit === selectedItem.foodUnit ? "quick-button active" : "quick-button"} onClick={() => pickAmount(halfAmount)}>Half · {amountText(halfAmount, selectedItem.foodUnit)}</button>
                        )}
                        <button type="button" className="quick-button" onClick={() => { setFoodQuantity(""); document.getElementById("waste-quantity").focus(); }}>Other</button>
                    </div>
                </div>
            )}

            <div className="two-columns">
                <div className="field">
                    <label htmlFor="waste-quantity">Quantity</label>
                    <input
                        id="waste-quantity"
                        type="number"
                        step={0.01}
                        placeholder="0"
                        value={foodQuantity}
                        onChange={(event) => setFoodQuantity(event.target.value)}
                    />
                </div>

                <div className="field">
                    <label htmlFor="waste-unit">Unit</label>
                    {/* only shows kg and g, or the unit the item was bought in */}
                    <select id="waste-unit" value={wasteUnit} onChange={(event) => setWasteUnit(event.target.value)}>
                        {unitOptions.length === 0 && <option value="">Select...</option>}
                        {unitOptions.map((unit) => (
                            <option key={unit} value={unit}>{unit}</option>
                        ))}
                    </select>
                </div>
            </div>

            {selectedItem && <p className="subtext remaining-stock">{roundAmount(selectedItem.remainingStock)} {selectedItem.foodUnit} available</p>}

            <div className="field">
                <label htmlFor="waste-reason">Reason</label>
                <select id="waste-reason" value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                    <option value="">Choose a reason</option>
                    {houseReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                </select>
            </div>

            {/* the date is today unless they press Change, same as the staff form */}
            {changingDate ? (
                <div className="field">
                    <label htmlFor="waste-date">Date</label>
                    <input id="waste-date" type="date" max={today} value={wasteDate} onChange={(event) => setWasteDate(event.target.value)}/>
                </div>
            ) : (
                <div className="date-line">
                    <span><Clock size={16} /> {wasteDate === today ? "Today" : wasteDate}</span>
                    <button type="button" className="text-button" onClick={() => setChangingDate(true)}>Change</button>
                </div>
            )}

            {/* the cost works itself out while typing, so it is not a box you can type in */}
            <div className="cost-row">
                <span>Estimated cost<InfoTip text="The amount thrown away × the price paid for it. It updates while you type." /></span>
                <strong>£{costEstimated.toFixed(2)}</strong>
            </div>

            <NoteField id="waste-note" note={note} setNote={setNote} />

            <button type="submit" className="button button-green" disabled={saving}>{saving ? "Saving..." : "Record waste"}</button>
            </form>
            </div>

        </Layout>

    );
}

export default HouseRecordWaste;
