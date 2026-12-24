/* Banks, cards, wallets and payment apps the tracker recognises.
   To add a bank, add one row to BANKS - parsing, icons and the account picker all read from here. */

// [display name, brand colour, SMS sender codes, names used in message text, logo file in assets/banks]
// Names in capitals are matched case-sensitively, so "BOB" the bank is not "Bob" the friend.
const BANKS = [
    // Cards first: their sender codes and names overlap with the parent bank's.
    ["SBI Card", "#0082C8", ["SBICRD", "SBICARD"], ["SBI Card", "SBI Credit Card"], "sbi"],
    ["BOBCARD", "#F15A29", ["BOBCRD", "BOBCARD"], ["BOBCARD"], "bankofbaroda"],
    ["American Express", "#016FD0", ["AMEXIN", "AMEX"], ["American Express", "AMEX"], "americanexpress"],
    ["OneCard", "#1C1C1C", ["ONECRD", "ONECARD"], ["OneCard"]],

    // Public sector
    ["SBI", "#0082C8", ["SBI"], ["State Bank of India", "SBI"], "sbi"],
    ["Bank of Baroda", "#F15A29", ["BOBTXN", "BOBSMS", "BOBBNK", "BARODA"], ["Bank of Baroda", "BOB"], "bankofbaroda"],
    ["PNB", "#A20E37", ["PNB", "PUNBNK"], ["Punjab National Bank", "PNB"], "pnbindia"],
    ["Canara Bank", "#0091D5", ["CANBNK", "CNRBNK", "CANARA"], ["Canara Bank"], "canarabank"],
    ["Union Bank", "#D71920", ["UNIONB", "UBOI", "UBIBNK"], ["Union Bank of India", "Union Bank"], "unionbankonline"],
    ["Bank of India", "#1F5FA8", ["BOIIND", "BOIBNK"], ["Bank of India", "BOI"], "bankofindia"],
    ["Indian Overseas Bank", "#1C3F94", ["IOBCHN", "IOBBNK"], ["Indian Overseas Bank", "IOB"], "iob"],
    ["Indian Bank", "#1D4F91", ["INDBNK", "INDIANBK", "ALLBNK"], ["Indian Bank"], "indianbank"],
    ["Central Bank of India", "#0A4DA2", ["CENTBK", "CBOI"], ["Central Bank of India", "Central Bank"], "centralbankofindia"],
    ["UCO Bank", "#0066B3", ["UCOBNK", "UCOBK"], ["UCO Bank"], "ucobank"],
    ["Bank of Maharashtra", "#0072BC", ["MAHABK", "BOMBNK"], ["Bank of Maharashtra"], "bankofmaharashtra"],
    ["Punjab & Sind Bank", "#006B3F", ["PSBANK", "PSBBNK"], ["Punjab & Sind Bank", "Punjab and Sind Bank"], "punjabandsindbank"],

    // Private sector
    ["HDFC Bank", "#004C8F", ["HDFC"], ["HDFC Bank", "HDFC"], "hdfcbank"],
    ["ICICI Bank", "#9B1C22", ["ICICI"], ["ICICI Bank", "ICICI"], "icicibank"],
    ["Axis Bank", "#97144D", ["AXISBK", "AXISBNK", "AXISCR"], ["Axis Bank"], "axisbank"],
    ["Kotak Bank", "#ED1C24", ["KOTAK"], ["Kotak Mahindra Bank", "Kotak Bank", "Kotak"], "kotak"],
    ["IndusInd Bank", "#8B1D2C", ["INDUSB", "INDUSIND"], ["IndusInd Bank", "IndusInd"], "indusind"],
    ["IDFC FIRST Bank", "#9D1D27", ["IDFC"], ["IDFC FIRST Bank", "IDFC FIRST", "IDFC"], "idfcbank"],
    ["IDBI Bank", "#00836C", ["IDBI"], ["IDBI Bank", "IDBI"], "idbi"],
    ["Yes Bank", "#0C5CAB", ["YESBNK", "YESBK", "YESBANK"], ["YES BANK", "Yes Bank"], "yesbank"],
    ["Federal Bank", "#004B8D", ["FEDBNK", "FEDSMS", "FEDBK", "FEDFIB", "FEDERAL"], ["Federal Bank"], "federalbank"],
    ["RBL Bank", "#21409A", ["RBLBNK", "RBLCRD", "RBLBANK"], ["RBL Bank", "RBL"], "rblbank"],
    ["Bandhan Bank", "#D8262F", ["BDNSMS", "BANDHN", "BANDHAN"], ["Bandhan Bank"], "bandhanbank"],
    ["South Indian Bank", "#C4161C", ["SIBSMS", "SIBBNK", "SIBLTD"], ["South Indian Bank"], "southindianbank"],
    ["Karnataka Bank", "#6A2C91", ["KBLBNK", "KTKBNK", "KARBNK"], ["Karnataka Bank"], "karnatakabank"],
    ["Karur Vysya Bank", "#00843D", ["KVBANK", "KVBSMS"], ["Karur Vysya Bank", "KVB"], "kvb"],
    ["City Union Bank", "#003DA5", ["CUBANK", "CUBLTD"], ["City Union Bank", "CUB"], "cityunionbank"],
    ["Tamilnad Mercantile Bank", "#00508F", ["TMBANK", "TMBSMS"], ["Tamilnad Mercantile Bank", "TMB"], "tmb"],
    ["DCB Bank", "#1B3F94", ["DCBANK", "DCBBNK"], ["DCB Bank"], "dcbbank"],
    ["J&K Bank", "#00693E", ["JKBANK", "JKBSMS"], ["Jammu & Kashmir Bank", "Jammu and Kashmir Bank", "J&K Bank", "JK Bank"], "jkbank"],
    ["CSB Bank", "#E31E24", ["CSBBNK", "CSBANK"], ["CSB Bank", "Catholic Syrian Bank"], "csb"],
    ["Dhanlaxmi Bank", "#A6192E", ["DHANBK", "DHNLXM"], ["Dhanlaxmi Bank"], "dhanbank"],
    ["Nainital Bank", "#00529B", ["NTLBNK", "NAINTL"], ["Nainital Bank"], "nainitalbank"],

    // Small finance banks
    ["AU Bank", "#F58220", ["AUBANK", "AUSFB", "AUBSMS"], ["AU Small Finance Bank", "AU Bank"], "aubank"],
    ["Equitas Bank", "#F9A01B", ["EQUTAS", "EQTSFB", "EQUITAS"], ["Equitas Small Finance Bank", "Equitas"], "equitasbank"],
    ["Ujjivan Bank", "#00A19A", ["UJJIVN", "UJJSFB", "UJJIVAN"], ["Ujjivan Small Finance Bank", "Ujjivan"], "ujjivansfb"],
    ["Jana Bank", "#E4002B", ["JANABK", "JANABNK", "JANASFB"], ["Jana Small Finance Bank", "Jana Bank"], "janabank"],
    ["ESAF Bank", "#0066B3", ["ESAF"], ["ESAF Small Finance Bank", "ESAF"], "esafbank"],
    ["Suryoday Bank", "#F26522", ["SURYDY", "SURYODAY"], ["Suryoday Small Finance Bank", "Suryoday"], "suryodaybank"],
    ["Utkarsh Bank", "#C8102E", ["UTKSFB", "UTKRSH", "UTKARSH"], ["Utkarsh Small Finance Bank", "Utkarsh"], "utkarsh"],
    ["Capital SFB", "#00539F", ["CAPSFB", "CAPBNK"], ["Capital Small Finance Bank"], "capitalbank"],
    ["Shivalik Bank", "#5B2D8E", ["SHIVBK", "SHIVALIK"], ["Shivalik Small Finance Bank"], "shivalikbank"],
    ["Unity Bank", "#3F2A8C", ["UNITYB", "UNTYBK", "UNITYSFB"], ["Unity Small Finance Bank", "Unity Bank"], "theunitybank"],
    ["slice", "#6B2FD9", ["SLICEB", "SLICEIT", "NESFB"], ["slice small finance bank", "North East Small Finance Bank"]],

    // Payments banks
    ["Airtel Payments Bank", "#E40000", ["AIRBNK", "AIRTELPB"], ["Airtel Payments Bank"], "airtel"],
    ["Paytm Bank", "#00B9F1", ["PAYTM", "PYTM"], ["Paytm Payments Bank", "Paytm Bank"], "paytm.svg"],
    ["India Post Payments Bank", "#C8202F", ["IPBMSG", "IPPB"], ["India Post Payments Bank", "IPPB"], "ippbonline"],
    ["Fino Bank", "#5D2E8C", ["FINOBK", "FINOPB"], ["Fino Payments Bank", "Fino Bank"], "finobank"],
    ["Jio Payments Bank", "#0F3CC9", ["JIOPBS", "JIOBNK"], ["Jio Payments Bank"], "jiopaymentsbank"],
    ["NSDL Payments Bank", "#C8102E", ["NSDLPB"], ["NSDL Payments Bank"], "nsdlbank"],

    // Foreign banks
    ["HSBC", "#DB0011", ["HSBC"], ["HSBC"], "hsbc"],
    ["Standard Chartered", "#0473EA", ["SCBANK", "SCBNK", "STANCH"], ["Standard Chartered"], "sc"],
    ["Citibank", "#003B70", ["CITIBK", "CITIBN", "CITIBANK"], ["Citibank", "Citi Bank"], "citibank"],
    ["DBS Bank", "#E60000", ["DBSBNK", "DBSBANK", "DIGIBK"], ["DBS Bank", "digibank"], "dbs"],
    ["Deutsche Bank", "#0018A8", ["DEUTBK", "DEUTSC"], ["Deutsche Bank"], "deutschebank"],

    // Co-operative and regional rural banks
    ["Saraswat Bank", "#F47920", ["SARBNK", "SRSWAT", "SARASWAT"], ["Saraswat Co-operative Bank", "Saraswat Co-op Bank", "Saraswat Bank"]],
    ["SVC Bank", "#003C71", ["SVCBNK", "SVCBANK"], ["SVC Co-operative Bank", "SVC Bank"]],
    ["Cosmos Bank", "#D2232A", ["COSMOS", "COSBNK"], ["Cosmos Co-operative Bank", "Cosmos Bank"]],
    ["TJSB Bank", "#00549F", ["TJSB"], ["TJSB"]],
    ["Bharat Bank", "#B01E23", ["BHRTBK", "BHARATBK"], ["Bharat Co-operative Bank", "Bharat Bank"]],
    ["Abhyudaya Bank", "#1B75BB", ["ABHYBK", "ABHYUDAY"], ["Abhyudaya Co-operative Bank", "Abhyudaya Bank"]],
    ["Apna Sahakari Bank", "#00693E", ["APNABK", "APNABNK"], ["Apna Sahakari Bank"]],
    ["GP Parsik Bank", "#E87722", ["GPPJSB", "PARSIK"], ["GP Parsik"]],
    ["NKGSB Bank", "#004B87", ["NKGSB"], ["NKGSB"]],
    ["Kerala Gramin Bank", "#00843D", ["KGBANK", "KGBBNK"], ["Kerala Gramin Bank"], "keralagbank"],
    ["Karnataka Gramin Bank", "#6A2C91", ["KRGBNK"], ["Karnataka Gramin Bank", "Karnataka Vikas Grameena Bank"], "karnatakagraminbank"],
    ["Baroda UP Bank", "#F15A29", ["BUPBNK"], ["Baroda UP Bank", "Baroda U.P. Bank"], "barodaupbank"]
].map(([name, color, senders, aliases, logo]) => ({
    name, color, senders, logo,
    // Longest first so "SBI Card" wins over "SBI".
    pattern: aliases.map(alias => ({
        alias,
        regex: new RegExp(`(?<![A-Za-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])(?!\\s+(?:Life|ERGO|Lombard|Prudential|Pru|MetLife|Mutual|MF|AMC|Securities|Direct|Housing|General)\\b)`, alias === alias.toUpperCase() ? "" : "i")
    }))
}));

