// all the moving parts of the page, written by hand with no libraries
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// every "Get started" and "Log in" goes to the app
// the address is on the body tag so it only changes in one place
const appUrl = document.body.dataset.app.replace(/\/$/, "");
document.querySelectorAll("[data-app-link]").forEach((link) => {
    link.href = appUrl + link.getAttribute("href");
});

// top bar, see-through on the green part and white once you scroll
const header = document.querySelector(".site-header");
function headerState() {
    header.classList.toggle("scrolled", window.scrollY > 40);
}
window.addEventListener("scroll", headerState, { passive: true });
headerState();

// menu button on phones
const menuButton = document.querySelector(".menu-button");
const nav = document.getElementById("site-nav");
function setMenu(open) {
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
        setMenu(false);
        menuButton.focus();
    }
});

// homes and restaurants tabs, the green background moves to the one you pick
const tabs = [...document.querySelectorAll('.switch [role="tab"]')];
const pill = document.querySelector(".switch-pill");
function movePill(tab) {
    pill.style.width = tab.offsetWidth + "px";
    pill.style.transform = `translateX(${tab.offsetLeft - 5}px)`;
}
function pickTab(tab) {
    tabs.forEach((other) => {
        const picked = other === tab;
        other.setAttribute("aria-selected", String(picked));
        other.tabIndex = picked ? 0 : -1;
        const panel = document.getElementById(other.getAttribute("aria-controls"));
        panel.hidden = !picked;
        if (picked && !calm) {
            panel.classList.remove("enter");
            void panel.offsetWidth;
            panel.classList.add("enter");
        }
    });
    movePill(tab);
}
tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => pickTab(tab));
    tab.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        pickTab(next);
        next.focus();
    });
});
window.addEventListener("load", () => movePill(tabs.find((tab) => tab.getAttribute("aria-selected") === "true")));
window.addEventListener("resize", () => movePill(tabs.find((tab) => tab.getAttribute("aria-selected") === "true")));

// the two links in the hero open the right tab
document.querySelectorAll("[data-tab-target]").forEach((link) => {
    link.addEventListener("click", () => pickTab(document.getElementById(link.dataset.tabTarget)));
});

// the big numbers count up when you get to them
function countUp(element) {
    const end = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    if (calm) {
        element.textContent = end.toFixed(decimals);
        return;
    }
    const start = performance.now();
    function step(now) {
        const done = Math.min((now - start) / 1400, 1);
        const eased = 1 - Math.pow(1 - done, 4);
        element.textContent = (end * eased).toFixed(decimals);
        if (done < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

// sections move up when you scroll to them, cards in a row come in one by one
const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("shown");
        entry.target.querySelectorAll("[data-count]").forEach(countUp);
        seen.unobserve(entry.target);
    });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal").forEach((element) => {
    const group = element.parentElement.querySelectorAll(":scope > .reveal");
    const place = [...group].indexOf(element);
    element.style.setProperty("--stagger", `${Math.min(place, 6) * 0.08}s`);
    seen.observe(element);
});

// the Use soon card at the top, salmon goes 2 days, 1 day, today, then it gets frozen
const salmonChip = document.getElementById("live-salmon-chip");
const toast = document.getElementById("live-toast");
const savedNumber = document.getElementById("saved-number");
const states = [
    { text: "2 days left", kind: "chip-soon" },
    { text: "1 day left", kind: "chip-soon" },
    { text: "Use by today", kind: "chip-warn" },
    { text: "❄ Frozen", kind: "chip-frozen", toast: true, saved: 6.5 },
];
let state = 0;
let saved = 23.45;
function nextState() {
    state = (state + 1) % states.length;
    const now = states[state];
    salmonChip.textContent = now.text;
    salmonChip.className = `chip ${now.kind} tick`;
    setTimeout(() => salmonChip.classList.remove("tick"), 350);
    toast.classList.toggle("show", Boolean(now.toast));
    if (now.saved) {
        // the money saved goes up by the price of the salmon
        const from = saved;
        saved = from + now.saved;
        const start = performance.now();
        const grow = (time) => {
            const done = Math.min((time - start) / 900, 1);
            savedNumber.textContent = (from + now.saved * done).toFixed(2);
            if (done < 1) requestAnimationFrame(grow);
        };
        requestAnimationFrame(grow);
    }
    if (state === 0) {
        saved = 23.45;
        savedNumber.textContent = saved.toFixed(2);
    }
}
if (!calm) setInterval(nextState, 1800);

