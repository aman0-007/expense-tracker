/* Turns a bank SMS or payment-app notification into a transaction, or null when it is not
   a completed payment. The message text itself is never stored, only a hash of it. */

const MessageParser = (() => {
    const NUMBER = String.raw`(\d[\d,]*(?:\.\d{1,2})?)`;
    const CURRENCY = String.raw`(?:rs[.:]{0,2}|inr:?|₹)`;

    // Anything that is not a completed payment.
    const REJECT = [
        // Secrets
        /\b(?:otp|one[\s-]*time\s*password|verification\s*code|secret\s*code|m-?pin|upi\s*pin|login\s*password)\b/i,
        /do\s+not\s+share/i,
        /security\s+alert/i,
        // Mandates and autopay set-up
        /\bmandate\s+(?:is\s+|has\s+been\s+)?(?:successfully\s+)?(?:set\s*up|created|registered|approved|requested?|active|rejected|revoked|cancelled)\b/i,
        /\b(?:set\s*up|create|register|approve)\s+(?:a\s+)?(?:upi\s+)?mandate\b/i,
        /\be-?mandate\b/i,
        /\bautopay\s+(?:for|request|scheduled|active|set)\b/i,
        // Not happened yet
        /\bscheduled\s+(?:on|for|to|autopay|payment)\b/i,
        /\b(?:auto\s*debit|standing\s+instruction)\s+scheduled\b/i,
        /\b(?:will|would|shall|to)\s+be\s+(?:auto[\s-]*)?(?:debited|deducted|charged|transferred|processed|credited)\b/i,
        /\bupcoming\b/i,
        // Reminders
        /\bsufficient\s+(?:balance|funds)\b/i,
        /\bmaintain\s+(?:minimum\s+)?balance\b/i,
        /\breminder\b/i,
        /\b(?:is|are|amount|payment|bill|total|min(?:imum)?)\s+due\b/i,
        /\bdue\s+(?:date|on|by|in)\b/i,
        /\blast\s+date\s+to\s+pay\b/i,
        /\bpay\s+(?:before|now|by)\b/i,
        /\bbill\s+(?:is\s+)?generated\b/i,
        /\bstatement\s+(?:is\s+)?(?:generated|ready|for)\b/i,
        // Money requests
        /\brequest(?:ed|ing|s)?\s+(?:for\s+)?(?:money|payment|rs\.?|inr|₹)/i,
        /\b(?:payment|collect|money)\s+request\b/i,
        // Marketing
        /\bpre-?approved\b/i,
        /\bapply\s+(?:now|today|online)\b/i,
        /\binstant\s+(?:personal\s+)?loan\b/i,
        /\b(?:credit\s+)?limit\s+(?:increase|enhance|upgrade)/i,
        /\bflat\s*(?:rs\.?|inr|₹|\d+\s*%)/i,
        /\b(?:up\s*to|upto)\s+(?:rs\.?|inr|₹|\d+\s*%)/i,
        /\b(?:win|earn|claim|avail|get)\s+(?:your\s+|a\s+|flat\s+|assured\s+|exciting\s+)?(?:rs\.?|inr|₹|\d+\s*%|cashback|rewards?|scratch|voucher|discount)/i,
        /\brate\s+your\b/i,
        /\bcomplete\s+(?:your\s+)?(?:profile|kyc)\b/i,
        // A credit-card bill payment reaching the card is a transfer, not income
        /\bpayment\b.{0,80}\b(?:received|credited)\b.{0,60}\bcredit\s*card\b/i
    ];
    const FAILED = /\b(?:failed|declined|unsuccessful|rejected|could\s+not\s+be\s+processed|not\s+processed|insufficient)\b/i;
    const MONEY_RETURNED = /\b(?:reversed|refunded|refund|credited\s+back)\b/i;

    // Contact and fraud notices such as "If not u? call ..." confuse the matching below.
    const DISCLAIMER = /(?:\bif\s+not\b|\bnot\s+(?:you|u|done\s+by)\b|\bif\s+cash\s+not\b|\bcall\s+(?:us\s+)?[\d+(]|\bcall-\d|\bsms\s+block\b|\bfwd\s+this\b|\bto\s+block\b).*$/i;
    const BALANCE = new RegExp(String.raw`(?:\b(?:avl|avbl|aval|avail|available|net|total|clear|current|updated|closing|remaining)\b\.?\s*)?\b(?:bal(?:ance)?|lmt|limit)\b\.?[^\d₹;]{0,30}?${CURRENCY}?\s*${NUMBER}`, "gi");

    const DEBIT = new RegExp(String.raw`\b(?:debited|spent|paid|deducted|withdrawn|purchase|charged|sent|trf\s+to|transferred\s+(?:to|from)|used\s+(?:at|for))\b|\bdr\b\.?\s*${CURRENCY}|${CURRENCY}\s*[\d,.]+\s*dr\b`, "i");
    const CREDIT = new RegExp(String.raw`\b(?:credited|deposited|received|refunded|refund\s+of|cashback\s+of|reversed|added\s+to)\b|\bcr\b\.?\s*${CURRENCY}|${CURRENCY}\s*[\d,.]+\s*cr\b`, "i");
    const GENERIC_PAYMENT = /\b(?:transaction|txn|payment|transfer)\s+(?:of|for)\b/i;

    const AMOUNT = [
        new RegExp(`${CURRENCY}\\s*${NUMBER}`, "i"),
        new RegExp(`${NUMBER}\\s*(?:₹|rs\\b|inr\\b)`, "i"),
        new RegExp(String.raw`\b(?:debited|credited|spent|paid|withdrawn|sent|received|deposited)\s+(?:for|by|of|with)?\s*${NUMBER}`, "i")
    ];

    const ACCOUNT = /(?:a\/c|\bacc?t?\b|\baccount\b|\bcard\b)\.?\s*(?:(?:no|number)\b\.?|ending\b|with\b|in\b|:|-|\s)*([\dx*.]*\d{3,4})(?!\d)/i;

    const MASKED_NUMBER = /(?<!\w)[x*]{2,}(\d{3,4})(?!\d)/i; // "HDFC Bank XX1234", with no word for account

    // Merchant extraction: the name runs until punctuation or one of these words.
    const NAME = String.raw`([a-z0-9][a-z0-9 .&'@_*/-]{1,48}?)`;
    const NAME_END = String.raw`(?=\s+(?:on|ref(?:no)?|txn|utr|rrn|imps|neft|via|using|from|by|for|thru|through|upi|avl|avbl|bal|dated|date|info|is|has|was|successful(?:ly)?|completed|into|in|at|and|val|transaction)\b|\s*[(;,!?:]|\.(?:\s|$)|\s+-|\s*$)`;
    const PAID = String.raw`(?:trf|transfer(?:red)?|sent|paid|debited|payment)`;
    const MERCHANT = {
        any: [
            String.raw`\bupi\/(?:dr|cr)\/\d{6,}\/${NAME}(?=[/.;]|$)`,
            String.raw`\bneft\s*cr-[a-z0-9]+-${NAME}${NAME_END}`,
            String.raw`\b(?:neft|imps|rtgs)-(?:[a-z]*\d[a-z0-9]*-)*${NAME}${NAME_END}`,
            String.raw`\bach\s*[dc]?\s*-\s*${NAME}(?=-|\.|;|\s*$)`,
            String.raw`\binfo:\s*upi(?:\/[^/\s]+)*\/${NAME}(?=[/.;]|\s|$)`,
            String.raw`\bupi\/(?:p2[am]\/)?\d{6,}\/${NAME}(?=[/.;]|$)`,
            String.raw`\bvpa\s+[\w.-]+@\w+\s*\(${NAME}\)`
        ],
        expense: [
            // Card messages: "on 15-Dec-26 on SWIGGY", a line of its own after the time, "@UPI_MYNTRA"
            String.raw`\bon\s+\d{1,2}[-/][a-z0-9]{2,3}[-/]\d{2,4}\s+(?:on|at)\s+${NAME}${NAME_END}`,
            String.raw`\d:\d{2}(?:\s*ist)?;\s*${NAME}(?=\s*(?:;|$))`,
            String.raw`\s@\s*(?:upi_)?${NAME}(?=\s+\d|\s*[.;]|\s*$)`,
            String.raw`\bwithdrawn\s+(?:at|from)\s+${NAME}${NAME_END}`,
            String.raw`;\s*${NAME}\s+credited\b`,
            String.raw`\b${PAID}\b(?:\s+(?:of|for|by))?(?:\s*${CURRENCY})?\s*[\d,.]*\s*(?:successfully\s+)?(?:to|for|at|towards)\s+(?:vpa\s+)?${NAME}${NAME_END}`,
            String.raw`\b(?:at|towards)\s+${NAME}${NAME_END}`,
            String.raw`\bto\s+(?:vpa\s+)?${NAME}${NAME_END}`,
            String.raw`\bfor\s+${NAME}${NAME_END}`
        ],
        income: [
            String.raw`\bby\s+sender\s+${NAME}${NAME_END}`,
            String.raw`\blinked\s+to\s+mobile\s+[\dx*]+-${NAME}${NAME_END}`,
            String.raw`\b(?:from|by)\s+(?:vpa\s+)?${NAME}${NAME_END}`
        ]
    };
    for (const type of Object.keys(MERCHANT)) {
        MERCHANT[type] = MERCHANT[type].map(source => new RegExp(source, "gi"));
    }

    // "to your A/c", "at 10:30", "from HDFC Bank A/C 1234" are not merchants.
    const NOT_A_MERCHANT = /^(?:your|ur|you|a\/c|ac\b|acct?|account|card|bank\s|the\b|rs\b|inr\b|upi\b|vpa$|mobile|block|\d[\d:/.,x* -]*$)|\ba\/c\b|\bcard\s+(?:ending|[x*\d])/i;
    const KEEP_UPPERCASE = new Set(["ATM", "UPI", "IRCTC", "KFC", "LIC", "HDFC", "SBI", "ICICI", "IDFC", "DTH", "BSNL", "PVR", "INOX", "AI", "NEFT", "IMPS", "BESCOM", "OYO", "BSE", "NSE"]);

    const PLATFORMS = [
        [/angel\s*one|ANGONE/i, "Angel One"], [/zerodha|ZERODH/i, "Zerodha"], [/groww/i, "Groww"], [/upstox/i, "Upstox"]
    ];

    function parseNumber(text) {
        return parseFloat(text.replaceAll(",", ""));
    }

    function clean(text) {
        return text.replace(/\s*[\r\n]+\s*/g, "; ").replace(/[ \t]+/g, " ").trim();
    }

    /** "We have received Rs 5000 towards your loan": a company confirming what the user paid, not income.
        The bank's own message about the payment is the one that counts. */
    function isCompanyReceipt(text) {
        if (/\b(?:in|into|to)\s+(?:your|ur)\b[^.;]{0,40}?(?:a\/c|\bacc?t?\b|\baccount\b)/i.test(text)) return false;
        const about = "(?:premium|emi|instal?lments?|policy|loan|folio|sip|subscription|recharge|bill|order|booking|dues)";
        return new RegExp(`\\b${about}\\b.{0,80}\\breceived\\b|\\breceived\\b.{0,60}\\b(?:towards|for|against)\\b.{0,40}\\b${about}\\b`, "i").test(text);
    }

    /** Whichever happens first in the sentence wins: "debited for Rs 240; SWIGGY credited" is an expense. */
    function detectType(text) {
        const debit = text.search(DEBIT);
        const credit = text.search(CREDIT);
        if (debit < 0 && credit < 0) return GENERIC_PAYMENT.test(text) ? "expense" : null;
        if (debit < 0) return "income";
        if (credit < 0) return "expense";
        return credit < debit ? "income" : "expense";
    }

    function extractAmount(text) {
        for (const pattern of AMOUNT) {
            const match = text.match(pattern);
            const amount = match ? parseNumber(match[1]) : 0;
            if (amount > 0) return amount;
        }
        return null;
    }

    function tidyName(name) {
        let result = name.replace(/^upi-?/i, "").replace(/^(?:m\/s\.?|the|mr\.?|mrs\.?|ms\.?)\s+/i, "");
        if (result.includes("@")) result = result.split("@")[0].replace(/[._-]+/g, " "); // UPI ID
        result = result.replace(/[*_/]+/g, " ").replace(/[\s.,;&'-]+$/, "").replace(/\s+/g, " ").trim();
        if (result.length < 4 || (result !== result.toUpperCase() && result !== result.toLowerCase())) return result;
        return result.split(" ").map(word => (
            KEEP_UPPERCASE.has(word.toUpperCase()) || /\d/.test(word)
                ? word.toUpperCase()
                : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )).join(" ");
    }

    function extractMerchant(text, type) {
        for (const pattern of [...MERCHANT.any, ...MERCHANT[type]]) {
            for (const match of text.matchAll(pattern)) {
                const candidate = match[1].trim();
                if (NOT_A_MERCHANT.test(candidate)) continue;
                const name = tidyName(candidate);
                if (name.length >= 2 && /[a-z]/i.test(name)) return name;
            }
        }
        return null;
    }

    const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

    /** Reads 12Sep26, 12-Sep-2026, 01/08/26 or 2026-08-01. */
    function extractDate(text) {
        const found = [];
        const add = (year, month, day) => {
            const fullYear = Number(year) < 100 ? 2000 + Number(year) : Number(year);
            const value = `${fullYear}-${pad2(Number(month))}-${pad2(Number(day))}`;
            if (isValidDateString(value)) found.push(value);
        };
        for (const [, day, month, year] of text.matchAll(/(?<!\d)(\d{1,2})[-/\s]?([a-z]{3})[a-z]*[-/\s,]*(\d{4}|\d{2})(?!\d)/gi)) {
            const index = MONTHS.indexOf(month.toLowerCase());
            if (index >= 0) add(year, index + 1, day);
        }
        for (const [, year, month, day] of text.matchAll(/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g)) add(year, month, day);
        for (const [, day, month, year] of text.matchAll(/(?<![\d-])(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/g)) add(year, month, day);
        return found[0] || null;
    }

    /** The message's own date wins, unless it is far from when the message arrived (misread or stale). */
    function resolveDate(text, receivedAt) {
        const received = toDateString(receivedAt);
        const stated = extractDate(text);
        if (!stated) return received;
        const age = daysBetween(stated, received);
        return age >= -1 && age <= 31 ? stated : received;
    }

    /** Fields shared by SMS and notifications; null when the text is not a completed payment. */
    function parseText(rawText, receivedAt) {
        const text = clean(rawText);
        if (REJECT.some(pattern => pattern.test(text)) || isCompanyReceipt(text)) return null;
        if (FAILED.test(text.replace(DISCLAIMER, "")) && !MONEY_RETURNED.test(text)) return null;

        const body = text.replace(DISCLAIMER, "").replace(BALANCE, " ");
        const type = detectType(body);
        const amount = extractAmount(body);
        if (!type || !amount) return null;

        const reference = text.match(/(?<!\d)\d{12}(?!\d)/); // UPI/IMPS reference number
        return {
            body, type, amount,
            merchant: extractMerchant(body, type),
            date: resolveDate(body, receivedAt),
            refNo: reference ? reference[0] : null
        };
    }

    function buildTransaction(parsed, source, account, receivedAt, rawText) {
        return {
            id: generateId(),
            type: parsed.type,
            amount: parsed.amount,
            merchant: parsed.merchant,
            category: categorize(parsed.type, parsed.merchant, parsed.body),
            date: parsed.date,
            time: toTimeString(receivedAt),
            account,
            note: "",
            source,
            refNo: parsed.refNo,
            messages: [{ source, hash: hashText(clean(rawText)), at: receivedAt.getTime() }],
            createdAt: receivedAt.toISOString()
        };
    }

    function fallbackMerchant({ type, body }, bankName) {
        if (type === "income") {
            if (/\bsalary\b/i.test(body)) return "Salary";
            if (/\bdividend\b/i.test(body)) return "Dividend";
            if (/\bcashback\b/i.test(body)) return "Cashback";
            if (/\brefund/i.test(body)) return "Refund";
            return `${bankName} Credit`;
        }
        if (/\batm\b|\bcash\b/i.test(body)) return "ATM Cash Withdrawal";
        if (INVESTMENT_PATTERN.test(body)) return "Investment";
        return `${bankName} Payment`;
    }

    /** @param sms {id, address, body, date, sentAt} */
    function parseSms(sms) {
        const address = String(sms?.address || "");
        if (!sms?.body) return null;
        if (/-P$/i.test(address)) return null; // promotional sender class
        if (/^\+?\d[\d\s-]{9,}$/.test(address)) return null; // a person, not a bank

        if (isFinancialCompany(address, sms.body)) return null;

        const receivedAt = new Date(Number(sms.sentAt) || Number(sms.date) || Date.now());
        const parsed = parseText(sms.body, receivedAt);
        if (!parsed) return null;

        const bank = findBankBySender(address) || findBankInText(sms.body);
        const bankName = bank?.name || guessBankName(sms.body) || "Bank";
        const digits = (parsed.body.match(ACCOUNT) || parsed.body.match(MASKED_NUMBER))?.[1].match(/\d{3,4}$/)?.[0];
        const account = digits ? `${bankName} X${digits}` : bankName === "Bank" ? "Bank Account" : bankName;

        const platform = PLATFORMS.find(([pattern]) => pattern.test(`${address} ${parsed.merchant || parsed.body}`));
        parsed.merchant = platform?.[1] || parsed.merchant || fallbackMerchant(parsed, bankName);

        const transaction = buildTransaction(parsed, "sms", account, receivedAt, sms.body);
        transaction.legacySmsIds = legacySmsIds(sms, parsed);
        return transaction;
    }

    /** Ids that versions before 2.0 stored, so messages they imported are recognised. */
    function legacySmsIds(sms, { amount, date }) {
        const received = new Date(Number(sms.date) || Date.now());
        const sender = String(sms.address || "").toUpperCase();
        const ids = [`${sender}_${amount}_${date}`, `${sender}_${amount}_${received.toISOString().slice(0, 10)}`];
        if (sms.id) ids.push(String(sms.id));
        return ids;
    }

    /** @param notification {packageName, title, text, date} */
    function parseNotification(notification) {
        const title = String(notification?.title || "").trim();
        const body = String(notification?.text || "").trim();
        const fullText = `${title}. ${body}`;
        const receivedAt = new Date(Number(notification?.date) || Date.now());
        const parsed = parseText(fullText, receivedAt);
        if (!parsed) return null;

        const account = PAYMENT_APPS[notification.packageName] || "Payment App";
        const titleIsName = title && !/\d|₹|\b(?:pay|wallet|gpay|phonepe|paytm|cred|bhim|payment|transaction|transfer|alert|bank|card|money|received|sent|paid|debited|credited|successful)\b/i.test(title);
        parsed.merchant = extractMerchant(body.replace(DISCLAIMER, ""), parsed.type)
            || (titleIsName ? tidyName(title) : null)
            || (parsed.type === "income" ? "Online Credit" : "UPI Payment");
        return buildTransaction(parsed, "notification", account, receivedAt, fullText);
    }

    return { parseSms, parseNotification };
})();
