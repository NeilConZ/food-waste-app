import { useState } from "react";
import NoteField from "./NoteField";
import { CircleAlert, X } from "lucide-react";
import { authorizationHeaders, houseReasons, shortDate, apiUrl } from "./api";

// the Edit waste record sheet from figma H19, with the delete check from H20
// the food can not change, only how much and why
function EditWaste({ record, onClose, onDone }) {
    const [foodQuantity, setFoodQuantity] = useState(String(record.foodQuantity));
    const [wasteUnit, setWasteUnit] = useState(record.foodUnit);
    // old records can have a reason from before the household list, so they pick again
    const [wasteReason, setWasteReason] = useState(houseReasons.includes(record.wasteReason) ? record.wasteReason : "");
    const [note, setNote] = useState(record.note || "");
    const [response, setResponse] = useState("");
    const [deleting, setDeleting] = useState(false);

    // kg and g can swap, anything else stays in its own unit
    const units = record.foodUnit === "kg" || record.foodUnit === "g" ? ["kg", "g"] : [record.foodUnit];

    // the cost changes while typing, worked out from the price it was bought at
    let quantity = Number(foodQuantity) || 0;
    if (wasteUnit === "g" && record.foodUnit === "kg") quantity = quantity / 1000;
    if (wasteUnit === "kg" && record.foodUnit === "g") quantity = quantity * 1000;
    const cost = quantity * record.unitPrice;

    async function save(event) {
        event.preventDefault();
        setResponse("");

        if (foodQuantity === "" || Number(foodQuantity) <= 0) {
            setResponse("Please enter a quantity above 0.");
            return;
        }
        if (wasteReason === "") {
            setResponse("Please choose a reason.");
            return;
        }

        const result = await fetch(`${apiUrl}/api/houseWaste/${record.id}`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodQuantity, wasteUnit, wasteReason, note }),
        });
        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }
        onDone("Waste record updated");
    }

    async function deleteRecord() {
        const result = await fetch(`${apiUrl}/api/houseWaste/${record.id}`, {
            method: "DELETE",
            headers: authorizationHeaders(),
        });

        if (!result.ok) {
            const data = await result.json();
            setResponse(data.error);
            setDeleting(false);
            return;
        }
        onDone("Waste record deleted");
    }

    // the small "are you sure" box before deleting
    if (deleting) {
        return (
            <div className="sheet-backdrop">
                <div className="card sheet confirm-sheet" role="alertdialog" aria-modal="true" aria-labelledby="delete-waste-title">
                    <h3 id="delete-waste-title">Delete this waste record?</h3>
                    <p className="subtext">{record.foodItem} · {record.foodQuantity} {record.foodUnit} · {shortDate(record.wasteDate)}. Your monthly total will update.</p>
                    <div className="sheet-buttons">
                        <button type="button" className="button button-outline" onClick={() => setDeleting(false)}>Cancel</button>
                        <button type="button" className="button button-red" onClick={deleteRecord}>Delete</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="sheet-backdrop">
            <form onSubmit={save} className="card form-card sheet" noValidate role="dialog" aria-modal="true" aria-labelledby="edit-waste-title">
                <div className="sheet-header">
                    <div>
                        <h3 id="edit-waste-title">Edit waste record</h3>
                        <p className="subtext">{shortDate(record.wasteDate)}</p>
                    </div>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>

                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response}</strong>
                    </div>
                )}

                <div className="field">
                    <label htmlFor="edit-waste-food">Food</label>
                    <input id="edit-waste-food" value={record.foodItem} readOnly />
                </div>

                <div className="two-columns">
                    <div className="field">
                        <label htmlFor="edit-waste-quantity">Quantity</label>
                        <input id="edit-waste-quantity" type="number" step={0.01} value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="edit-waste-unit">Unit</label>
                        <select id="edit-waste-unit" value={wasteUnit} onChange={(event) => setWasteUnit(event.target.value)}>
                            {units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                        </select>
                    </div>
                </div>

                <div className="field">
                    <label htmlFor="edit-waste-reason">Reason</label>
                    <select id="edit-waste-reason" value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                        <option value="">Choose a reason</option>
                        {houseReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                    </select>
                </div>

                <div className="field">
                    <label htmlFor="edit-waste-cost">Estimated cost</label>
                    <input id="edit-waste-cost" value={`£${cost.toFixed(2)}`} readOnly />
                </div>

                <NoteField id="edit-waste-note" note={note} setNote={setNote} />

                <div className="sheet-buttons sheet-buttons-three">
                    <button type="button" className="delete-button" onClick={() => setDeleting(true)}>Delete</button>
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="submit" className="button button-green">Save</button>
                </div>
            </form>
        </div>
    );
}

export default EditWaste;
