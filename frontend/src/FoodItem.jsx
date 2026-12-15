import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, ChevronLeft, CircleAlert, Clock, Info, Minus, Pencil, Plus, Snowflake, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import BinTip from "./BinTip";
import Layout from "./Layout";
import EditFood from "./EditFood";
import RecordWasteSheet from "./RecordWasteSheet";
import { Sheet } from "./AccountParts";
import { amountText, authorizationHeaders, daysLeft, foodStatus, packDateText, shortDate, apiUrl } from "./api";
import StatusTag from "./StatusTag";

// how much the minus and plus buttons change the amount for each unit
const steps = { items: 1, servings: 1, g: 50, kg: 0.1 };

// one pack of food, figma H9: the date banner, details, quantity and what you can do with it
function FoodItem() {
    // the pack id from the address, for example 62 in /household/myFood/62
    const { id } = useParams();
    const navigate = useNavigate();
    const [pack, setPack] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [response, setResponse] = useState("");
    const [message, setMessage] = useState("");
    const [editing, setEditing] = useState(false);
    const [wasting, setWasting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    // the category of food just thrown away, to show which bin it goes in
    const [binFor, setBinFor] = useState("");

    function loadPack() {
        fetch(`${apiUrl}/api/housePurchases/${id}`, { headers: authorizationHeaders() })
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
    }

    // gets this pack when the page opens
    useEffect(() => {
        loadPack();
    }, [id]);

    // saves a new amount left, used by minus, plus and Mark as used
    async function saveAmount(newAmount) {
        setResponse("");
        const result = await fetch(`${apiUrl}/api/housePurchases/${id}/quantityLeft`, {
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

    // puts the food in the freezer, or takes it out
    async function freeze(frozen) {
        setResponse("");
        setBinFor("");
        const result = await fetch(`${apiUrl}/api/housePurchases/${id}/freeze`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ frozen }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        setPack(data);
        setMessage(frozen ? `${pack.foodItem} is in the freezer. No reminders while it's frozen.` : `${pack.foodItem} is out of the freezer. Eat it within 24 hours.`);
    }

    // the food was eaten, so nothing is left and we go back to the list
    // My Food gets what it was before so it can show an Undo button
    async function markAsUsed() {
        const before = pack.quantityLeft;
        const saved = await saveAmount(0);
        if (saved) navigate("/household/myFood", { state: { used: { id: pack.id, amount: before, name: pack.foodItem } } });
    }

    async function deleteFood(event) {
        event.preventDefault();
        const result = await fetch(`${apiUrl}/api/housePurchases/${id}`, {
            method: "DELETE",
            headers: authorizationHeaders(),
        });
        if (!result.ok) {
            const data = await result.json();
            setResponse(data.error);
            setDeleting(false);
            return;
        }
        navigate("/household/myFood");
    }

    // a wrong id, or food that was deleted
    if (notFound) {
        return (
            <Layout title="My Food">
                <Link to="/household/myFood" className="back-pill"><ChevronLeft size={18} /> Back</Link>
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
    const isUseBy = pack.dateType === "Use-by";
    const dateWas = new Date(pack.useByDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

    // the banner at the top, like the amber one in the design, changes with how close the date is
    let banner = null;
    const frozen = Boolean(pack.frozenOn);
    if (!usedUp && frozen) {
        banner = { tone: "blue", icon: <Snowflake size={20} />, title: `In the freezer since ${shortDate(pack.frozenOn)}`, text: "Best eaten within 3 months. When you take it out, keep it in the fridge and eat it within 24 hours." };
    } else if (!usedUp && days < 0 && isUseBy) {
        banner = { tone: "red", icon: <CircleAlert size={20} />, title: `Use-by was ${dateWas}`, text: "Past its use-by date — don't eat it. Record it as waste." };
    } else if (!usedUp && days < 0) {
        banner = { tone: "grey", icon: <Info size={20} />, title: `Best-before was ${dateWas}`, text: "Past its best-before date. Check it looks and smells fine before you eat it." };
    } else if (!usedUp && days <= 2) {
        const when = days === 0 ? "today" : `${dateWas} · ${days} ${days === 1 ? "day" : "days"} left`;
        banner = {
            tone: "amber",
            icon: days === 0 ? <TriangleAlert size={20} /> : <Clock size={20} />,
            title: `${isUseBy ? "Use by" : "Best before"} ${when}`,
            text: isUseBy ? "Use-by is about safety — don't eat it after this date." : "Best-before is about quality — it should still be fine for a while after.",
        };
    }

    return (
        <Layout title="My Food">
            <div className="item-page">
                <div className="item-top">
                    <Link to="/household/myFood" className="back-pill"><ChevronLeft size={18} /> Back</Link>
                    <h1 className="keep-title">{pack.foodItem}</h1>
                </div>

                {banner ? (
                    <div className={`food-banner food-banner-${banner.tone}`} role={banner.tone === "red" ? "alert" : undefined}>
                        {banner.icon}
                        <div>
                            <strong>{banner.title}</strong>
                            <p>{banner.text}</p>
                        </div>
                    </div>
                ) : (
                    <p className="item-status">
                        {usedUp ? <span className="stock-tag stock-tag-grey">Used up</span> : <StatusTag status={foodStatus(pack)} />}
                        <span className="subtext">{packDateText(pack)}</span>
                    </p>
                )}

                {message && <div className="found-message"><Check size={18} /> {message}</div>}
                {binFor && <BinTip category={binFor} />}
                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response}</strong>
                    </div>
                )}

                {/* the details list from the design, the quantity can be changed with − and + */}
                <div className="list-card detail-list">
                    <div className="list-row"><div><strong>{pack.category}</strong><div className="subtext">Category</div></div></div>
                    <div className="list-row"><div><strong>£{pack.totalPrice.toFixed(2)}</strong><div className="subtext">Price paid</div></div></div>
                    <div className="list-row"><div><strong>{new Date(pack.purchaseDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</strong><div className="subtext">Added</div></div></div>
                    <div className="list-row">
                        <div>
                            <div className="subtext">Quantity</div>
                            <strong>{amountText(pack.quantityLeft, pack.foodUnit)}</strong>
                            <div className="subtext">You bought {amountText(pack.foodQuantity, pack.foodUnit)}</div>
                        </div>
                        <div className="amount-stepper small-stepper">
                            <button type="button" aria-label="Less" onClick={() => changeAmount(-1)} disabled={pack.quantityLeft <= 0} data-tip={`Take off ${amountText(steps[pack.foodUnit] || 1, pack.foodUnit)}`}><Minus size={18} /></button>
                            <button type="button" aria-label="More" onClick={() => changeAmount(1)} disabled={pack.quantityLeft >= pack.foodQuantity} data-tip={`Put back ${amountText(steps[pack.foodUnit] || 1, pack.foodUnit)}`}><Plus size={18} /></button>
                        </div>
                    </div>
                </div>

                {/* nothing to use or throw away once it is used up */}
                {!usedUp && (
                    <div className="item-actions">
                        <button type="button" className="button button-green" onClick={markAsUsed}><Check size={18} /> Mark as used</button>
                        <button type="button" className="button button-outline" onClick={() => { setMessage(""); setBinFor(""); setWasting(true); }}><Trash2 size={18} /> Record as waste</button>
                        {/* freezing before the date saves the food, not possible once the use-by has gone */}
                        {frozen
                            ? <button type="button" className="button button-outline freeze-button" onClick={() => freeze(false)}><Snowflake size={18} /> Take out of freezer</button>
                            : !(days < 0 && isUseBy) && <button type="button" className="button button-outline freeze-button" onClick={() => freeze(true)} data-tip="Freezing stops the date. Most food keeps for 3 months in the freezer."><Snowflake size={18} /> Freeze it</button>}
                    </div>
                )}

                <div className="item-buttons">
                    <button type="button" className="button button-outline" onClick={() => setEditing(true)}><Pencil size={18} /> Edit</button>
                    <button type="button" className="delete-button" onClick={() => setDeleting(true)}><Trash2 size={18} /> Delete</button>
                </div>

                {/* no recipe ideas for food that is past its use-by, it is not safe to eat */}
                {!usedUp && !(days < 0 && isUseBy) && (
                    <Link to={`/household/recipes?with=${encodeURIComponent(pack.foodItem)}`} className="text-button recipe-link"><Sparkles size={18} /> Recipe ideas with {pack.foodItem.toLowerCase()}</Link>
                )}
            </div>

            {editing && <EditFood pack={pack} onClose={() => setEditing(false)} onSaved={(updated) => { setPack(updated); setEditing(false); }} />}
            {wasting && (
                <RecordWasteSheet
                    pack={pack}
                    onClose={() => setWasting(false)}
                    onSaved={(text) => { setWasting(false); setMessage(text); setBinFor(pack.category); loadPack(); }}
                />
            )}
            {deleting && (
                <Sheet title={`Delete ${pack.foodItem}?`} onClose={() => setDeleting(false)} onSubmit={deleteFood} saveText="Delete" danger>
                    <p className="subtext">This can not be undone. Waste you already recorded from it stays in your waste log.</p>
                </Sheet>
            )}
        </Layout>
    );
}

export default FoodItem;
