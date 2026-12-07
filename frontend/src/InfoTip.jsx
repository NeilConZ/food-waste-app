import { Info } from "lucide-react";

// a small i next to a word that needs explaining
// hover it with a mouse, or tap it on a phone, to see the explanation
function InfoTip({ text }) {
    return (
        <button type="button" className="info-tip" data-tip={text} aria-label={text}>
            <Info size={14} />
        </button>
    );
}

export default InfoTip;