const ACCOUNT_ICONS = {
    upi: `<svg viewBox="0 0 24 24" fill="none" stroke="#00B074" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"></rect><path d="M12 18h.01"></path><path d="M13 7l-3 4.5h3.5L11 15" stroke="#00B074" stroke-width="2"></path></svg>`,
    card: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>`,
    cash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="2"></circle><path d="M6 12h.01M18 12h.01"></path></svg>`
};

/** Android packages whose notifications describe payments. The native listener ignores everything else. */
const PAYMENT_APPS = {
    "com.google.android.apps.nbu.paisa.user": "Google Pay",
    "com.phonepe.app": "PhonePe",
    "net.one97.paytm": "Paytm",
    "in.org.npci.upiapp": "BHIM",
    "com.dreamplug.androidapp": "CRED",
    "money.super.payments": "super.money",
    "com.naviapp": "Navi",
    "com.mobikwik_new": "MobiKwik",
    "com.freecharge.android": "Freecharge",
    "com.samsung.android.spay": "Samsung Pay",
    "com.samsung.android.raja.spay": "Samsung Pay",
    "com.samsung.android.spaymini": "Samsung Pay",
    "com.samsung.android.app.spay": "Samsung Wallet",
    "com.sbi.lotusintouch": "SBI",
    "com.sbi.SBIFreedomPlus": "SBI",
    "com.snapwork.hdfc": "HDFC Bank",
    "com.csam.icici.bank.imobile": "ICICI Bank",
    "com.axis.mobile": "Axis Bank",
    "com.msf.kbank.mobile": "Kotak Bank",
    "com.bankofbaroda.mconnect": "Bank of Baroda",
    "com.canarabank.mobility": "Canara Bank",
    "com.idfcfirstbank.optimus": "IDFC FIRST Bank",
    "com.epifi.paisa": "Fi Money",
    "com.jupiter.money": "Jupiter",
    "indwin.c3.shareapp": "slice"
};

