import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.js";

const app = loadApp();
const at = (date, time = "14:30") => Date.parse(`${date}T${time}:00+05:30`);
const sms = (address, body, date = "2026-12-15") => app.MessageParser.parseSms({ address, body, date: at(date) });

// [sender, message, received on, expected fields]
const PAYMENTS = [
    ["VK-SBIINB", "Dear UPI user A/C X3407 debited by 189.00 on date 12Sep26 trf to Reliance Retail Refno 625515721424 If not u? call-1800111109 for other services-18001234-SBI", "2026-09-12",
        { type: "expense", amount: 189, merchant: "Reliance Retail", category: "Shopping", date: "2026-09-12", account: "SBI X3407", refNo: "625515721424" }],
    ["VK-SBIINB", "Dear UPI user A/C X3407 debited by 11.00 on date 02Sep26 trf to Jio Prepaid Rech Refno 624534435350 If not u? call-1800111109 for other services-18001234-SBI", "2026-09-02",
        { amount: 11, merchant: "Jio Prepaid Rech", category: "Bills" }],
    ["VK-SBIINB", "Dear UPI user A/C X3407 debited by 330.00 on date 28Jun26 trf to GEETA CHAURASIYA Refno 117323581796 If not u? call-1800111109 for other services-18001234-SBI", "2026-06-28",
        { amount: 330, merchant: "Geeta Chaurasiya", category: "Food", date: "2026-06-28" }],
    ["VK-SBIINB", "Dear UPI user A/C X3407 debited by 226.00 on date 15Sep26 trf to NIMAI DAS AGENCY Refno 567264362586 If not u? call-1800111109 for other services-18001234-SBI", "2026-09-15",
        { amount: 226, merchant: "Nimai Das Agency", category: "Other" }],
    ["VK-SBIINB", "Dear UPI user A/C X3407 debited by 490.00 on date 06Sep26 trf to Indian Railways Refno 852117152496 If not u? call-1800111109 for other services-18001234-SBI", "2026-09-06",
        { amount: 490, merchant: "Indian Railways", category: "Transport" }],
    ["VK-SBIINB", "Dear Customer, Your a/c no. XXXXXXXX3407 is credited by Rs.37300.00 on 01-08-26 by a/c linked to mobile 7XXXXXX919-SELECT AI  (IMPS Ref# 621309006645)-SBI", "2026-08-01",
        { type: "income", amount: 37300, merchant: "Select AI", category: "Freelance", date: "2026-08-01", account: "SBI X3407" }],
    ["VK-SBIINB", "Dear SBI Customer, Rs.10000 withdrawn at HIB ATM HCB02801 from A/cX3407 on 26Jun26 Transaction Number 617719001821. Available Balance Rs.6247.30. If not withdrawn by you, forward this SMS to 7400165218 / call 1800111109 or 09449112211 to block your card. Call 18001234 if cash not received.", "2026-06-26",
        { type: "expense", amount: 10000, merchant: "Hib ATM HCB02801", category: "Cash", date: "2026-06-26", account: "SBI X3407" }],
    ["VM-HDFCBK", "Rs 640.00 debited from HDFC Bank A/C **8910 on 15-AUG-26 to SWIGGY. Info: UPI-349102. Avl Bal: Rs 42,310.00.", "2026-08-15",
        { amount: 640, merchant: "Swiggy", category: "Food", date: "2026-08-15", account: "HDFC Bank X8910" }],
    ["AD-ICICIB", "Your A/C XXXXXX1029 is debited with INR 299.00 on 12-Aug-26. Info: UPI/321456/NETFLIX. Avl Bal: INR 15,000.00", "2026-08-12",
        { amount: 299, merchant: "Netflix", category: "Entertainment", account: "ICICI Bank X1029" }],
    ["AD-ANGONE", "Dear Client, Rs. 5000.00 debited from Bank A/c for Angel One demat fund transfer on 10-Sep-26. UPI Ref 45678.", "2026-09-10",
        { amount: 5000, merchant: "Angel One", category: "Investments", date: "2026-09-10", account: "Bank Account" }],

    ["VM-HDFCBK-S", "Sent Rs.450.00\nFrom HDFC Bank A/C *1234\nTo SWIGGY\nOn 15/12/26\nRef 534912345678\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808", "2026-12-15",
        { type: "expense", amount: 450, merchant: "Swiggy", account: "HDFC Bank X1234", refNo: "534912345678" }],
    ["AX-ICICIT-S", "ICICI Bank Acct XX123 debited for Rs 240.00 on 15-Dec-26; UBER INDIA credited. UPI:534912345679. Call 18002662 for dispute.", "2026-12-15",
        { type: "expense", amount: 240, merchant: "Uber India", category: "Transport", account: "ICICI Bank X123" }],
    ["VM-AXISBK", "INR 1,250.00 debited\nA/c no. XX5678\n15-12-26, 19:20:11\nUPI/P2M/534912345680/BIGBASKET\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank", "2026-12-15",
        { amount: 1250, merchant: "Bigbasket", category: "Groceries", account: "Axis Bank X5678" }],
    ["VM-HDFCBK", "Rs 900 spent on HDFC Bank Card x1234 at DECATHLON via POS on 15-Dec-26. Avl Lmt: Rs 90,000", "2026-12-15",
        { amount: 900, merchant: "Decathlon", category: "Shopping", account: "HDFC Bank X1234" }],
    ["VM-HDFCBK", "INR 2000 credited to A/c X1234 on 15-Dec-26 from RAVI KUMAR. Current balance INR 9000", "2026-12-15",
        { type: "income", amount: 2000, merchant: "Ravi Kumar", category: "Other Income" }],
    ["VM-HDFCBK", "Rs.300 debited from A/c X1111 to Smart Point on 15-Dec-26", "2026-12-15",
        { amount: 300, merchant: "Smart Point", category: "Other" }],
    ["JD-KOTAKB", "Sent Rs.120.00 from Kotak Bank AC X4321 to paytmqr2810050501@paytm on 15-12-26.UPI Ref 534912345681. Not you, https://kotak.com/fraud", "2026-12-15",
        { amount: 120, account: "Kotak Bank X4321" }],
    ["BP-BOBTXN", "Rs.750 transferred from A/c ...9876 to:UPI/534912345682. Total Bal:Rs.12000.50CR. Avlbl Amt:Rs.12000.50(15-12-2026 10:11:12) - Bank of Baroda", "2026-12-15",
        { amount: 750, type: "expense", account: "Bank of Baroda X9876" }],
    ["VM-PNBSMS", "A/c XX2222 debited INR 500.00 Dt 15-12-26 10:10 thru UPI:534912345683.Bal INR 1500.00 Not u?Fwd this SMS to 9264092640 to block UPI.-PNB", "2026-12-15",
        { amount: 500, account: "PNB X2222" }],
    ["VM-CANBNK", "Rs.85.00 paid thru A/C XX3333 on 15-12-26 10:10:10 to CHAI POINT, UPI Ref 534912345684. If not done, SMS BLOCKUPI to 9901771222.-Canara Bank", "2026-12-15",
        { amount: 85, merchant: "Chai Point", category: "Food", account: "Canara Bank X3333" }],
    ["VK-SBICRD", "Rs.1,499.00 spent on your SBI Credit Card ending 7788 at AMAZON on 15/12/26. Trxn. not done by you? Report at https://sbicard.com", "2026-12-15",
        { amount: 1499, merchant: "Amazon", category: "Shopping", account: "SBI Card X7788" }],
    ["VM-IDFCFB", "Your A/C XXXXXXX4455 is debited by INR 99.00 on 15/12/26 10:15. New Bal :INR 5,000.00 -IDFC FIRST Bank", "2026-12-15",
        { amount: 99, account: "IDFC FIRST Bank X4455" }],
    ["VM-FEDBNK", "Rs 60.00 debited via UPI on 15-12-2026 10:20:30 to VPA rapido.rides@axl.Ref No 534912345685.Small txns?Use UPI Lite!-Federal Bank", "2026-12-15",
        { amount: 60, merchant: "Rapido Rides", category: "Transport", account: "Federal Bank" }],
    ["VM-INDUSB", "Your IndusInd Account 20XXXXX5566 has been credited for Rs. 55000.00 towards SALARY DEC 26", "2026-12-15",
        { type: "income", amount: 55000, category: "Salary", account: "IndusInd Bank X5566" }],
    // A bank that is not in the registry is still recorded under its own name.
    ["VM-VVSBLX", "Your a/c XX7777 is debited by Rs 400.00 on 15-12-26 to MEDPLUS. - Vasai Vikas Sahakari Bank", "2026-12-15",
        { amount: 400, merchant: "Medplus", category: "Health", account: "Vasai Vikas Sahakari Bank X7777" }]
];

