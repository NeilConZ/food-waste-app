import { useEffect, useRef, useState } from "react";

// one tooltip for the whole app
// anything with data-tip="some words" shows those words in a small box when the mouse is on it
// or when you tab to it with the keyboard, so you get a bit of info without clicking
// it sits on top of the page, so cards with hidden overflow do not cut it off
function Tooltips() {
    const [tip, setTip] = useState(null);
    const timer = useRef(null);
    const boxRef = useRef(null);

    useEffect(() => {
        function show(element) {
            clearTimeout(timer.current);
            const text = element.getAttribute("data-tip");
            if (!text) return;
            // a short wait so tips do not flash while the mouse moves across the page
            timer.current = setTimeout(() => {
                setTip({ text, rect: element.getBoundingClientRect(), side: element.getAttribute("data-tip-side") });
            }, 250);
        }
        function hide() {
            clearTimeout(timer.current);
            setTip(null);
        }

        // only a real mouse, on a phone a tap would leave the tip stuck on the screen
        function pointerOver(event) {
            if (event.pointerType !== "mouse") return;
            const element = event.target.closest("[data-tip]");
            if (element) show(element);
        }
        function pointerOut(event) {
            const element = event.target.closest("[data-tip]");
            if (element && !element.contains(event.relatedTarget)) hide();
        }
        function focusIn(event) {
            const element = event.target.closest("[data-tip]");
            if (element && element.matches(":focus-visible")) show(element);
        }
        // the little i buttons are for phones, a tap shows the tip for a few seconds
        function tapped(event) {
            const element = event.target.closest(".info-tip");
            if (!element) return;
            event.preventDefault();
            setTip({ text: element.getAttribute("data-tip"), rect: element.getBoundingClientRect() });
            clearTimeout(timer.current);
            timer.current = setTimeout(hide, 3500);
        }
        function pressedKey(event) {
            if (event.key === "Escape") hide();
        }

        document.addEventListener("pointerover", pointerOver);
        document.addEventListener("pointerout", pointerOut);
        document.addEventListener("focusin", focusIn);
        document.addEventListener("focusout", hide);
        document.addEventListener("click", tapped);
        document.addEventListener("keydown", pressedKey);
        window.addEventListener("scroll", hide, true);
        return () => {
            clearTimeout(timer.current);
            document.removeEventListener("pointerover", pointerOver);
            document.removeEventListener("pointerout", pointerOut);
            document.removeEventListener("focusin", focusIn);
            document.removeEventListener("focusout", hide);
            document.removeEventListener("click", tapped);
            document.removeEventListener("keydown", pressedKey);
            window.removeEventListener("scroll", hide, true);
        };
    }, []);

    // put the box above the thing, or below it if there is no room, and keep it on the screen
    const [place, setPlace] = useState(null);
    useEffect(() => {
        if (!tip || !boxRef.current) {
            setPlace(null);
            return;
        }
        const box = boxRef.current.getBoundingClientRect();
        const gap = 8;
        // side menu tips open to the right so they do not cover the icon above
        if (tip.side === "right") {
            const top = Math.max(8, Math.min(tip.rect.top + tip.rect.height / 2 - box.height / 2, window.innerHeight - box.height - 8));
            setPlace({ top, left: tip.rect.right + gap, below: false });
            return;
        }
        let top = tip.rect.top - box.height - gap;
        let below = false;
        if (top < 8) {
            top = tip.rect.bottom + gap;
            below = true;
        }
        let left = tip.rect.left + tip.rect.width / 2 - box.width / 2;
        left = Math.max(8, Math.min(left, window.innerWidth - box.width - 8));
        setPlace({ top, left, below });
    }, [tip]);

    if (!tip) return null;

    return (
        <div
            ref={boxRef}
            className={`tooltip${place && place.below ? " tooltip-below" : ""}`}
            role="tooltip"
            style={place ? { top: place.top, left: place.left } : { top: -9999, left: -9999 }}
        >
            {tip.text}
        </div>
    );
}

export default Tooltips;
