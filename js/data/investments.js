/* Brokers, investment apps and fund houses. To add one, add a row; the category, the name shown
   and the handling of its own messages all read from here. */

// [display name, how it appears in messages, SMS sender codes]
const INVESTMENT_PLATFORMS = [
    ["Angel One", /angel\s*(?:one|broking)/i, ["ANGONE", "ANGELO", "ANGELB"]],
    ["Zerodha", /zerodha/i, ["ZERODH", "ZRODHA"]],
    ["Groww", /groww|nextbillion/i, ["GROWW"]],
    ["Upstox", /upstox|rksv/i, ["UPSTOX", "UPSTOK"]],
    ["Dhan", /\bdhan\b|raise\s+(?:financial|securities)|moneylicious/i, ["DHANHQ"]],
    ["INDmoney", /ind\s*money|indstocks/i, ["INDMNY", "INDMON"]],
    ["5paisa", /5\s*paisa/i, ["FIVEPS", "5PAISA"]],
    ["Fyers", /fyers/i, ["FYERSS"]],
    ["Motilal Oswal", /motilal\s+oswal/i, ["MOTILA", "MOFSLL"]],
    ["ICICI Direct", /icici\s*(?:direct|sec(?:urities)?)\b/i, ["ICICID", "ISECLD"]],
    ["HDFC Securities", /hdfc\s*(?:sec(?:urities)?|sky)\b/i, ["HDFCSE", "HDFCSC"]],
    ["Kotak Securities", /kotak\s*(?:sec(?:urities)?|neo)\b/i, ["KOTAKS"]],
    ["Axis Direct", /axis\s*(?:direct|securities)/i, ["AXISDR"]],
    ["SBI Securities", /sbi\s*(?:securities|cap\s*sec)/i, ["SBISEC", "SBICAP"]],
    ["Sharekhan", /sharekhan/i, ["SHRKHN"]],
    ["Paytm Money", /paytm\s*money/i, ["PYTMMN"]],
    ["ET Money", /et\s*money\b/i, ["ETMONY"]],
    ["Kuvera", /kuvera|arevuk/i, ["KUVERA"]],
    ["Smallcase", /smallcase/i, ["SMLCSE"]],
    ["m.Stock", /\bm[.\s]?stock\b|mirae\s+asset\s+capital/i, ["MSTOCK"]],
    ["Geojit", /geojit/i, ["GEOJIT"]],
    ["IIFL Securities", /iifl\s*(?:sec|cap)|india\s*infoline/i, ["IIFLSE"]],
    ["Nuvama", /nuvama/i, ["NUVAMA"]],
    ["Alice Blue", /alice\s*blue/i, ["ALICEB"]],
    ["CoinDCX", /coindcx/i, ["CNDCXX"]],
    ["CoinSwitch", /coinswitch/i, ["CNSWCH"]],
    ["Mudrex", /mudrex/i, ["MUDREX"]]
].map(([name, pattern, senders]) => ({ name, pattern, senders }));

const INVESTMENT_CATEGORY = "Investments";
const INVESTMENT_EARNINGS = /\b(?:dividend|interest)\b/i;

/** Finds the platform a payment went to or came from. */
function findInvestmentPlatform(text) {
    return INVESTMENT_PLATFORMS.find(platform => platform.pattern.test(text)) || null;
}

function isInvestmentSender(address) {
    const code = senderCode(address);
    return INVESTMENT_PLATFORMS.some(platform => platform.senders.some(sender => code.startsWith(sender)));
}