for (const [address, body, date, expected] of PAYMENTS) {
    test(`payment: ${body.replace(/\s+/g, " ").slice(0, 70)}`, () => {
        const result = sms(address, body, date);
        assert.ok(result, "should be recognised");
        for (const [key, value] of Object.entries(expected)) assert.equal(result[key], value, key);
    });
}

const NOT_PAYMENTS = [
    ["VK-SBIINB", "Dear UPI User, UPI AutoPay for ANGEL ONE MUTUL FUND debit of Rs.200.00 is scheduled on .18/09/26, daf519@okicici. Please ensure sufficient balance in your account. -SBI"],
    ["VK-AXISBK", "UPI mandate set up for NAUKRI COM for INR 750.00. Not you? Call us on 18001035577 - Axis Bank"],
    ["VK-SBIINB", "Your OTP for SBI Net Banking is 584920. Do not share this OTP with anyone. Valid for 10 mins."],
    ["VM-AIRTEL", "Dear Customer, bill of Rs 1,450.00 for your Airtel postpaid is due on 22-Sep-26. Pay before due date to avoid late fee."],
    ["VM-HDFCBK", "Rs 5000 will be debited from A/c XX1234 on 20-Dec-26 for your SIP."],
    ["VM-HDFCBK", "Txn of Rs 700 at AMAZON on HDFC Bank Card x1234 declined due to insufficient balance."],
    ["VM-ICICIB", "Payment of Rs 12,000 has been received towards your ICICI Bank Credit Card XX9001 on 15-Dec-26."],
    ["VM-HDFCBK-P", "Rs 500 cashback credited on your first spend! Shop now."],
    ["VM-KOTAKB", "You are pre-approved for a loan of Rs 5,00,000. Money credited in minutes."],
    ["+919812345678", "bro I paid Rs 500 to the caterer"]
];