/** "VM-HDFCBK-S" -> "HDFCBK". The two-letter prefix is the operator, the suffix is the message class. */
function senderCode(address) {
    return String(address || "").toUpperCase().replace(/^[A-Z0-9]{2}-/, "").replace(/-[A-Z]$/, "");
}

function findBankBySender(address) {
    const code = senderCode(address);
    return (code && BANKS.find(bank => bank.senders.some(sender => code.includes(sender)))) || null;
}

// Insurers, fund houses and lenders that share a bank's name. They only confirm payments
// the bank reports itself, so recording their messages would count the money twice.
const COMPANY_SENDERS = ["SBILIF", "SBIGEN", "SBIGIC", "SBIMFD", "SBIMF", "SBISEC", "SBICAP", "HDFCLI", "HDFCLF", "HDFCMF", "HDFCSE", "HDFCSC", "HDFCER", "HDFCHL",
    "ICICIP", "IPRULI", "IPRUMF", "ICICIL", "ILOMBD", "ICICIS", "ICICID", "ICICIH", "KOTAKL", "KMLIFE", "KOTAKG", "IDFCMF", "PNBHFL", "PNBMET", "CANHSB", "BOBFIN", "AXISMF", "UTIMF"];
const COMPANY_KIND = "(?:Life|General Insurance|Insurance|ERGO|Lombard|Prudential|Pru Life|MetLife|Mutual Fund|MF|AMC|Securities|Direct|Housing|Home (?:Loans|Finance)|Sky)";
const COMPANY_SIGNATURE = new RegExp(`\\b${COMPANY_KIND}\\b(?: (?:Insurance|Company|Co|Finance|Ltd|Limited)\\b\\.?)*[\\s.]*$`, "i");

