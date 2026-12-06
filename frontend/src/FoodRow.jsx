import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { amountText, foodStatus, packDateText } from "./api";
import StatusTag from "./StatusTag";

// one pack of food in a list, tap it to open its item page
function FoodRow({ pack }) {
    const status = foodStatus(pack);
    return (
        <Link to={`/household/myFood/${pack.id}`} className="list-row food-row">
            <div>
                <strong>{pack.foodItem}</strong>
                <div className="subtext">{amountText(pack.quantityLeft, pack.foodUnit)} · {packDateText(pack)}</div>
                <StatusTag status={status} />
            </div>
            <ChevronRight size={18} className="row-chevron" />
        </Link>
    );
}

export default FoodRow;