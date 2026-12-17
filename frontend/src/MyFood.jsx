import { useState, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { Check, CircleAlert, Info, Plus, Search, X } from "lucide-react";
import Layout from "./Layout";
import { Tip } from "./GettingStarted";
import { authorizationHeaders, foodStatus, categories, apiUrl, localDay } from "./api";
import FoodRow from "./FoodRow";


//the household's food, packs to use soon first, then packs that are still in date
function MyFood() {
    const [packs, setPacks] = useState([]);
    // Home's food list links here with ?search= so that food is already searched for
    const [search, setSearch] = useState(new URLSearchParams(window.location.search).get("search") || "");
    const [show, setShow] = useState("all");

    // the Add food button on Purchases comes here with ?add=1 so the sheet is already open
    const [searchParams] = useSearchParams();
    const [adding, setAdding] = useState(searchParams.get("add") === "1");
    const [foodItem, setFoodItem] = useState("");
    const [category, setCategory] = useState("");
    const [foodQuantity, setFoodQuantity] = useState("");
    const [foodUnit, setFoodUnit] = useState("");
    const [dateType, setDateType] = useState("Use-by");
    const [useByDate, setUseByDate] = useState("");
    const [totalPrice, setTotalPrice] = useState("");
    const [response, setResponse] = useState("");
    const [savedMessage, setSavedMessage] = useState("");
    // stops "No food added yet" showing for a moment while the list is still loading
    const [loaded, setLoaded] = useState(false);
    // true while the food is being saved, so a double tap can not add it twice
    const [saving, setSaving] = useState(false);
    // Mark as used on a food page sends what it was, so it can be undone here
    const location = useLocation();
    const [used, setUsed] = useState(location.state?.used || null);

    // forget it in the browser history so a refresh does not show Undo again
    useEffect(() => {
        if (location.state?.used) window.history.replaceState({}, "");
    }, []);

    // today as text like 2026-11-30
    const today = localDay(0);

    // gets every pack this household has added
    function loadPacks() {
        fetch(`${apiUrl}/api/housePurchases`, { headers: authorizationHeaders() })
        .then((result) => result.json())
        .then((data) => {
            setPacks(Array.isArray(data) ? data : []);
            setLoaded(true);
        });
    }

    // put the amount back if Mark as used was pressed by mistake
    async function undoUsed() {
        const result = await fetch(`${apiUrl}/api/housePurchases/${used.id}/quantityLeft`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ quantityLeft: used.amount }),
        });
        setUsed(null);

        // only say it is back if the backend really saved it
        if (!result.ok) {
            const data = await result.json().catch(() => ({}));
            setSavedMessage(data.error || `Could not put ${used.name} back, please try again.`);
            return;
        }
        setSavedMessage(`${used.name} is back in My Food`);
        loadPacks();
    }

    useEffect(() => {
        loadPacks();
    }, []);

    // empty the form and close the sheet
    function closeForm() {
        setAdding(false);
        setFoodItem("");
        setCategory("");
        setFoodQuantity("");
        setFoodUnit("");
        setDateType("Use-by");
        setUseByDate("");
        setTotalPrice("");
        setResponse("");
    }

    // runs when the Add food form is sent
    async function saveFood(event) {
        event.preventDefault();

        // already saving, so ignore another tap
        if (saving) return;

        setSavedMessage("");

        // quick checks before sending anything
        if (foodItem.trim() === "") {
            setResponse("Please enter a food name.");
            return;
        }
        if (category === "") {
            setResponse("Please choose a category.");
            return;
        }
        if (foodQuantity === "" || foodQuantity <= 0) {
            setResponse("Please enter a quantity above 0.");
            return;
        }
        if (foodUnit === "") {
            setResponse("Please choose a unit.");
            return;
        }
        if (useByDate === "") {
            setResponse("Please enter the date on the pack.");
            return;
        }
        if (totalPrice === "" || totalPrice <= 0) {
            setResponse("Please enter the price paid.");
            return;
        }

        setSaving(true);
        try {
            const result = await fetch(`${apiUrl}/api/housePurchases`, {
                method: "POST",
                headers: authorizationHeaders(),
                body: JSON.stringify({ foodItem: foodItem.trim(), category, foodQuantity, foodUnit, dateType, useByDate, totalPrice, purchaseDate: today }),
            });

            // for example the food was added before in a different unit
            if (!result.ok) {
                const errorReason = await result.json();
                setResponse(errorReason.error);
                return;
            }

            setSavedMessage(`${foodItem.trim()} added`);
            closeForm();
            loadPacks();
        } catch {
            setResponse("Could not save, please check your connection and try again.");
        } finally {
            setSaving(false);
        }
    }

    // only packs that still have food left, soonest date first
    const foodLeft = packs
        .filter((pack) => pack.quantityLeft > 0)
        .sort((a, b) => a.useByDate.localeCompare(b.useByDate));

    // the search box matches any part of the food name, capitals do not matter
    const foodFound = foodLeft.filter((pack) => pack.foodItem.toLowerCase().includes(search.trim().toLowerCase()));

    const useSoon = foodFound.filter((pack) => foodStatus(pack).soon);
    const inDate = foodFound.filter((pack) => !foodStatus(pack).soon);

    // the three chips, each with how many packs it shows
    const chips = [
        { value: "all", label: "All", count: foodFound.length, tip: "All your food that still has some left" },
        { value: "soon", label: "Use soon", count: useSoon.length, tip: "2 days or less left, or already past its date" },
        { value: "inDate", label: "In date", count: inDate.length, tip: "More than 2 days left" },
    ];

    

    return (
        <Layout title="My Food">
            <div className="page-header">
                <div>
                    <h1>My Food</h1>
                    <p className="subtext">{foodLeft.length} {foodLeft.length === 1 ? "item" : "items"}</p>
                </div>
            </div>

             <Tip id="my-food">Open a food to mark it as used or record it as waste. Use-by is about safety, best-before is about quality.</Tip>

             <button type="button" className="button button-green add-food-button" onClick={() => setAdding(true)}><Plus size={18} /> Add food</button>
            {savedMessage && <div className="found-message"><Check size={18} /> {savedMessage}</div>}
            {used && (
                <div className="found-message undo-message">
                    <span><Check size={18} /> {used.name} marked as used</span>
                    <button type="button" className="text-button" onClick={undoUsed}>Undo</button>
                </div>
            )}

            {adding && (
                <div className="sheet-backdrop">
                    <form onSubmit={saveFood} className="card form-card sheet" noValidate role="dialog" aria-modal="true" aria-labelledby="add-food-title">
                        <div className="sheet-header">
                            <h3 id="add-food-title">Add food</h3>
                            <button type="button" className="sheet-close" aria-label="Close" onClick={closeForm}><X size={20} /></button>
                        </div>

                        {response && (
                            <div className="error-summary" role="alert">
                                <CircleAlert size={20} />
                                <strong>{response}</strong>
                            </div>
                        )}

                        <div className="field">
                            <label htmlFor="food-name">Food name</label>
                            <input id="food-name" placeholder="e.g. Salmon fillets" value={foodItem} onChange={(event) => setFoodItem(event.target.value)} />
                        </div>

                        <div className="field">
                            <label htmlFor="food-category">Category</label>
                            <select id="food-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                                <option value="">Select...</option>
                                {categories.map((name) => <option key={name} value={name}>{name}</option>)}
                            </select>
                        </div>

                        <div className="two-columns">
                            <div className="field">
                                <label htmlFor="food-quantity">Quantity</label>
                                <input id="food-quantity" type="number" step={0.01} placeholder="e.g. 2" value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />
                            </div>
                            <div className="field">
                                <label htmlFor="food-unit">Unit</label>
                                <select id="food-unit" value={foodUnit} onChange={(event) => setFoodUnit(event.target.value)}>
                                    <option value="">Select...</option>
                                    <option value="kg">kg</option>
                                    <option value="g">g</option>
                                    <option value="servings">servings</option>
                                    <option value="items">items</option>
                                </select>
                            </div>
                        </div>

                        <fieldset className="pack-date">
                            <legend>Date on the pack</legend>
                            <label className="checkbox">
                                <input type="radio" name="date-type" value="Use-by" checked={dateType === "Use-by"} onChange={(event) => setDateType(event.target.value)} /> Use-by
                            </label>
                            <label className="checkbox">
                                <input type="radio" name="date-type" value="Best-before" checked={dateType === "Best-before"} onChange={(event) => setDateType(event.target.value)} /> Best-before
                            </label>
                        </fieldset>

                        <div className="field">
                            <label htmlFor="food-date">{dateType} date</label>
                            <input id="food-date" type="date" min={today} value={useByDate} onChange={(event) => setUseByDate(event.target.value)} />
                        </div>

                        <div className="field">
                            <label htmlFor="food-price">Price paid (£)</label>
                            <input id="food-price" type="number" step={0.01} placeholder="0.00" value={totalPrice} onChange={(event) => setTotalPrice(event.target.value)} />
                        </div>

                        <div className="sheet-buttons">
                            <button type="button" className="button button-outline" onClick={closeForm}>Cancel</button>
                            <button type="submit" className="button button-green" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="search-box">
                <Search size={18} />
                <input type="search" placeholder="Search my food" aria-label="Search my food" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>

            <div className="filter-chips">
                {chips.map((chip) => (
                    <button type="button" key={chip.value} className={show === chip.value ? "filter-chip active" : "filter-chip"} onClick={() => setShow(chip.value)} data-tip={chip.tip}>
                        {show === chip.value && <Check size={14} />} {chip.label} <span>{chip.count}</span>
                    </button>
                ))}
            </div>

            {/* an empty list says what to do next instead of just being empty */}
            {loaded && foodLeft.length === 0 && (
                <div className="card empty-card">
                    <strong>No food in My Food yet</strong>
                    <p className="subtext">Add what you buy and CashCrumb will tell you what to eat first.</p>
                    <button type="button" className="button button-green button-small" onClick={() => setAdding(true)}><Plus size={18} /> Add your first food</button>
                </div>
            )}
            {!loaded && <p className="subtext">Loading your food...</p>}
            {foodLeft.length > 0 && foodFound.length === 0 && <div className="card"><p className="subtext">No food matches "{search}".</p></div>}

            {show !== "inDate" && useSoon.length > 0 && (
                <>
                    <div className="list-card">
                        <div className="list-card-header">
                            <h3>Use soon</h3>
                            <span className="count-tag">{useSoon.length}</span>
                        </div>
                        {useSoon.map((pack) => <FoodRow key={pack.id} pack={pack} />)}
                    </div>
                    <p className="page-note"><Info size={16} /> Use-by = safety. Best-before = quality.</p>
                </>
            )}

            {show !== "soon" && inDate.length > 0 && (
                <div className="list-card">
                    <div className="list-card-header">
                        <h3>In date</h3>
                        <span className="count-tag">{inDate.length}</span>
                    </div>
                    {inDate.map((pack) => <FoodRow key={pack.id} pack={pack} />)}
                </div>
            )}
        </Layout>
    );
}

export default MyFood;