import { useState } from "react";
import { X } from "lucide-react";
import { shortDate } from "./api";

// the date a number of days ago, like 2026-11-08
function daysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().slice(0, 10);
}

// puts quotes round a value if it has a comma or a quote in it, so the csv columns stay right
function csvValue(value) {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// the Export records sheet from figma M18, makes a csv file of the records shown
function ExportRecords({ records, onClose, onDone }) {
    const [range, setRange] = useState("28");
    const [withNames, setWithNames] = useState(true);

    const start = range === "all" ? "" : daysAgo(Number(range));
    const chosen = records.filter((record) => record.wasteDate >= start);

    function exportFile() {
        const header = ["Date", "Food", "Quantity", "Unit", "Reason", "Unit price", "Estimated cost"];
        if (withNames) header.push("Recorded by");

        const rows = chosen.map((record) => {
            const row = [
                record.wasteDate,
                record.foodItem,
                record.foodQuantity,
                record.foodUnit,
                record.wasteReason,
                record.unitPrice.toFixed(2),
                (record.foodQuantity * record.unitPrice).toFixed(2),
            ];
            if (withNames) row.push(record.userName || "");
            return row.map(csvValue).join(",");
        });

        // file name like records-19Oct-15Nov.csv
        const nameDate = (date) => shortDate(date).replace(" ", "");
        const first = chosen.length ? chosen[chosen.length - 1].wasteDate : daysAgo(0);
        const fileName = `records-${nameDate(start || first)}-${nameDate(daysAgo(0))}.csv`;

        const file = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(link.href);

        onDone(fileName);
    }

    return (
        <div className="sheet-backdrop">
            <div className="card form-card sheet" role="dialog" aria-modal="true" aria-labelledby="export-title">
                <div className="sheet-header">
                    <h3 id="export-title">Export records</h3>
                    <button type="button" className="sheet-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
                </div>

                <div className="field">
                    <label htmlFor="export-range">Date range</label>
                    <select id="export-range" value={range} onChange={(event) => setRange(event.target.value)}>
                        <option value="7">Last week · {shortDate(daysAgo(7))} – {shortDate(daysAgo(0))}</option>
                        <option value="28">Last 4 weeks · {shortDate(daysAgo(28))} – {shortDate(daysAgo(0))}</option>
                        <option value="90">Last 3 months · {shortDate(daysAgo(90))} – {shortDate(daysAgo(0))}</option>
                        <option value="all">All records</option>
                    </select>
                </div>

                <div className="field">
                    <span className="field-label">Format</span>
                    <div className="export-format">
                        <strong>Spreadsheet (CSV)</strong>
                        <span className="subtext">Opens in Excel or Google Sheets</span>
                    </div>
                </div>

                <label className="checkbox">
                    <input type="checkbox" checked={withNames} onChange={(event) => setWithNames(event.target.checked)} /> Include staff names
                </label>

                <div className="sheet-buttons">
                    <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                    <button type="button" className="button button-green" onClick={exportFile} disabled={chosen.length === 0}>
                        Export {chosen.length} {chosen.length === 1 ? "record" : "records"}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ExportRecords;
