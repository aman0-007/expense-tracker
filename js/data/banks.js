/* Banks, cards, wallets and payment apps the tracker recognises.
   To add a bank, add one row to BANKS - parsing, icons and the account picker all read from here. */

// [display name, brand colour, SMS sender codes, names used in message text, logo key]
// Names in capitals are matched case-sensitively, so "BOB" the bank is not "Bob" the friend.
const BANKS = [
    // Cards first: their sender codes and names overlap with the parent bank's.
    ["SBI Card", "#0082C8", ["SBICRD", "SBICARD"], ["SBI Card", "SBI Credit Card"], "sbi"],
    ["BOBCARD", "#F15A29", ["BOBCRD", "BOBCARD"], ["BOBCARD"], "bob"],
    ["American Express", "#016FD0", ["AMEXIN", "AMEX"], ["American Express", "AMEX"]],
    ["OneCard", "#1C1C1C", ["ONECRD", "ONECARD"], ["OneCard"]],

    // Public sector
    ["SBI", "#0082C8", ["SBI"], ["State Bank of India", "SBI"], "sbi"],
    ["Bank of Baroda", "#F15A29", ["BOBTXN", "BOBSMS", "BOBBNK", "BARODA"], ["Bank of Baroda", "BOB"], "bob"],
    ["PNB", "#A20E37", ["PNB", "PUNBNK"], ["Punjab National Bank", "PNB"]],
    ["Canara Bank", "#0091D5", ["CANBNK", "CNRBNK", "CANARA"], ["Canara Bank"]],
    ["Union Bank", "#D71920", ["UNIONB", "UBOI", "UBIBNK"], ["Union Bank of India", "Union Bank"]],
    ["Bank of India", "#1F5FA8", ["BOIIND", "BOIBNK"], ["Bank of India", "BOI"]],
    ["Indian Overseas Bank", "#1C3F94", ["IOBCHN", "IOBBNK"], ["Indian Overseas Bank", "IOB"]],
    ["Indian Bank", "#1D4F91", ["INDBNK", "INDIANBK", "ALLBNK"], ["Indian Bank"]],
    ["Central Bank of India", "#0A4DA2", ["CENTBK", "CBOI"], ["Central Bank of India", "Central Bank"]],
    ["UCO Bank", "#0066B3", ["UCOBNK", "UCOBK"], ["UCO Bank"]],
    ["Bank of Maharashtra", "#0072BC", ["MAHABK", "BOMBNK"], ["Bank of Maharashtra"]],
    ["Punjab & Sind Bank", "#006B3F", ["PSBANK", "PSBBNK"], ["Punjab & Sind Bank", "Punjab and Sind Bank"]],

    // Private sector
    ["HDFC Bank", "#004C8F", ["HDFC"], ["HDFC Bank", "HDFC"], "hdfc"],
    ["ICICI Bank", "#9B1C22", ["ICICI"], ["ICICI Bank", "ICICI"], "icici"],
    ["Axis Bank", "#97144D", ["AXISBK", "AXISBNK", "AXISCR"], ["Axis Bank"], "axis"],
    ["Kotak Bank", "#ED1C24", ["KOTAK"], ["Kotak Mahindra Bank", "Kotak Bank", "Kotak"], "kotak"],
    ["IndusInd Bank", "#8B1D2C", ["INDUSB", "INDUSIND"], ["IndusInd Bank", "IndusInd"]],
    ["IDFC FIRST Bank", "#9D1D27", ["IDFC"], ["IDFC FIRST Bank", "IDFC FIRST", "IDFC"]],
    ["IDBI Bank", "#00836C", ["IDBI"], ["IDBI Bank", "IDBI"]],
    ["Yes Bank", "#0C5CAB", ["YESBNK", "YESBK", "YESBANK"], ["YES BANK", "Yes Bank"]],
    ["Federal Bank", "#004B8D", ["FEDBNK", "FEDSMS", "FEDBK", "FEDFIB", "FEDERAL"], ["Federal Bank"]],
    ["RBL Bank", "#21409A", ["RBLBNK", "RBLCRD", "RBLBANK"], ["RBL Bank", "RBL"]],
    ["Bandhan Bank", "#D8262F", ["BDNSMS", "BANDHN", "BANDHAN"], ["Bandhan Bank"]],
    ["South Indian Bank", "#C4161C", ["SIBSMS", "SIBBNK", "SIBLTD"], ["South Indian Bank"]],
    ["Karnataka Bank", "#6A2C91", ["KBLBNK", "KTKBNK", "KARBNK"], ["Karnataka Bank"]],
    ["Karur Vysya Bank", "#00843D", ["KVBANK", "KVBSMS"], ["Karur Vysya Bank", "KVB"]],
    ["City Union Bank", "#003DA5", ["CUBANK", "CUBLTD"], ["City Union Bank", "CUB"]],
    ["Tamilnad Mercantile Bank", "#00508F", ["TMBANK", "TMBSMS"], ["Tamilnad Mercantile Bank", "TMB"]],
    ["DCB Bank", "#1B3F94", ["DCBANK", "DCBBNK"], ["DCB Bank"]],
    ["J&K Bank", "#00693E", ["JKBANK", "JKBSMS"], ["Jammu & Kashmir Bank", "Jammu and Kashmir Bank", "J&K Bank", "JK Bank"]],
    ["CSB Bank", "#E31E24", ["CSBBNK", "CSBANK"], ["CSB Bank", "Catholic Syrian Bank"]],
    ["Dhanlaxmi Bank", "#A6192E", ["DHANBK", "DHNLXM"], ["Dhanlaxmi Bank"]],
    ["Nainital Bank", "#00529B", ["NTLBNK", "NAINTL"], ["Nainital Bank"]],

    // Small finance banks
    ["AU Bank", "#F58220", ["AUBANK", "AUSFB", "AUBSMS"], ["AU Small Finance Bank", "AU Bank"]],
    ["Equitas Bank", "#F9A01B", ["EQUTAS", "EQTSFB", "EQUITAS"], ["Equitas Small Finance Bank", "Equitas"]],
    ["Ujjivan Bank", "#00A19A", ["UJJIVN", "UJJSFB", "UJJIVAN"], ["Ujjivan Small Finance Bank", "Ujjivan"]],
    ["Jana Bank", "#E4002B", ["JANABK", "JANABNK", "JANASFB"], ["Jana Small Finance Bank", "Jana Bank"]],
    ["ESAF Bank", "#0066B3", ["ESAF"], ["ESAF Small Finance Bank", "ESAF"]],
    ["Suryoday Bank", "#F26522", ["SURYDY", "SURYODAY"], ["Suryoday Small Finance Bank", "Suryoday"]],
    ["Utkarsh Bank", "#C8102E", ["UTKSFB", "UTKRSH", "UTKARSH"], ["Utkarsh Small Finance Bank", "Utkarsh"]],
    ["Capital SFB", "#00539F", ["CAPSFB", "CAPBNK"], ["Capital Small Finance Bank"]],
    ["Shivalik Bank", "#5B2D8E", ["SHIVBK", "SHIVALIK"], ["Shivalik Small Finance Bank"]],
    ["Unity Bank", "#3F2A8C", ["UNITYB", "UNTYBK", "UNITYSFB"], ["Unity Small Finance Bank", "Unity Bank"]],
    ["slice", "#6B2FD9", ["SLICEB", "SLICEIT", "NESFB"], ["slice small finance bank", "North East Small Finance Bank"]],

    // Payments banks
    ["Airtel Payments Bank", "#E40000", ["AIRBNK", "AIRTELPB"], ["Airtel Payments Bank"]],
    ["Paytm Bank", "#00B9F1", ["PAYTM", "PYTM"], ["Paytm Payments Bank", "Paytm Bank"]],
    ["India Post Payments Bank", "#C8202F", ["IPBMSG", "IPPB"], ["India Post Payments Bank", "IPPB"]],
    ["Fino Bank", "#5D2E8C", ["FINOBK", "FINOPB"], ["Fino Payments Bank", "Fino Bank"]],
    ["Jio Payments Bank", "#0F3CC9", ["JIOPBS", "JIOBNK"], ["Jio Payments Bank"]],
    ["NSDL Payments Bank", "#C8102E", ["NSDLPB"], ["NSDL Payments Bank"]],

    // Foreign banks
    ["HSBC", "#DB0011", ["HSBC"], ["HSBC"]],
    ["Standard Chartered", "#0473EA", ["SCBANK", "SCBNK", "STANCH"], ["Standard Chartered"]],
    ["Citibank", "#003B70", ["CITIBK", "CITIBN", "CITIBANK"], ["Citibank", "Citi Bank"]],
    ["DBS Bank", "#E60000", ["DBSBNK", "DBSBANK", "DIGIBK"], ["DBS Bank", "digibank"]],
    ["Deutsche Bank", "#0018A8", ["DEUTBK", "DEUTSC"], ["Deutsche Bank"]],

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
    ["Kerala Gramin Bank", "#00843D", ["KGBANK", "KGBBNK"], ["Kerala Gramin Bank"]],
    ["Karnataka Gramin Bank", "#6A2C91", ["KRGBNK"], ["Karnataka Gramin Bank", "Karnataka Vikas Grameena Bank"]],
    ["Baroda UP Bank", "#F15A29", ["BUPBNK"], ["Baroda UP Bank", "Baroda U.P. Bank"]]
].map(([name, color, senders, aliases, logo]) => ({
    name, color, senders, logo,
    // Longest first so "SBI Card" wins over "SBI".
    pattern: aliases.map(alias => ({
        alias,
        regex: new RegExp(`(?<![A-Za-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, alias === alias.toUpperCase() ? "" : "i")
    }))
}));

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

function resolveBankIcon(name) {
    const bank = findBankInText(name);
    if (bank) return bank.logo ? BANK_LOGOS[bank.logo] : monogramBadge(bank.name, bank.color);
    if (/\b(?:upi|google pay|gpay|phonepe|paytm|bhim|cred|super\.money|navi)\b/i.test(name)) return BANK_LOGOS.upi;
    if (/\bcash\b/i.test(name)) return BANK_LOGOS.cash;
    return BANK_LOGOS.card;
}
