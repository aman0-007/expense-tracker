/* Guesses a category from the merchant name first, then from the message itself. */

// Terms match whole words, so "vi" no longer matches "services" and "rent" no longer matches "current".
// A trailing * allows a longer word: "electric*" matches "electricity".
function wordPattern(terms) {
    const body = terms.map(term => term
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, "[a-z]*")
        .replace(/ /g, "\\s+")).join("|");
    return new RegExp(`(?<![a-z])(?:${body})(?![a-z])`, "i");
}

const INVESTMENT_PATTERN = wordPattern([
    "sip", "mutual fund*", "index fund*", "etf", "stocks", "equity", "demat", "smallcase", "kuvera", "dividend",
    "angel one", "angelone", "zerodha", "groww", "upstox", "paytm money", "5paisa", "sharekhan", "nippon india", "mirae asset",
    "parag parikh", "ppfas", "navi nifty", "nps", "ppf", "coin by zerodha", "indian clearing corp*", "nse clearing", "bse"
]);

const CATEGORY_RULES = {
    expense: [
        ["Investments", INVESTMENT_PATTERN],
        ["Food", wordPattern(["swiggy", "zomato", "eatclub", "eats", "food*", "restaurant*", "cafe", "coffee", "starbucks", "mcdonald*", "burger*", "pizza*", "domino*", "kfc", "tea", "chai", "chaayos", "dhaba", "baker*", "sweets", "bistro", "biryani", "canteen", "geeta chaurasiya"])],
        ["Groceries", wordPattern(["blinkit", "zepto", "instamart", "bigbasket", "big basket", "dmart", "d mart", "grofers", "jiomart", "grocer*", "supermarket", "supermart", "kirana", "reliance fresh", "reliance smart", "more retail", "spencers", "vegetables", "milk", "dairy"])],
        ["Travel", wordPattern(["makemytrip", "goibibo", "cleartrip", "ixigo", "yatra", "easemytrip", "indigo", "air india", "vistara", "akasa", "spicejet", "flight*", "airline*", "oyo", "airbnb", "hotel*", "agoda", "booking.com"])],
        ["Transport", wordPattern(["uber", "ola", "olacabs", "rapido", "namma yatri", "blusmart", "metro", "railway*", "irctc", "redbus", "bus", "cab*", "taxi", "petrol*", "fuel*", "diesel", "hpcl", "bpcl", "iocl", "indian oil", "bharat petroleum", "hindustan petroleum", "shell", "fastag", "toll", "parking"])],
        ["Bills", wordPattern(["jio", "airtel", "vi", "vodafone", "bsnl", "rech", "recharge*", "prepaid", "postpaid", "broadband", "wifi", "dth", "tata play", "electric*", "bescom", "msedcl", "mahadiscom", "tneb", "tangedco", "bses", "adani", "tata power", "gas", "indane", "water", "bill", "billdesk", "bbps", "emi", "insurance", "lic", "premium", "maintenance", "rent"])],
        ["Shopping", wordPattern(["amazon*", "flipkart", "myntra", "meesho", "ajio", "nykaa", "zara", "h&m", "decathlon", "ikea", "croma", "reliance retail", "reliance digital", "reliance trends", "tata cliq", "retail", "store*", "mall", "bazaar", "mart", "lenskart"])],
        ["Health", wordPattern(["apollo", "pharmeasy", "pharma*", "netmeds", "1mg", "medplus", "medical*", "medicine*", "hospital*", "clinic", "doctor", "dental", "diagnostic*", "lab", "labs", "cult.fit", "cultfit", "gym"])],
        ["Entertainment", wordPattern(["netflix", "prime video", "hotstar", "jiohotstar", "spotify", "youtube", "bookmyshow", "pvr", "inox", "cinema*", "movie*", "theatre", "sonyliv", "zee5", "steam", "playstation"])],
        ["Education", wordPattern(["school", "college", "university", "tuition", "udemy", "coursera", "unacademy", "byju*", "physics wallah", "exam", "fees"])],
        ["Cash", wordPattern(["atm", "cash withdrawal", "cash withdrawn"])]
    ],
    income: [
        ["Investments", INVESTMENT_PATTERN],
        ["Refund & Cashback", wordPattern(["refund*", "cashback", "reward*", "reversed", "reversal"])],
        ["Salary", wordPattern(["salary", "payroll", "sal", "wages", "stipend"])],
        ["Freelance", wordPattern(["freelance*", "consult*", "select ai"])],
        ["Rental", wordPattern(["rent", "rental"])]
    ]
};

// Words that describe the payment itself and are safe to read from the whole message.
// Shop-type words are not: bank footers mention "services", "bill pay" and so on.
const MESSAGE_LEVEL = {
    expense: ["Investments", "Cash"],
    income: ["Investments", "Refund & Cashback", "Salary"]
};

function categorize(type, merchant, message = "") {
    const rules = CATEGORY_RULES[type];
    const byMerchant = rules.find(([, pattern]) => pattern.test(merchant));
    if (byMerchant) return byMerchant[0];
    const byMessage = rules.find(([name, pattern]) => MESSAGE_LEVEL[type].includes(name) && pattern.test(message));
    return byMessage ? byMessage[0] : DEFAULT_CATEGORY_FOR[type];
}
