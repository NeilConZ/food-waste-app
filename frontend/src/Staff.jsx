//useState allows react to remember changes to the state of "item" which is inputted below
import { useState } from "react";

//staff page which allows users to input food waste through form   
function Staff() {
    // will remember and update what is typed in the food item input box
    const [foodItem, setFoodItem] = useState('');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [foodUnit, setFoodUnit] = useState('kg');
    const [wasteReason, setWasteReason] = useState('');
    const [wasteDate, setWasteDate] =useState(new Date().toISOString().slice(0,10));
    const [foodPrice, setFoodPrice] = useState("");
    const [response, setResponse] = useState("");
    
    async function Submit(event) {

        event.preventDefault();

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

        const result = await fetch ('http://localhost:3001/api/waste', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ foodItem, foodQuantity, foodUnit, wasteReason, wasteDate, foodPrice}),
        

        });

        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }


        setResponse(`Waste Logged: ${foodQuantity} ${foodUnit} of ${foodItem} (${wasteReason}) on ${wasteDate}`);

        setFoodItem("");
        setFoodQuantity("");
        setWasteReason("");

    }


    return (
        <div>
            <h1>Staff</h1>
            <h2>Log Food Waste</h2>

            <form onSubmit={Submit}>

            <label>Item </label>
            {/*box will show "item", event is used to update what is set as item */}
            <input value={foodItem} onChange={(event) => setFoodItem(event.target.value)} />
            
            <label>Quantity </label>
            <input type="number" value={foodQuantity} onChange={(event) => setFoodQuantity(event.target.value)} />

            <label>Weight</label>
            <select value={foodUnit} onChange={(event) => setFoodUnit(event.target.value)}>
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="servings">servings</option>
                <option value="items">items</option>
            </select>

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

            <label>Price per Unit</label>
            
            <button type="submit">Submit</button>
            </form>
            <p>{response}</p>

        </div>

    );
}

export default Staff;