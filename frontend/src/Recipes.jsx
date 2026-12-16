import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRight, CircleCheck, Clock, Tag, TrendingDown, TriangleAlert, Users, Utensils } from "lucide-react";
import Layout from "./Layout";
import { Tip } from "./GettingStarted";
import { authorizationHeaders, recipeTag, apiUrl } from "./api";
import LogoIcon from "./logo-icon.png";

// recipe assistant chat for households and managers, based on figma H15 to H23 and M12
function Recipes() {
    const userRole = localStorage.getItem("userRole");
    const isHousehold = userRole === "household";

    // every bubble in the chat, in order
    // assistant messages can have recipe cards, user messages are just text
    const [messages, setMessages] = useState([]);
    const [food, setFood] = useState([]);
    const [typed, setTyped] = useState("");
    const [thinking, setThinking] = useState(false);
    const [openRecipe, setOpenRecipe] = useState(null);
    const bottomRef = useRef(null);

    // "Recipe ideas with spinach" on a food page puts the food in the address
    // so the question is asked straight away, the ref stops it being asked twice
    const [searchParams, setSearchParams] = useSearchParams();
    const askedFromLink = useRef(false);

    // the first message comes from the backend so it can name the food the user has
    useEffect(() => {
        fetch(`${apiUrl}/api/recipes/start`, { headers: authorizationHeaders() })
            .then((res) => res.json())
            .then((data) => {
                setFood(data.food || []);
                setMessages([{ from: "assistant", text: data.message || data.error, failed: !data.message }]);
            })
            .catch(() => {
                setMessages([{ from: "assistant", text: "Can't reach the server. Check your connection and try again.", failed: true }]);
            });
    }, []);

    // once the first message is there, ask about the food from the link
    useEffect(() => {
        const food = searchParams.get("with");
        if (!food || askedFromLink.current || messages.length !== 1 || messages[0].failed) return;
        askedFromLink.current = true;
        // take it out of the address so a refresh does not ask again
        setSearchParams({}, { replace: true });
        ask(`Recipe ideas with ${food.toLowerCase()}`);
    }, [messages]);

    // keep the newest message in view
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, thinking]);

    // the quick buttons under the first message, same as figma
    // "Ideas for a special" adds the food names, like "Ideas for a special using chicken and bread"
    function startButtons() {
        if (isHousehold) {
            return ["Use my soon-to-expire food", "Quick dinner", "Something vegetarian"];
        }
        const names = food.slice(0, 2).map((name) => name.toLowerCase());
        const using = names.length ? ` using ${names.join(" and ")}` : "";
        return [`Ideas for a special${using}`, "Deals to sell stock faster", "Staff meal ideas"];
    }

    async function ask(text) {
        const message = text.trim();

        // same check as the backend so we don't send an empty message
        if (!message) {
            setMessages((old) => [...old, { from: "assistant", text: "Add at least one food item or ask for a recipe.", failed: true }]);
            return;
        }

        setMessages((old) => [...old, { from: "user", text: message }]);
        setTyped("");
        setThinking(true);

        try {
            const res = await fetch(`${apiUrl}/api/recipes`, {
                method: "POST",
                headers: authorizationHeaders(),
                body: JSON.stringify({ message }),
            });
            const data = await res.json();

            if (!res.ok) {
                setMessages((old) => [...old, { from: "assistant", text: data.error, failed: true, retry: message }]);
            } else {
                setMessages((old) => [...old, { from: "assistant", text: data.reply, recipes: data.recipes }]);
            }
        } catch {
            // backend is off or the wifi is down
            setMessages((old) => [...old, { from: "assistant", text: "Can't reach the server. Check your connection and try again.", failed: true, retry: message }]);
        }
        setThinking(false);
    }

    function send(event) {
        event.preventDefault();
        ask(typed);
    }

    // buttons that show under the newest reply
    const last = messages[messages.length - 1];
    let replyButtons = [];
    if (!thinking && last && last.from === "assistant") {
        if (messages.length === 1 && !last.failed) {
            replyButtons = startButtons();
        } else if (last.retry) {
            replyButtons = ["Try again"];
        } else if (last.recipes && isHousehold) {
            replyButtons = ["More ideas", "Something vegetarian"];
        } else if (last.recipes) {
            replyButtons = ["More ideas", "Deals to sell stock faster"];
        }
    }

    function pressButton(label) {
        if (label === "Try again") {
            ask(last.retry);
        } else {
            ask(label);
        }
    }

    // H23: one recipe opened from "View recipe"
    if (openRecipe) {
        return (
            <Layout title={openRecipe.name} parent={{ label: isHousehold ? "Recipe assistant" : "Kitchen assistant", to: isHousehold ? "/household/recipes" : "/restaurant/manager/recipes" }} onBack={() => setOpenRecipe(null)}>
                <div className="recipe-page">
                    <p className="recipe-time"><Clock size={16} /> {recipeTime(openRecipe)}</p>

                    <div className="recipe-list">
                        <h3>Ingredients</h3>
                        {openRecipe.ingredients.map((part, index) => (
                            <div className="recipe-row" key={index}>
                                <span>{part.amount ? `${part.name} · ${part.amount}` : part.name}</span>
                                {part.inStock && <FoodTag daysLeft={part.daysLeft} />}
                            </div>
                        ))}
                    </div>

                    <div className="recipe-list">
                        <h3>Method</h3>
                        {openRecipe.method.map((step, index) => (
                            <div className="recipe-row recipe-step" key={index}>
                                <span className="step-number">{index + 1}</span>
                                <span>{step}</span>
                            </div>
                        ))}
                    </div>

                    <button className="button button-green" onClick={() => setOpenRecipe(null)}>Back to ideas</button>
                </div>
            </Layout>
        );
    }

    return (
        <Layout title={isHousehold ? "Recipe assistant" : "Kitchen assistant"}>
            <Tip id="recipes">Ideas use the food closest to its date first. Food past its use-by is never suggested.</Tip>
            <div className="chat">
                <div className="chat-messages">
                    {messages.map((message, index) => (
                        message.from === "user" ? (
                            <div className="chat-user" key={index}>
                                <div className="bubble bubble-user">{message.text}</div>
                            </div>
                        ) : (
                            <div className="chat-assistant" key={index}>
                                <span className="chat-avatar"><img src={LogoIcon} alt="" /></span>
                                <div className="bubble">
                                    <p>{message.text}</p>
                                    {message.recipes && message.recipes.map((recipe, number) => (
                                        <div className="recipe-card" key={number}>
                                            <div className="recipe-card-top">
                                                <div>
                                                    {/* restaurants get deals, specials, staff meals and prep tips, so say which one it is */}
                                                    {!isHousehold && <span className={`idea-kind idea-kind-${recipe.kind.replace(" ", "-")}`} data-tip={kindTips[recipe.kind]}>{kindNames[recipe.kind] || "Idea"}</span>}
                                                    <strong>{recipe.name}</strong>
                                                    <div className="recipe-meta">{isHousehold ? recipeTime(recipe) : recipe.note}</div>
                                                </div>
                                                {isHousehold ? <Utensils size={18} /> : kindIcons[recipe.kind] || <Utensils size={18} />}
                                            </div>
                                            {recipe.uses.length > 0 && (
                                                <div className="food-tags">
                                                    {recipe.uses.map((item) => (
                                                        <FoodTag key={item.name} daysLeft={item.daysLeft} name={item.name} />
                                                    ))}
                                                </div>
                                            )}
                                            {isHousehold && (
                                                <button className="view-recipe" onClick={() => setOpenRecipe(recipe)}>
                                                    <ArrowRight size={18} /> View recipe
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    ))}

                    {thinking && (
                        <div className="chat-assistant">
                            <span className="chat-avatar"><img src={LogoIcon} alt="" /></span>
                            <div className="bubble typing" aria-label="Thinking">
                                <span></span><span></span><span></span>
                            </div>
                        </div>
                    )}

                    {replyButtons.length > 0 && (
                        <div className="quick-buttons">
                            {replyButtons.map((label) => (
                                <button className="reply-button" key={label} onClick={() => pressButton(label)}>{label}</button>
                            ))}
                        </div>
                    )}
                    <div ref={bottomRef}></div>
                </div>

                <form className="chat-composer" onSubmit={send}>
                    <input
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                        placeholder={isHousehold ? "Ask for a recipe…" : "Ask for deals, specials or staff meals…"}
                        maxLength={300}
                        aria-label={isHousehold ? "Ask for a recipe" : "Ask the kitchen assistant"}
                    />
                    <button className="send-button" type="submit" disabled={thinking} aria-label="Send">
                        <ArrowRight size={20} />
                    </button>
                </form>
            </div>
        </Layout>
    );
}

// what each kind of idea means, shown when you hover its label
const kindTips = {
    deal: "A deal to sell this stock faster before it goes to waste",
    special: "A dish you could sell for a few days to use the stock",
    "staff meal": "A meal for the team with stock that won't sell in time",
    "prep less": "This keeps getting wasted, so make or order less of it",
};

// the label and icon on each restaurant idea
const kindNames = { deal: "Deal", special: "Special", "staff meal": "Staff meal", "prep less": "Prep less" };
const kindIcons = {
    deal: <Tag size={18} />,
    special: <Utensils size={18} />,
    "staff meal": <Users size={18} />,
    "prep less": <TrendingDown size={18} />,
};

// a tag for food the user has, amber if it needs using soon like figma H16 and H23
// with a name it shows "Chicken thighs · use by today", without one just "Use by today"
function FoodTag({ daysLeft, name }) {
    const tag = recipeTag(daysLeft);
    if (!tag.soon) {
        return <span className="food-tag food-tag-green" data-tip={isHouseholdUser() ? "You already have this in My Food" : "You have this in stock"}><CircleCheck size={14} /> {name && daysLeft > 2 ? `${name} · ${tag.text.toLowerCase()}` : name || tag.text}</span>;
    }
    const icon = daysLeft === 0 ? <TriangleAlert size={14} /> : <Clock size={14} />;
    const classes = daysLeft === 0 ? "food-tag food-tag-amber food-tag-warning" : "food-tag food-tag-amber";
    return <span className={classes} data-tip={daysLeft === 0 ? "This needs eating today, so the idea uses it first" : `Only ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left, so the idea uses it first`}>{icon} {name ? `${name} · ${tag.text.toLowerCase()}` : tag.text}</span>;
}

function isHouseholdUser() {
    return localStorage.getItem("userRole") === "household";
}

// "30 min · serves 2"
function recipeTime(recipe) {
    const parts = [];
    if (recipe.minutes) parts.push(`${recipe.minutes} min`);
    if (recipe.serves) parts.push(`serves ${recipe.serves}`);
    return parts.join(" · ");
}

export default Recipes;
