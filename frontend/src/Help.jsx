import { Link } from "react-router-dom";


// help page for staff on how to log waste properly, it is just text
function Help() {
    return (
        <div>
            <h1>How to Record Waste</h1>
            <Link to ="/restaurant/staff">Return to Log Waste</Link>

            <h2>Steps</h2>
            <ol>
                <li>Record waste as soon as it is thrown away, not at the end of the day.</li>
                <li>Choose the food item that you need to waste from the list.</li>
                <li>If the item you want to waste is not in the list, ask your manager to record it in the purchase database.</li>
                <li>Enter the amount of food in the required unit, please get an accurate measurement by weighing if possible.</li>
                <li>Pick the reason behind wasting the food item.</li>
                <li>Enter the date of when the food was wasted.</li>
                <li>Press submit and check the confirmation message says "Waste Logged".</li>
            </ol>

            <h2>Units</h2>
            <table>
                <thead>
                    <tr>
                        <th>Unit</th>
                        <th>Use it for</th>
                        <th>Example</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>kg</td>
                        <td>Food that is weighed in large amounts</td>
                        <td>2.5 kg of beef = 2.5</td>
                    </tr>
                    <tr>
                        <td>g</td>
                        <td>Food that is weighed in small amounts</td>
                        <td>125 g of flour = 125</td>
                    </tr>
                    <tr>
                        <td>servings</td>
                        <td>Cooked or prepared food or portions</td>
                        <td>4 servings of rice = 4</td>
                    </tr>
                    <tr>
                        <td>Items</td>
                        <td>Food counted by itself one by one</td>
                        <td>3 bread rolls = 3</td>
                    </tr>
                </tbody>
            </table>
            <p>If an item was bought in kg or g, you can log waste in either measurement and it will be converted automatically.</p>

            <h2>Waste Reasons</h2>
            <table>
                <thead>
                    <tr>
                        <th>Reason</th>
                        <th>When to use it</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Moldy</td>
                        <td>Food has mould that is visible, or has gone bad before its expiry date</td>
                    </tr>
                    <tr>
                        <td>Expired</td>
                        <td>Food has passed its expiry date</td>
                    </tr>
                    <tr>
                        <td>Burnt</td>
                        <td>Food was overcooked or burnt during preparation and cannot be served to the customer.</td>
                    </tr>
                    <tr>
                        <td>Undercooked</td>
                        <td>Food was not cooked properly or enough and is not safe to serve or re-cook.</td>
                    </tr>
                    <tr>
                        <td>Returned by customer</td>
                        <td>A customer has returned the food or has left it uneaten.</td>
                    </tr>
                    <tr>
                        <td>Damaged</td>
                        <td>Food dropped/spilled/crushed or has broken packaging and can't be kept.</td>
                    </tr>
                </tbody>
            </table>

            <h2>Additional Tips</h2>
            <ul>
                <li>If more than one waste reason is valid, use the original one that happened first.</li>
                <li>Do not guess waste measurements, please weigh at all times and ask a manager if you experience any difficulties.</li>
                <li>If you have any questions or make a mistake, immediately tell a manager.</li>
            </ul>
        </div>
    );
}

export default Help;