/* Demo transactions for trying the app out. */

// [months ago, day, type, amount, merchant, category, time, account, note]
const SAMPLE_ROWS = [
    [0,1,"income",65000,"Monthly Salary","Salary","09:00","HDFC Bank","Monthly primary salary credit"],
    [0,2,"expense",4500,"Apartment Maintenance","Bills","10:15","HDFC Bank","Society maintenance & water utility"],
    [0,2,"expense",280,"Blue Tokai Coffee","Food","16:40","UPI - Google Pay","Cold brew & almond croissant"],
    [0,3,"expense",2450,"Nature's Basket","Groceries","18:30","ICICI Card","Fresh vegetables, olive oil & pantry items"],
    [0,3,"expense",380,"Uber Premier","Transport","20:10","UPI - Google Pay","Evening commute from client office"],
    [0,5,"expense",3199,"Amazon India","Shopping","14:20","ICICI Card","Wireless desk accessories & organizer"],
    [0,5,"expense",1850,"Adani Electricity","Bills","11:00","HDFC Bank","Power utility monthly bill payment"],
    [0,6,"expense",420,"Starbucks Coffee","Food","17:15","UPI - Google Pay","Caramel Macchiato & cookie"],
    [0,7,"expense",1850,"Social Offline","Food","21:30","ICICI Card","Team dinner & artisan drinks"],
    [0,8,"expense",2200,"Shell Petrol Station","Transport","08:45","ICICI Card","Vehicle fuel refill"],
    [0,9,"income",18500,"UI Consulting Client","Freelance","15:00","HDFC Bank","Freelance web design sprint completion"],
    [0,10,"expense",680,"Apollo Pharmacy","Health","12:10","UPI - Google Pay","Prescription vitamins & wellness essentials"],
    [0,11,"expense",580,"Swiggy Gourmet","Food","19:50","UPI - Google Pay","Sourdough artisan pizza delivery"],
    [0,11,"expense",500,"Metro Transit Card","Transport","09:30","UPI - Google Pay","Automated transit card top-up"],
    [0,12,"expense",1800,"Cult.fit Club","Health","07:30","ICICI Card","Monthly gym and yoga pass"],
    [0,12,"expense",848,"Netflix & Spotify","Bills","11:25","ICICI Card","Monthly entertainment subscriptions"],
    [0,13,"expense",2990,"Zara Retail","Shopping","16:15","ICICI Card","Casual cotton wear & linen shirt"],
    [0,13,"expense",320,"Theobroma Patisserie","Food","18:40","UPI - Google Pay","Walnut brownies & cappuccino"],
    [0,14,"expense",1480,"Blinkit Instant Delivery","Groceries","11:10","UPI - Google Pay","Fresh milk, berries, sourdough & eggs"],
    [0,14,"expense",240,"Uber Go","Transport","20:30","UPI - Google Pay","Evening city trip"],
    [0,15,"expense",450,"California Burrito","Food","13:20","UPI - Google Pay","Mexican rice bowl & guacamole"],
    [0,15,"expense",650,"Crossword Bookstore","Other","17:45","ICICI Card","Architecture & design paperback"],
    [1,1,"income",65000,"Monthly Salary","Salary","09:00","HDFC Bank","Previous month salary credit"],
    [1,5,"expense",4800,"Amazon Electronics Sale","Shopping","15:40","ICICI Card","Ergonomic keyboard & desk lamp"],
    [1,10,"expense",3200,"Blinkit Superstore","Groceries","11:20","UPI - Google Pay","Monthly pantry and kitchen restocking"],
    [1,16,"expense",2600,"Taj Gateway Bistro","Food","20:30","ICICI Card","Family celebration dinner"],
    [1,20,"expense",3500,"Automobile Service Center","Transport","14:00","HDFC Bank","Periodic vehicle inspection & wheel alignment"],
    [1,22,"expense",1199,"Airtel Xstream Fiber","Bills","10:30","HDFC Bank","High-speed home broadband plan"],
    [1,26,"expense",1500,"Care Dental Clinic","Health","16:00","ICICI Card","Annual dental routine checkup"],
    [1,29,"income",2400,"Mutual Fund Dividend","Investments","12:00","HDFC Bank","Quarterly portfolio investment dividend"]
];

function generateSampleTransactions() {
    const now = new Date();
    const today = toDateString(now);
    const stamp = now.toISOString();

    return SAMPLE_ROWS
        .map(([monthsAgo, day, type, amount, merchant, category, time, account, note], index) => ({
            id: `dummy-${index}`,
            type, amount, merchant, category, time, account, note,
            date: toDateString(new Date(now.getFullYear(), now.getMonth() - monthsAgo, day)),
            source: "dummy",
            createdAt: stamp,
            updatedAt: stamp
        }))
        .filter(transaction => transaction.date <= today);
}
