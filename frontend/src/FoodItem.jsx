import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, CircleAlert, Info, Minus, Pencil, Plus, Trash2, Utensils } from "lucide-react";
import Layout from "./Layout";
import EditFood from "./EditFood";
import { amountText, authorizationHeaders, daysLeft, foodStatus, packDateText, shortDate } from "./api";

// how much the minus and plus buttons change the amount for each unit
const steps = { items: 1, servings: 1, g: 50, kg: 0.1 };

// one pack of food, with its date, how much is left and what you can do with it
function FoodItem() {
    // the pack id from the address, for example 62 in /household/myFood/62
    const { id } = useParams();
    const navigate = useNavigate();
    const [pack, setPack] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [response, setResponse] = useState("");
    const [editing, setEditing] = useState(false);

    // gets this pack when the page opens
    useEffect(() => {
        fetch(`http://localhost:3001/api/housePurchases/${id}`, { headers: authorizationHeaders() })
        .then((result) => {
            if (!result.ok) {
                setNotFound(true);
                return null;
            }
            return result.json();
        })
        .then((data) => {
            if (data) setPack(data);
        });
    }, [id]);

    // saves a new amount left, used by minus, plus and Mark as used
    async function saveAmount(newAmount) {
        setResponse("");
        const result = await fetch(`http://localhost:3001/api/housePurchases/${id}/quantityLeft`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ quantityLeft: newAmount }),
        });
        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return false;
        }
        setPack(data);
        return true;
    }

    // direction is 1 for plus and -1 for minus
    function changeAmount(direction) {
        const step = steps[pack.foodUnit] || 1;

        // round to 3 decimal places so 0.1 steps do not turn into 0.30000000000000004
        let newAmount = Math.round((pack.quantityLeft + direction * step) * 1000) / 1000;

        // stay between 0 and the amount that was bought
        newAmount = Math.min(Math.max(newAmount, 0), pack.foodQuantity);
        saveAmount(newAmount);
    }

    // the food was eaten, so nothing is left and we go back to the list
    async function markAsUsed() {
        const saved = await saveAmount(0);
        if (saved) navigate("/household/myFood");
    }

    // the Edit sheet saved, so show the new details and close it
    function editSaved(updatedPack) {
        setPack(updatedPack);
        setEditing(false);
    }

    // asks first because a delete can not be undone
    async function deleteFood() {
        if (!window.confirm(`Delete ${pack.foodItem}? This can not be undone.`)) return;

        const result = await fetch(`http://localhost:3001/api/housePurchases/${id}`, {
            method: "DELETE",
            headers: authorizationHeaders(),
        });

        if (!result.ok) {
            const data = await result.json();
            setResponse(data.error);
            return;
        }
        navigate("/household/myFood");
    }

    // a wrong id, or food that was deleted
    if (notFound) {
        return (
            <Layout title="My Food">
                <Link to="/household/myFood" className="back-link item-back"><ArrowLeft size={16} /> My Food</Link>
                <div className="card"><p className="subtext">This food could not be found. It may have been deleted.</p></div>
            </Layout>
        );
    }

    // still waiting for the backend
    if (!pack) {
        return <Layout title="My Food"><p className="subtext">Loading...</p></Layout>;
    }

    const days = daysLeft(pack.useByDate);
    const usedUp = pack.quantityLeft <= 0;
    const pastUseBy = days < 0 && pack.dateType === "Use-by";
    const pastBestBefore = days < 0 && pack.dateType === "Best-before";
    const tag = usedUp ? { text: "Used up", tagClass: "stock-tag-grey" } : foodStatus(pack);

    // the date on the pack written like Fri 13 Nov, for the banner
    const dateWas = new Date(pack.useByDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

    return (
        <Layout title="My Food">
            <Link to="/household/myFood" className="back-link item-back"><ArrowLeft size={16} /> My Food</Link>

            <div className="page-header">
                <div>
                    {/* keep-title so the food name still shows on phones */}
                    <h1 className="keep-title">{pack.foodItem}</h1>
                    <p className="subtext">{amountText(pack.quantityLeft, pack.foodUnit)} left · {packDateText(pack)}</p>
                </div>
                <span className={`stock-tag ${tag.tagClass}`}>{tag.text}</span>
            </div>

            {/* red banner from Mouad's design, use-by is about safety */}
            {!usedUp && pastUseBy && (
                <div className="food-banner" role="alert">
                    <CircleAlert size={20} />
                    <div>
                        <strong>Use-by was {dateWas}</strong>
                        <p>Past its use-by date — don't eat it. Record it as waste.</p>
                    </div>
                </div>
            )}

            {/* grey banner, best-before is only about quality */}
            {!usedUp && pastBestBefore && (
                <div className="food-banner food-banner-grey">
                    <Info size={20} />
                    <div>
                        <strong>Best-before was {dateWas}</strong>
                        <p>Past its best-before date. Check it looks and smells fine before you eat it.</p>
                    </div>
                </div>
            )}

            {response && (
                <div className="error-summary" role="alert">
                    <CircleAlert size={20} />
                    <strong>{response}</strong>
                </div>
            )}

            <div className="card">
                <h3>Quantity left</h3>
                <div className="amount-stepper">
                    <button type="button" aria-label="Less" onClick={() => changeAmount(-1)} disabled={pack.quantityLeft <= 0}><Minus size={20} /></button>
                    <strong>{amountText(pack.quantityLeft, pack.foodUnit)}</strong>
                    <button type="button" aria-label="More" onClick={() => changeAmount(1)} disabled={pack.quantityLeft >= pack.foodQuantity}><Plus size={20} /></button>
                </div>
                <p className="subtext">You bought {amountText(pack.foodQuantity, pack.foodUnit)}</p>
            </div>

            {/* nothing to use or throw away once it is used up */}
            {!usedUp && (
                <div className="item-actions">
                    <button type="button" className="button button-green" onClick={markAsUsed}><Check size={18} /> Mark as used</button>
                    <Link to={`/household/houseRecordWaste?item=${encodeURIComponent(pack.foodItem)}&pack=${pack.id}`} className="button button-outline"><Trash2 size={18} /> Record as waste</Link>
                </div>
            )}

            <div className="card">
                <div className="details-header">
                    <h3>Details</h3>
                    <button type="button" className="text-button" onClick={() => setEditing(true)}><Pencil size={16} /> Edit</button>
                </div>
                <dl className="item-details">
                    <dt>Category</dt>
                    <dd>{pack.category}</dd>
                    <dt>Date on pack</dt>
                    <dd>{packDateText(pack)}</dd>
                    <dt>Price paid</dt>
                    <dd>£{pack.totalPrice.toFixed(2)}</dd>
                    <dt>Added</dt>
                    <dd>{shortDate(pack.purchaseDate)}</dd>
                </dl>
            </div>

            <div className="item-links">
                {/* no recipe ideas for food that is past its use-by, it is not safe to eat */}
                {!usedUp && !pastUseBy && (
                    <Link to="/household/recipes" className="text-button"><Utensils size={18} /> Recipe ideas with {pack.foodItem.toLowerCase()}</Link>
                )}
                <button type="button" className="delete-button" onClick={deleteFood}><Trash2 size={18} /> Delete this food</button>
            </div>

            {editing && <EditFood pack={pack} onClose={() => setEditing(false)} onSaved={editSaved} />}
        </Layout>
    );
}

export default FoodItem;