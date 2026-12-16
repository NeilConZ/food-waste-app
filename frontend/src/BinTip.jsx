import { Recycle } from "lucide-react";
import { binGuide, restaurantBin } from "./api";

// shows which bin the food goes in after it is recorded as waste
// category is the food category for households, restaurants pass restaurant
function BinTip({ category, restaurant }) {
    const guide = restaurant ? restaurantBin : binGuide[category];
    if (!guide) return null;

    return (
        <div className="bin-tip">
            <span className="bin-icon"><Recycle size={20} /></span>
            <div>
                <strong>Where it goes: {guide.bin}</strong>
                <p>{guide.tip}</p>
            </div>
        </div>
    );
}

export default BinTip;