for (const [address, body] of NOT_PAYMENTS) {
    test(`ignored: ${body.slice(0, 70)}`, () => assert.equal(sms(address, body), null));
}

test("a reversed payment is income even though it mentions the failure", () => {
    const result = sms("VM-HDFCBK", "Rs 700.00 credited back to A/c XX1234 on 15-Dec-26 for failed UPI txn 534912345699.");
    assert.equal(result.type, "income");
});

const notify = (title, text, packageName = "com.phonepe.app") =>
    app.MessageParser.parseNotification({ packageName, title, text, date: at("2026-12-15") });

test("payment notifications", () => {
    const cases = [
        ["Samsung Pay", "Paid ₹189.00 to Reliance Retail via UPI", { type: "expense", amount: 189, merchant: "Reliance Retail" }],
        ["Samsung Wallet", "Transaction of ₹330.00 successful at GEETA CHAURASIYA", { amount: 330, merchant: "Geeta Chaurasiya", category: "Food" }],
        ["Card Charged", "Card ending with 3407 charged ₹490.00 at Indian Railways", { amount: 490, merchant: "Indian Railways", category: "Transport" }],
        ["Credit Alert", "Received ₹37,300.00 from SELECT AI into account", { type: "income", amount: 37300, merchant: "Select AI" }],
        ["Reliance Retail", "Paid ₹189.00", { merchant: "Reliance Retail" }]
    ];
    for (const [title, text, expected] of cases) {
        const result = notify(title, text);
        assert.ok(result, text);
        for (const [key, value] of Object.entries(expected)) assert.equal(result[key], value, `${text}: ${key}`);
    }
});

