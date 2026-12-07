import { amountText, moneyFormat, shortDate, unitPriceText } from "./api";

// the purchase table is too wide for a phone, so phones get this list instead
// the table has the class has-rows so the css knows to swap them
function PurchaseRows({ purchases, showUseBy }) {
    return (
        <div className="purchase-rows">
            {purchases.map((purchase) => (
                <div key={purchase.id} className="list-row">
                    <div>
                        <strong>{purchase.foodItem}</strong>
                        <div className="subtext">
                            {amountText(purchase.foodQuantity, purchase.foodUnit)} · {shortDate(purchase.purchaseDate)}
                            {showUseBy && purchase.useByDate ? ` · use by ${shortDate(purchase.useByDate)}` : ""}
                        </div>
                    </div>
                    <div className="row-money">
                        <strong>{moneyFormat(purchase.totalPrice)}</strong>
                        <span className="subtext">{unitPriceText(purchase.totalPrice, purchase.foodQuantity, purchase.foodUnit)}</span>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default PurchaseRows;
