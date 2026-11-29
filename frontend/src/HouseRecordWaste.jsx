//useState allows react to remember changes to the state of "item" which is inputted below
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authorizationHeaders } from "./api";
import Layout from "./Layout";


//staff page which allows users to input food waste through form   
// the household version of the staff page, it logs food the household has thrown away
function HouseRecordWaste() {
    // will remember and update what is typed in the food item input box
    const [foodItem, setFoodItem] = useState('');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [wasteUnit, setWasteUnit] = useState('');
    const [wasteReason, setWasteReason] = useState('');
    const [wasteDate, setWasteDate] =useState(new Date().toISOString().slice(0,10));
    const [response, setResponse] = useState("");
    const [foodItems, setFoodItems] = useState([]);

    const navigate = useNavigate();

    // gets the items this household has bought and how much is left, for the dropdown
    function loadFoodItems() {
        fetch('http://localhost:3001/api/houseItems', {headers: authorizationHeaders()})
        .then((result) => result.json())
        .then((data) => setFoodItems(data));
    }

    // load the items once when the page opens
    useEffect(() => {
        loadFoodItems();
    }, []);

    // all the details of the item picked in the dropdown
    const selectedItem = foodItems.find((item) => item.foodItem === foodItem);

    // kg and g can be swapped, anything else like items or servings must use its own unit
    let unitOptions = [];
    if (selectedItem) {
        if (selectedItem.foodUnit === 'kg' || selectedItem.foodUnit === 'g') {
            unitOptions = ['kg', 'g'];
        } else {
            unitOptions = [selectedItem.foodUnit];
        }
    }
    
    // runs when the waste form is sent
    async function Submit(event) {

        event.preventDefault();

        // quick checks so we do not send half a form
        if (foodItem === "") {
            setResponse('please enter a food item.');
            return;
        }

        if (foodQuantity === "" || foodQuantity <=0) {
            setResponse("please enter a quantity above 0.");
            return;
        }

        if (wasteReason === ""){
            setResponse("please enter a reason");
            return;
        }

        const result = await fetch ('http://localhost:3001/api/houseWaste', {
            method: 'POST',
            headers: authorizationHeaders(),
            body: JSON.stringify({ foodItem, foodQuantity, wasteUnit, wasteReason, wasteDate}),
        

        });

        // the backend says why it did not save, for example not enough stock
        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }


        // show what was saved, then clear the form and update the stock
        setResponse(`Waste Logged: ${foodQuantity} ${wasteUnit} of ${foodItem} (${wasteReason}) on ${wasteDate}`);

        setFoodItem("");
        setFoodQuantity("");
        setWasteReason("");
        loadFoodItems();
        setWasteUnit("");

    }


    return (
        <Layout title="Record waste">
            <h1>Waste</h1>
            <Link to = "/household/houseWaste">View Waste Records</Link>

            <form onSubmit={Submit}>

            <label>Item </label>

            <select value={foodItem} onChange={(event) => {
                setFoodItem(event.target.value);
                // when an item is picked, set the unit to the one it was bought in
                const item = foodItems.find((i) => i.foodItem === event.target.value);
                setWasteUnit(item ? item.foodUnit : '');
            }}>
            
                <option value="">choose a Food item</option>
                {/* one option for every item the household has bought */}
                {foodItems.map((item) => (
                    <option key ={item.id} value={item.foodItem}>{item.foodItem}</option>
                ))}
            </select>
            
            <label>Quantity </label>
            <input
                type="number"
                step={0.01}
                value={foodQuantity}
                onChange={(event) => setFoodQuantity(event.target.value)}
            /> 
            {/* only shows kg and g, or the unit the item was bought in */}
            <select value={wasteUnit} onChange={(event) => setWasteUnit(event.target.value)}>
                {unitOptions.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                ))}
            </select>
            
            <span> {selectedItem ? `(${selectedItem.remainingStock} ${selectedItem.foodUnit} available)` : ""}</span>


                

            <label>Reason</label>
            <select value={wasteReason} onChange={(event) => setWasteReason(event.target.value)}>
                <option value="">Choose a reason</option>
                <option value="Moldy">Moldy</option>
                <option value="Expired">Expired</option>
                <option value="Burnt">Burnt</option>
                <option value="Undercooked">Undercooked</option>
                <option value="Returned by customer">Returned by customer</option>
                <option value="Damaged">Damaged</option>
            </select>

            <label>Date</label>
            <input type="date" value={wasteDate} onChange={(event) => setWasteDate(event.target.value)}/>

            <button type="submit">Submit</button>
            </form>
            {/* the success or error message */}
            <p>{response}</p>

        </Layout>

    );
}

export default HouseRecordWaste;