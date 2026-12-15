import { useState } from "react";
import { Plus } from "lucide-react";

// the optional note from figma H12b, like "Bag was open too long"
// it stays hidden behind Add note until someone wants it
function NoteField({ id, note, setNote }) {
    const [open, setOpen] = useState(note !== "");

    if (!open) {
        return (
            <button type="button" className="text-button add-note" onClick={() => setOpen(true)}><Plus size={18} /> Add note</button>
        );
    }

    return (
        <div className="field">
            <label htmlFor={id}>Note</label>
            <input id={id} maxLength={120} value={note} placeholder="e.g. Bag was open too long" onChange={(event) => setNote(event.target.value)} autoFocus={note === ""} />
        </div>
    );
}

export default NoteField;