test("notifications that are not payments", () => {
    for (const [title, text] of [
        ["Flat ₹500 Cashback", "Claim your reward now on your next recharge!"],
        ["OTP Verification", "Your OTP is 492019 for payment of ₹189. Do not share."],
        ["Bill Reminder", "Your electricity bill of ₹1,200 is due in 3 days."],
        ["Diwali offer", "Shop for ₹999 and more today"],
        ["Ravi", "Ravi requested ₹200 from you"]
    ]) assert.equal(notify(title, text), null, text);
});

test("message text is never stored", () => {
    const body = "Rs 900 spent on HDFC Bank Card x1234 at DECATHLON via POS on 15-Dec-26";
    assert.ok(!JSON.stringify(sms("VM-HDFCBK", body)).includes("spent on"));
    assert.ok(!JSON.stringify(notify("PhonePe", "Paid ₹189.00 to Reliance Retail via UPI")).includes("Paid"));
});

test("every bank is found by each of its own sender codes and names", () => {
    for (const bank of app.BANKS) {
        for (const sender of bank.senders) assert.equal(app.findBankBySender(`VM-${sender}-S`)?.name, bank.name, sender);
        const icon = app.getBankIcon(`${bank.name} X1234`);
        const file = icon.match(/src="([^"]+)"/)?.[1];
        if (bank.logo) assert.ok(file?.includes(bank.logo) && fs.existsSync(new URL(`../${file}`, import.meta.url)), bank.name);
        else assert.ok(icon.includes(bank.color), bank.name);
        for (const { alias } of bank.pattern) {
            const result = sms("XX-UNKNWN", `Rs 10 debited from a/c XX1234 on 15-12-26. -${alias}`);
            assert.equal(result?.account, `${bank.name} X1234`, alias);
        }
    }
});

const MORE_FORMATS = [
    ["VM-UNIONB", "A/c *1234 Debited for Rs:150.00 on 15-12-2026 14:30:00 by Mob Bk ref no 534912345682 Avl Bal Rs:900.00.If not you, Call 1800222243 -Union Bank of India", { type: "expense", amount: 150, account: "Union Bank X1234" }],
    ["VM-HDFCBK", "UPDATE: INR 5,000.00 debited from HDFC Bank XX1234 on 15-DEC-26. Info: ACH D- SIP GROWW. Avl bal:INR 10,000.00", { amount: 5000, merchant: "Groww", category: "Investments", account: "HDFC Bank X1234" }],
    ["VM-HDFCBK", "Rs.500.00 deposited in HDFC Bank A/c XX1234 on 15-DEC-26 for NEFT Cr-SBIN000-RAVI KUMAR", { type: "income", merchant: "Ravi Kumar" }],
    ["VM-ICICIT", "INR 850.00 spent using ICICI Bank Card XX1234 on 15-Dec-26 on SWIGGY. Avl Limit: INR 50,000.00", { merchant: "Swiggy", category: "Food", account: "ICICI Bank X1234" }],
    ["VM-ICICIT", "ICICI Bank Account XX123 credited:Rs. 50,000.00 on 15-Dec-26. Info NEFT-ACME CORP. Available Balance is Rs. 60,000.00", { type: "income", amount: 50000, merchant: "Acme Corp" }],
    ["VM-AXISBK", "Spent INR 320\nAxis Bank Card no. XX1234\n15-12-26 14:30:00 IST\nBLINKIT\nAvl Limit: INR 40000", { amount: 320, merchant: "Blinkit", category: "Groceries" }],
    ["VM-YESBNK", "INR 640.00 spent on YES BANK Card X1234 @UPI_MYNTRA 15-12-2026 02:30:00 pm. Avl Lmt INR 9,000.00. SMS BLKCC 1234", { merchant: "Myntra", category: "Shopping" }],
    ["VM-CANBNK", "An amount of INR 1,000.00 has been credited to XXXX1234 on 15/12/2026 towards NEFT by Sender RAVI KUMAR, IFSC SBIN. - Canara Bank", { type: "income", merchant: "Ravi Kumar", account: "Canara Bank X1234" }],
    ["VM-AUBANK", "Debited INR 90.00 from A/c X1234 on 15-DEC-2026 Ref UPI/DR/534912345687/PHARMEASY. Bal INR 700.00. AU Bank", { merchant: "Pharmeasy", category: "Health" }],
    ["VM-IOBCHN", "Your a/c no. XXXXX1234 debited for Rs.80.00 on 15-12-26 and credited to a/c no. XX99 (UPI Ref no 534912345685) -IOB", { type: "expense", amount: 80, account: "Indian Overseas Bank X1234" }],
    ["VM-HDFCBK", "Rs 5000.00 debited from HDFC Bank A/c XX1234 on 15-DEC-26 to SBI Life Insurance", { type: "expense", amount: 5000, category: "Bills", account: "HDFC Bank X1234" }],
    ["JD-KOTAKB", "Received Rs.900.00 in your Kotak Bank AC X1234 from ravi for bill on 15-12-26.", { type: "income", amount: 900 }]
];
for (const [address, body, expected] of MORE_FORMATS) {
    test(`format: ${body.replace(/\s+/g, " ").slice(0, 70)}`, () => {
        const result = sms(address, body);
        assert.ok(result, "should be recognised");
        for (const [key, value] of Object.entries(expected)) assert.equal(result[key], value, key);
    });
}

