import { useState } from "react";
import InfoTip from "./InfoTip";
import { Sheet } from "./AccountParts";
import { authorizationHeaders, moneyFormat, shortDate } from "./api";

// the same six reasons as the record waste form
export const restaurantReasons = ["Preparation waste", "Spoiled", "Expired", "Incorrect order", "Overproduction", "Customer leftovers"];

// Edit record (figma M11 and S11), only the amount and the reason can change
export function EditRecordSheet({ record, onClose, onSaved, onDelete }) {
    const [foodQuantity, setFoodQuantity] = useState(String(record.foodQuantity));
    const [wasteUnit, setWasteUnit] = useState(record.foodUnit);
    const [wasteReason, setWasteReason] = useState(restaurantReasons.includes(record.wasteReason) ? record.wasteReason : "");
    const [response, setResponse] = useState("");

    const units = record.foodUnit === "kg" || record.foodUnit === "g" ? ["kg", "g"] : [record.foodUnit];

    // the cost changes while typing
    let quantity = Number(foodQuantity) || 0;
    if (wasteUnit === "g" && record.foodUnit === "kg") quantity = quantity / 1000;
    if (wasteUnit === "kg" && record.foodUnit === "g") quantity = quantity * 1000;

    async function save(event) {
        event.preventDefault();
        if (foodQuantity === "" || Number(foodQuantity) <= 0) {
            setResponse("Please enter a quantity above 0.");
            return;
        }
        if (wasteReason === "") {
            setResponse("Please choose a reason.");
            return;
        }
        const result = await fetch(`http://localhost:3001/api/waste/${record.id}`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodQuantity, wasteUnit, wasteReason }),
        });
        const data = await result.json();
        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        onSaved(data);
    }

    return (
        <Sheet title="Edit record" onClose={onClose} onSubmit={save} response={response} saveText="Save">
            <p className="subtext sheet-subtitle">{record.foodItem} · {shortDate(record.wasteDate)}</p>
            <div className="two-columns">
                <div className="field">
                    <label htmlFor="record-quantity">Quantity</label>
                    <input id="record-quantity" type="number" step={0.01} value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />
                </div>
                <div className="field">
                    <label htmlFor="record-unit">Unit</label>
                    <select id="record-unit" value={wasteUnit} onChange={(event) => setWasteUnit(event.target.value)}>
                        {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                    </select>
                </div>
            </div>
            <div className="field">
                <label htmlFor="record-reason">Reason</label>
                <select id="record-reason" value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                    <option value="">Choose a reason</option>
                    {restaurantReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                </select>
            </div>
            <div className="cost-row">
                <span>Estimated cost<InfoTip text="The amount thrown away × the price paid for it. It updates while you type." /></span>
                <strong>{moneyFormat(quantity * record.unitPrice)}</strong>
            </div>
            {/* staff delete from inside the edit sheet, managers have a Delete button on the record page */}
            {onDelete && <button type="button" className="delete-button sheet-delete" onClick={onDelete}>Delete this record</button>}
        </Sheet>
    );
}

// Delete record (figma M13 and S12)
export function DeleteRecordSheet({ record, onClose, onDeleted }) {
    const [response, setResponse] = useState("");

    async function remove(event) {
        event.preventDefault();
        const result = await fetch(`http://localhost:3001/api/waste/${record.id}`, {
            method: "DELETE",
            headers: authorizationHeaders(),
        });
        if (!result.ok) {
            const data = await result.json();
            setResponse(data.error);
            return;
        }
        onDeleted();
    }

    return (
        <Sheet title="Delete this record?" onClose={onClose} onSubmit={remove} response={response} saveText="Delete" danger>
            <p className="subtext">{record.foodItem} · {record.foodQuantity} {record.foodUnit} · {moneyFormat(record.foodQuantity * record.unitPrice)}. Totals and trends will update.</p>
        </Sheet>
    );
}