const ACCOUNT_MOVEMENT = /\b(?:debited|credited|spent|withdrawn|sent)\b/i;
const MASKED_ACCOUNT = /(?:a\/c|\bacc?t?\b|\baccount\b|\bcard\b)[^\d;]{0,20}[x*]+\d{3,4}/i;

/** Brokers confirm money the bank has already reported, e.g. "Rs 5000 added to your trading account". */
function isBrokerNotice(address, text) {
    const signature = text.trim().split(/[\n.]+|\s-\s*/).filter(Boolean).at(-1) || "";
    const aboutBroker = isInvestmentSender(address)
        || /\b(?:trading|demat|broking)\s+(?:account|a\/c)\b/i.test(text) && findInvestmentPlatform(text)
        || signature.length < 40 && findInvestmentPlatform(signature);
    return Boolean(aboutBroker) && !/\bdebited\b/i.test(text);
}

/** A message about a numbered bank account is a bank message, whatever the sender code looks like or company it mentions. */
function isFinancialCompany(address, text) {
    if (ACCOUNT_MOVEMENT.test(text) && MASKED_ACCOUNT.test(text)) return false;
    if (isBrokerNotice(address, text)) return true;
    if (COMPANY_SENDERS.some(sender => senderCode(address).startsWith(sender))) return true;
    return COMPANY_SIGNATURE.test(text) && !ACCOUNT_MOVEMENT.test(text);
}

