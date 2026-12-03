import { useState } from "react";
import { CircleAlert, X } from "lucide-react";
import { authorizationHeaders, categories } from "./api";

// the Edit sheet on the food item page
// only the category and the date can change, so old waste costs still add up
function EditFood({ pack, onClose, onSaved }) {
    // the form starts with what is saved now
    const [category, setCategory] = useState(pack.category);
    const [dateType, setDateType] = useState(pack.dateType);

    // the date box wants the date like 2026-12-02, with no time on the end
    const [useByDate, setUseByDate] = useState(pack.useByDate.slice(0, 10));
    const [response, setResponse] = useState("");

    // the day the food was added, the date on the pack can not be before it
    const dayAdded = pack.purchaseDate.slice(0, 10);

    async function saveChanges(event) {
        event.preventDefault();
        setResponse("");

        // the same checks as the backend, so mistakes show straight away
        if (!category) {
            setResponse("Please choose a category.");
            return;
        }
        if (!useByDate) {
            setResponse("Please enter the date on the pack.");
            return;
        }
        if (useByDate < dayAdded) {
            setResponse("The date on the pack can not be before the day it was added.");
            return;
        }

        const result = await fetch(`http://localhost:3001/api/housePurchases/${pack.id}`, {
            method: "PUT",
            headers: authorizationHeaders(),
            body: JSON.stringify({ category, dateType, useByDate }),
        });
        const data = await result.json();

        if (!result.ok) {
            setResponse(data.error);
            return;
        }

        // gives the saved pack back to the item page
        onSaved(data);
    }

    return (
        <div className="sheet-backdrop">
            <form onSubmit={saveChanges} className="card form-card sheet" noValidate role="dialog" aria-modal="true" aria-labelledby="edit-food-title">
                <div className="sheet-header">
                    <h3 id="edit-food-title">Edit {pack.foodItem}</h3>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>

                {response && (
                    <div className="error-summary" role="alert">
                        <CircleAlert size={20} />
                        <strong>{response}</strong>
                    </div>
                )}

                <div className="field">
                    <label htmlFor="edit-category">Category</label>
                    <select id="edit-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                        <option value="">Select...</option>
                        {categories.map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                </div>

                <fieldset className="pack-date">
                    <legend>Date on the pack</legend>
                    <label className="checkbox">
                        <input type="radio" name="edit-date-type" value="Use-by" checked={dateType === "Use-by"} onChange={(event) => setDateType(event.target.value)} /> Use-by
                    </label>
                    <label className="checkbox">
                        <input type="radio" name="edit-date-type" value="Best-before" checked={dateType === "Best-before"} onChange={(event) => setDateType(event.target.value)} /> Best-before
                    </label>
                </fieldset>

                <div className="field">
                    <label htmlFor="edit-date">{dateType} date</label>
                    <input id="edit-date" type="date" min={dayAdded} value={useByDate} onChange={(event) => setUseByDate(event.target.value)} />
                </div>

                <p className="subtext">To change the amount, use the − and + buttons on the food page.</p>

                <div className="sheet-buttons">
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="submit" className="button button-green">Save changes</button>
                </div>
            </form>
        </div>
    );
}

export default EditFood;