test("a bank message is never dropped because its sender code looks like a company's", () => {
    assert.equal(sms("VM-ICICID", "ICICI Bank Acct XX123 debited for Rs 240.00 on 15-Dec-26; UBER INDIA credited.").amount, 240);
});

test("confirmations from insurers, funds, lenders and shops are not income", () => {
    for (const [address, body] of [
        ["VM-ICICIP", "Your premium of Rs 5000 has been received for policy 12345678. ICICI Prudential"],
        ["VM-SBILIF", "Rs 5000 credited towards your policy 123. SBI Life"],
        ["VM-HDFCMF", "Your SIP of Rs 2000 in folio 123 has been processed. HDFC Mutual Fund"],
        ["VM-XXXXXX", "Payment of Rs 2000 received for folio 123/45. Regards, Axis Mutual Fund"],
        ["VM-BAJAJF", "We have received your payment of Rs 3200 towards EMI of loan 4455. Bajaj Finance"],
        ["VM-AIRTEL", "Payment of Rs 499 received for your Airtel bill. Thank you."],
        ["VM-PNBHFL", "Rs 21000 received towards your home loan. PNB Housing"]
    ]) assert.equal(sms(address, body), null, body);
});

test("money sent to brokers, funds and deposits is an investment", () => {
    for (const [body, merchant] of [
        ["A/C X3407 debited by 5000.0 on date 15Dec26 trf to ANGEL ONE LTD Refno 634912345678 -SBI", "Angel One"],
        ["ICICI Bank Acct XX123 debited for Rs 500.00 on 15-Dec-26; DHAN credited. UPI:634912345680.", "Dhan"],
        ["ICICI Bank Acct XX123 debited for Rs 3000.00 on 15-Dec-26; INDMONEY credited. UPI:634912345681.", "INDmoney"],
        ["INR 1500.00 debited A/c no. XX1234 15-12-26 14:30:00 UPI/P2M/634912345682/MOTILAL OSWAL FIN", "Motilal Oswal"],
        ["Your A/C X3407 debited by Rs 500 on 15Dec26 for NACH towards SBI MF", null],
        ["Rs.10000 debited from a/c XX1234 on 15-DEC-26 for Fixed Deposit booking", null]
    ]) {
        const result = sms("VK-SBIINB", body);
        assert.equal(result.type, "expense", body);
        assert.equal(result.category, "Investments", body);
        if (merchant) assert.equal(result.merchant, merchant);
    }
    assert.equal(sms("VM-HDFCBK", "Rs 236 debited from A/c XX1234 on 15-12-26 towards Debit Card AMC").category, "Other");
});

test("a broker confirming added funds or a payout is not income; the bank's message is", () => {
    assert.equal(sms("VM-ANGONE", "Dear Client, Rs. 5000.00 has been added to your Angel One trading account on 15-Dec-26."), null);
    assert.equal(sms("VM-ZERODH", "Funds of Rs 2000 credited to your Zerodha account."), null);
    const payout = sms("VM-HDFCBK", "Rs 3000.00 credited to HDFC Bank A/c XX1234 on 15-12-26 by NEFT Cr-ICIC000-ZERODHA BROKING LTD");
    assert.equal(payout.type, "income");
    assert.equal(payout.category, "Investments");
});