/** Finds the bank named earliest in the text; on a tie the longest name wins. */
function findBankInText(text) {
    let best = null;
    for (const bank of BANKS) {
        for (const { alias, regex } of bank.pattern) {
            const index = text.search(regex);
            if (index < 0) continue;
            if (!best || index < best.index || (index === best.index && alias.length > best.length)) {
                best = { bank, index, length: alias.length };
            }
        }
    }
    return best && best.bank;
}

/** Reads the name of a bank that is not in the registry, e.g. "Vasai Vikas Sahakari Bank". */
function guessBankName(text) {
    const match = text.match(/\b((?:(?!Dear|Your|From|The|Net|Mobile|Customer|Any|With|Visit)[A-Z][A-Za-z&.-]+ ){1,4}Bank)\b/);
    return match ? match[1] : null;
}

function monogramBadge(name, color) {
    const words = name.replace(/\b(?:bank|of|india|payments|and)\b|&/gi, " ").trim().split(/\s+/);
    const letters = (words.length > 1 ? words.map(word => word[0]).join("") : words[0]).slice(0, 2).toUpperCase();
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="${color}"/><text x="50" y="67" text-anchor="middle" font-size="48" font-weight="700" fill="#fff">${escapeHTML(letters)}</text></svg>`;
}

const bankIconCache = new Map();

function getBankIcon(account) {
    const name = String(account || "");
    if (!bankIconCache.has(name)) bankIconCache.set(name, resolveBankIcon(name));
    return bankIconCache.get(name);
}

// Payment apps: [name to look for, logo file in assets/banks, or none to use the plain UPI icon]
const APP_LOGOS = [
    [/\b(?:google pay|gpay)\b/i, "googlepay.svg"],
    [/\bphonepe\b/i, "phonepe.svg"],
    [/\bpaytm\b/i, "paytm.svg"],
    [/\bsamsung (?:pay|wallet)\b/i, "samsungpay.svg"]
];

// Navy and maroon logos, which are brightened in the dark theme so they stay visible.
const DARK_INK_LOGOS = new Set(["axisbank.png", "csb.png", "equitasbank.png", "icicibank.png", "indusind.png", "rblbank.png", "tmb.png", "unionbankonline.png"]);

const logoImage = file => `<img class="bank-logo${DARK_INK_LOGOS.has(file) ? " dark-ink" : ""}" src="assets/banks/${file}" alt="" decoding="async">`;

function resolveBankIcon(name) {
    // Its own display name first: some, like "Capital SFB", never appear in messages.
    const bank = BANKS.find(item => name === item.name || name.startsWith(`${item.name} `)) || findBankInText(name);
    if (bank) return bank.logo ? logoImage(bank.logo.includes(".") ? bank.logo : `${bank.logo}.png`) : monogramBadge(bank.name, bank.color);
    const app = APP_LOGOS.find(([pattern]) => pattern.test(name));
    if (app) return logoImage(app[1]);
    if (/\b(?:upi|bhim|cred|super\.money|navi)\b/i.test(name)) return ACCOUNT_ICONS.upi;
    if (/\bcash\b/i.test(name)) return ACCOUNT_ICONS.cash;
    if (/\bcard\b/i.test(name)) return ACCOUNT_ICONS.card;
    const unknown = guessBankName(name);
    return unknown ? monogramBadge(unknown, "#5B6472") : ACCOUNT_ICONS.card;
}
