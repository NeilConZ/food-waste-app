import { foodStatus, packDateText } from "./api";

// one pack of food in a list, with how much is left, the date on the pack and its tag
function FoodRow({ pack }) {
    const status = foodStatus(pack);
    return (
        <div className="list-row food-row">
            <div>
                <strong>{pack.foodItem}</strong>
                <div className="subtext">{pack.quantityLeft} {pack.foodUnit} · {packDateText(pack)}</div>
                <span className={`stock-tag ${status.tagClass}`}>{status.text}</span>
            </div>
        </div>
    );
}

export default FoodRow;