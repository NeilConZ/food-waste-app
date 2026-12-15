import { useState } from "react";
import NoteField from "./NoteField";
import InfoTip from "./InfoTip";
import { Check } from "lucide-react";
import { Sheet } from "./AccountParts";
import { amountText, authorizationHeaders, houseReasons, apiUrl } from "./api";

// the Record waste sheet from figma H12, opened on a food page so the food is already known
function RecordWasteSheet({ pack, onClose, onSaved }) {
    const half = Math.round((pack.quantityLeft / 2) * 1000) / 1000;
    const [amount, setAmount] = useState("all");
    const [otherQuantity, setOtherQuantity] = useState("");
    // kg and g can swap, so "Other" can be typed in either
    const units = pack.foodUnit === "kg" || pack.foodUnit === "g" ? ["kg", "g"] : [pack.foodUnit];
    const [otherUnit, setOtherUnit] = useState(pack.foodUnit);
    const [wasteReason, setWasteReason] = useState("");
    const today = new Date().toISOString().slice(0, 10);
    const [wasteDate, setWasteDate] = useState(today);
    const [note, setNote] = useState("");
    const [response, setResponse] = useState("");

    // what is being thrown away, in the unit picked
    let quantity = pack.quantityLeft;
    let unit = pack.foodUnit;
    if (amount === "half") quantity = half;
    if (amount === "other") {
        quantity = Number(otherQuantity) || 0;
        unit = otherUnit;
    }

    // the cost uses the price paid for this pack
    let inPackUnit = quantity;
    if (unit === "g" && pack.foodUnit === "kg") inPackUnit = quantity / 1000;
    if (unit === "kg" && pack.foodUnit === "g") inPackUnit = quantity * 1000;
    const cost = inPackUnit * (pack.totalPrice / pack.foodQuantity);

    async function save(event) {
        event.preventDefault();
        if (quantity <= 0) {
            setResponse("Please enter a quantity above 0.");
            return;
        }
        if (wasteReason === "") {
            setResponse("Please choose a reason.");
            return;
        }

        const result = await fetch(`${apiUrl}/api/houseWaste`, {
            method: "POST",
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodItem: pack.foodItem, foodQuantity: quantity, wasteUnit: unit, wasteReason, wasteDate, packId: pack.id, note }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        onSaved(`${pack.foodItem} recorded as waste · £${cost.toFixed(2)}`);
    }

    const chip = (value, label) => (
        <button type="button" className={amount === value ? "filter-chip active" : "filter-chip"} onClick={() => setAmount(value)}>
            {amount === value && <Check size={14} />} {label}
        </button>
    );

    return (
        <Sheet title="Record waste" onClose={onClose} onSubmit={save} response={response} saveText="Record waste">
            <p className="subtext sheet-subtitle">{pack.foodItem} · {amountText(pack.quantityLeft, pack.foodUnit)}</p>

            <div className="field">
                <span className="field-label">How much?</span>
                <div className="filter-chips">
                    {chip("all", `All · ${amountText(pack.quantityLeft, pack.foodUnit)}`)}
                    {half > 0 && half !== pack.quantityLeft && chip("half", `Half · ${amountText(half, pack.foodUnit)}`)}
                    {chip("other", "Other")}
                </div>
            </div>

            {amount === "other" && (
                <div className="two-columns">
                    <div className="field">
                        <label htmlFor="sheet-quantity">Quantity</label>
                        <input id="sheet-quantity" type="number" step={0.01} autoFocus value={otherQuantity} onChange={(event) => setOtherQuantity(event.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="sheet-unit">Unit</label>
                        <select id="sheet-unit" value={otherUnit} onChange={(event) => setOtherUnit(event.target.value)}>
                            {units.map((name) => <option key={name} value={name}>{name}</option>)}
                        </select>
                    </div>
                </div>
            )}

            <div className="field">
                <label htmlFor="sheet-reason">Reason</label>
                <select id="sheet-reason" value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                    <option value="">Select...</option>
                    {houseReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                </select>
            </div>

            <div className="field">
                <label htmlFor="sheet-date">Date</label>
                <input id="sheet-date" type="date" max={today} value={wasteDate} onChange={(event) => setWasteDate(event.target.value)} />
            </div>

            <div className="cost-row">
                <span>Estimated cost<InfoTip text="The amount thrown away × the price paid for it. It updates while you type." /></span>
                <strong>£{cost.toFixed(2)}</strong>
            </div>

            <NoteField id="sheet-note" note={note} setNote={setNote} />
        </Sheet>
    );
}

export default RecordWasteSheet;
