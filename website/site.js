/* Connects the page to the app running in the phone (see demo.js). */

const day = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" });
const reference = () => String(Math.floor(1e11 + Math.random() * 9e11));

const SAMPLES = [
    ["UPI payment", "VM-HDFCBK", () => `Sent Rs.450.00 From HDFC Bank A/C *1234 To ZOMATO On ${day.replaceAll("-", "/")} Ref ${reference()}`],
    ["Card payment", "VM-ICICIT", () => `INR 1,299.00 spent using ICICI Bank Card XX5678 on ${day.replaceAll("/", "-")} on MYNTRA. Avl Limit: INR 50,000.00`],
    ["Investment", "VM-HDFCBK", () => `Sent Rs.2500.00 From HDFC Bank A/C *1234 To ANGEL ONE LTD On ${day} Ref ${reference()}`],
    ["OTP", "VM-HDFCBK", () => "482913 is your OTP for a payment of Rs.4,999.00 at AMAZON. Do not share it with anyone."],
    ["Failed payment", "VK-SBIINB", () => `Your UPI payment of Rs.600.00 to SWIGGY has failed. Ref ${reference()} -SBI`]
];
const RESULTS = {
    added: "Recorded. It is at the top of the list on the phone.",
    known: "Already recorded, so it was not counted twice.",
    ignored: "Ignored. No money moved, so nothing is recorded."
};

const byId = id => document.getElementById(id);
const root = document.documentElement;
const frame = byId("demo");
let demo = null;
let sender = "";

function press(buttons, chosen) {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === chosen));
}

/** On a narrow screen the phone is above the controls, so bring it into view. */
function showPhone() {
    if (matchMedia("(max-width: 920px)").matches) byId("phone").scrollIntoView({ block: "center" });
}

function setTheme(theme) {
    root.dataset.theme = theme;
    byId("themeButton").textContent = theme === "dark" ? "Light mode" : "Dark mode";
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111318" : "#F9F8F6";
    demo?.setAppearance(theme);
}

async function connect() {
    demo = frame.contentWindow.Demo;
    await demo.reset();
    await demo.setAppearance(root.dataset.theme);
    byId("sendButton").disabled = false;
}

function initMessages() {
    const buttons = SAMPLES.map(([label, from, text]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", () => choose(button, from, text));
        return button;
    });
    function choose(button, from, text) {
        sender = from;
        byId("smsFrom").textContent = from;
        byId("smsText").value = text();
        byId("smsResult").textContent = "";
        press(buttons, button);
    }
    byId("samples").append(...buttons);
    choose(buttons[0], SAMPLES[0][1], SAMPLES[0][2]);

    byId("sendButton").addEventListener("click", async () => {
        const result = await demo.receiveSms(sender, byId("smsText").value);
        byId("smsResult").textContent = RESULTS[result];
        press(byId("features").children, null);
        if (result === "added") showPhone();
    });
}

function initFeatures() {
    byId("features").addEventListener("click", event => {
        const button = event.target.closest("[data-screen]");
        if (!button || !demo) return;
        press(byId("features").children, button);
        demo.show(button.dataset.screen);
        showPhone();
    });
}

setTheme(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
byId("themeButton").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
initMessages();
initFeatures();
if (frame.contentWindow.Demo) connect();
else frame.addEventListener("load", connect, { once: true });

// The download bar on phones appears once the button at the top has scrolled away.
new IntersectionObserver(([entry]) => document.querySelector(".mobile-get").classList.toggle("show", !entry.isIntersecting))
    .observe(document.querySelector(".get"));