// the pictures at the top move a bit with the mouse, the front ones move more
const scene = document.querySelector("[data-parallax]");
const layers = [...scene.querySelectorAll("[data-depth]")];
if (!calm && window.matchMedia("(pointer: fine)").matches) {
    let target = { x: 0, y: 0 };
    let current = { x: 0, y: 0 };
    window.addEventListener("mousemove", (event) => {
        target.x = event.clientX / window.innerWidth - 0.5;
        target.y = event.clientY / window.innerHeight - 0.5;
    });
    function move() {
        current.x += (target.x - current.x) * 0.06;
        current.y += (target.y - current.y) * 0.06;
        layers.forEach((layer) => {
            const depth = Number(layer.dataset.depth);
            layer.style.transform = `translate3d(${current.x * depth * -18}px, ${current.y * depth * -14}px, 0)`;
        });
        requestAnimationFrame(move);
    }
    move();
}

// the arrows move the screenshots along by one
const row = document.querySelector(".screens-row");
document.querySelectorAll("[data-scroll]").forEach((button) => {
    button.addEventListener("click", () => {
        const card = row.querySelector(".screen-card");
        row.scrollBy({ left: Number(button.dataset.scroll) * (card.offsetWidth + 30), behavior: calm ? "auto" : "smooth" });
    });
});

// how it works, the line fills up as you scroll past the steps
const progress = document.getElementById("steps-progress");
const stepsBox = document.querySelector(".steps");
function fillLine() {
    const box = stepsBox.getBoundingClientRect();
    const amount = (window.innerHeight * 0.85 - box.top) / (box.height + window.innerHeight * 0.3);
    progress.style.width = `${Math.max(0, Math.min(1, amount)) * 100}%`;
}
window.addEventListener("scroll", fillLine, { passive: true });
fillLine();

// try it, pick a food, how much and why, it shows the cost, which bin and a tip
// the bins and tips are the same rules the app uses
const foods = {
    spinach: { name: "spinach", pack: "bag", size: 200, unit: "g", price: 1.6, bin: "<b>Food waste caddy or home compost.</b> Raw leaves and peelings can go on a home compost heap." },
    chicken: { name: "chicken breast", pack: "pack", size: 400, unit: "g", price: 3.5, bin: "<b>Food waste caddy.</b> Never home compost, it attracts pests. The tray goes in recycling if your council takes it." },
    bread: { name: "bread", pack: "loaf", size: 14, unit: "slices", price: 1.4, bin: "<b>Food waste caddy.</b> The bread bag can go to the carrier bag recycling at big supermarkets." },
    milk: { name: "milk", pack: "4 pint bottle", size: 4, unit: "pints", price: 1.65, bin: "<b>Pour it down the sink.</b> Then rinse the bottle and put it in recycling." },
};
const tips = {
    forgot: (food) => `Keep the ${food.name} at the front of the fridge where you'll see it, or buy a smaller ${food.pack}.`,
    cooked: (food) => `Cook a bit less ${food.name} next time, or freeze the leftovers for another day.`,
    spoiled: (food) => `Buy ${food.name} in smaller amounts more often, or freeze half when you get home.`,
    expired: (food) => `Freeze the ${food.name} before the date, or set reminders to 3 days before.`,
};
const picked = { food: "spinach", amount: "0.5", reason: "forgot" };
const costText = document.getElementById("try-cost");
const whatText = document.getElementById("try-what");
const binText = document.getElementById("try-bin");
const tipText = document.getElementById("try-tip");
const result = document.querySelector(".try-result");

function amountWords(food, share) {
    const amount = food.size * share;
    const nice = Number.isInteger(amount) ? amount : amount.toFixed(1);
    return `${nice} ${food.unit} of a £${food.price.toFixed(2)} ${food.pack} of ${food.name}`;
}
function showResult() {
    const food = foods[picked.food];
    const share = Number(picked.amount);
    const cost = food.price * share;
    const old = parseFloat(costText.textContent.replace("£", "")) || 0;
    // the cost rolls to the new amount
    if (!calm) {
        const start = performance.now();
        const roll = (time) => {
            const done = Math.min((time - start) / 500, 1);
            costText.textContent = "£" + (old + (cost - old) * (1 - Math.pow(1 - done, 3))).toFixed(2);
            if (done < 1) requestAnimationFrame(roll);
        };
        requestAnimationFrame(roll);
    } else {
        costText.textContent = "£" + cost.toFixed(2);
    }
    whatText.textContent = amountWords(food, share);
    binText.innerHTML = food.bin;
    tipText.textContent = tips[picked.reason](food);
    if (!calm) {
        result.querySelectorAll(".result-lines p").forEach((line) => {
            line.classList.remove("flash");
            void line.offsetWidth;
            line.classList.add("flash");
        });
    }
}
document.querySelectorAll("[data-group]").forEach((group) => {
    group.addEventListener("click", (event) => {
        const button = event.target.closest(".choice");
        if (!button) return;
        group.querySelectorAll(".choice").forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
        picked[group.dataset.group] = button.dataset.value;
        showResult();
    });
});
showResult();
