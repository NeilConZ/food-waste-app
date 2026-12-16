import { useState } from "react";
import { X } from "lucide-react";
import { moneyFormat, shortDate, localDay } from "./api";

// the date a number of days ago, like 2026-11-08
function daysAgo(days) {
    return localDay(-days);
}

// puts quotes round a value if it has a comma or a quote in it, so the csv columns stay right
// text that starts with = + - or @ gets a ' in front, so Excel shows it as text and never runs it as a formula
function csvValue(value) {
    let text = String(value ?? "");
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// stops names like <b> turning into html in the pdf
function htmlText(value) {
    return String(value ?? "").replace(/[&<>"]/g, (letter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[letter]));
}

// the Export records sheet from figma M18, makes a csv or pdf of the records shown
function ExportRecords({ records, onClose, onDone }) {
    const [range, setRange] = useState("28");
    const [withNames, setWithNames] = useState(true);
    const [format, setFormat] = useState("csv");

    // today counts as one of the days, so a week is today and the 6 days before it
    const start = range === "all" ? "" : daysAgo(Number(range) - 1);
    const chosen = records.filter((record) => record.wasteDate >= start);

    // file name like records-19Oct-15Nov
    const nameDate = (date) => shortDate(date).replace(" ", "");
    const first = chosen.length ? chosen[chosen.length - 1].wasteDate : daysAgo(0);
    const baseName = `records-${nameDate(start || first)}-${nameDate(daysAgo(0))}`;

    // the pdf is a simple report page that the browser prints, then Save as PDF makes the file
    // it goes in a hidden frame so no new tab or pop up is needed
    function exportPdf() {
        const restaurantName = localStorage.getItem("restaurantName") || "Your restaurant";
        const total = chosen.reduce((sum, record) => sum + record.foodQuantity * record.unitPrice, 0);
        const rows = chosen.map((record) => `
            <tr>
                <td>${htmlText(shortDate(record.wasteDate))}</td>
                <td>${htmlText(record.foodItem)}</td>
                <td>${htmlText(record.foodQuantity)} ${htmlText(record.foodUnit)}</td>
                <td>${htmlText(record.wasteReason)}</td>
                <td class="money">${htmlText(moneyFormat(record.foodQuantity * record.unitPrice))}</td>
                ${withNames ? `<td>${htmlText(record.userName || "")}</td>` : ""}
            </tr>`).join("");

        const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${baseName}</title>
            <style>
                body { font-family: Sora, Arial, sans-serif; color: #13201b; margin: 32px; }
                h1 { color: #0b3d2e; font-size: 22px; margin: 0 0 4px; }
                p { margin: 0 0 16px; color: #5e6b64; font-size: 13px; }
                .totals { display: flex; gap: 32px; margin-bottom: 20px; }
                .totals strong { display: block; font-size: 18px; color: #0b3d2e; }
                table { width: 100%; border-collapse: collapse; font-size: 12px; }
                th { text-align: left; background: #0b3d2e; color: #fff; padding: 8px; }
                td { padding: 7px 8px; border-bottom: 1px solid #e5e5de; }
                .money { text-align: right; }
                footer { margin-top: 24px; font-size: 11px; color: #5e6b64; }
            </style></head><body>
            <h1>${htmlText(restaurantName)} · waste records</h1>
            <p>${htmlText(shortDate(start || first))} – ${htmlText(shortDate(daysAgo(0)))}</p>
            <div class="totals">
                <div>Records<strong>${chosen.length}</strong></div>
                <div>Estimated cost<strong>${htmlText(moneyFormat(total))}</strong></div>
            </div>
            <table>
                <thead><tr><th>Date</th><th>Food</th><th>Quantity</th><th>Reason</th><th class="money">Estimated cost</th>${withNames ? "<th>Recorded by</th>" : ""}</tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <footer>Made with CashCrumb · Make Food Count.</footer>
            </body></html>`;

        const frame = document.createElement("iframe");
        frame.style.position = "fixed";
        frame.style.width = "0";
        frame.style.height = "0";
        frame.style.border = "0";
        document.body.appendChild(frame);
        frame.contentDocument.open();
        frame.contentDocument.write(page);
        frame.contentDocument.close();
        frame.contentWindow.focus();
        frame.contentWindow.print();
        // take the frame away after the print window has had time to read it
        setTimeout(() => frame.remove(), 60000);

        onDone(`${baseName}.pdf · pick Save as PDF in the print window`);
    }

    function exportFile() {
        if (format === "pdf") {
            exportPdf();
            return;
        }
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

        const fileName = `${baseName}.csv`;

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
                        <option value="7">Last week · {shortDate(daysAgo(6))} – {shortDate(daysAgo(0))}</option>
                        <option value="28">Last 4 weeks · {shortDate(daysAgo(27))} – {shortDate(daysAgo(0))}</option>
                        <option value="90">Last 3 months · {shortDate(daysAgo(89))} – {shortDate(daysAgo(0))}</option>
                        <option value="all">All records</option>
                    </select>
                </div>

                <div className="field">
                    <span className="field-label">Format</span>
                    <div className="export-formats" role="radiogroup" aria-label="Format">
                        <button type="button" role="radio" aria-checked={format === "csv"} className={format === "csv" ? "export-format" : "export-format export-format-off"} onClick={() => setFormat("csv")}>
                            <strong>Spreadsheet (CSV)</strong>
                            <span className="subtext">Opens in Excel or Google Sheets</span>
                        </button>
                        <button type="button" role="radio" aria-checked={format === "pdf"} className={format === "pdf" ? "export-format" : "export-format export-format-off"} onClick={() => setFormat("pdf")}>
                            <strong>Report (PDF)</strong>
                            <span className="subtext">Totals and a table, ready to send to the owner</span>
                        </button>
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
