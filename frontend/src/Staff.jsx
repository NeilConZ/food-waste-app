//useState allows react to remember changes to the state of "item" which is inputted below
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";


//staff page which allows users to input food waste through form   
function Staff() {
    // will remember and update what is typed in the food item input box
    const [foodItem, setFoodItem] = useState('');
    const [foodQuantity, setFoodQuantity] = useState('');
    const [wasteReason, setWasteReason] = useState('');
    const [wasteDate, setWasteDate] =useState(new Date().toISOString().slice(0,10));
    const [response, setResponse] = useState("");
    const [foodItems, setFoodItems] = useState([]);

    const navigate = useNavigate();

    function logOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("userName");
        localStorage.removeItem("userRole");
        navigate("/login");
    }


    function loadFoodItems() {
        fetch('http://localhost:3001/api/items')
        .then((result) => result.json())
        .then((data) => setFoodItems(data));
    }

    useEffect(() => {
        loadFoodItems();
    }, []);

    const selectedItem = foodItems.find((item) => item.foodItem === foodItem);
    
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
            body: JSON.stringify({ foodItem, foodQuantity, wasteReason, wasteDate}),
        

        });

        if (!result.ok) {
            const errorReason = await result.json();
            setResponse(errorReason.error);
            return;
        }


        setResponse(`Waste Logged: ${foodQuantity} ${selectedItem.foodUnit} of ${foodItem} (${wasteReason}) on ${wasteDate}`);

        setFoodItem("");
        setFoodQuantity("");
        setWasteReason("");
        loadFoodItems();

    }


    return (
        <div>
            <h1>Staff</h1>
            <button onClick={logOut}>Log out</button>
            <h2>Log Food Waste</h2>

            <form onSubmit={Submit}>

            <label>Item </label>

            <select value={foodItem} onChange={(event) => setFoodItem(event.target.value)}>
                <option value="">choose a Food item</option>
                {foodItems.map((item) => (
                    <option key ={item.id} value={item.foodItem}>{item.foodItem}</option>
                ))}
            </select>
            
            <label>Quantity </label>
            <input
                type="number"
                step={0.01}
                max={selectedItem ? selectedItem.remainingStock: undefined}
                value={foodQuantity}
                onChange={(event) => setFoodQuantity(event.target.value)}
            /> 
            <span> {selectedItem ? `${selectedItem.foodUnit} (${selectedItem.remainingStock} available)` : ""}</span>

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
            <p>{response}</p>

        </div>

    );
}

export default Staff;