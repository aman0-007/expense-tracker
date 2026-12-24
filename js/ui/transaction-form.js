/* The add/edit sheet. */

const TransactionForm = (() => {
    const COPY = {
        expense: { badge: "Money out", label: "Paid to", placeholder: "e.g. Swiggy, Amazon, Groceries" },
        income: { badge: "Money in", label: "Received from", placeholder: "e.g. Employer, client, dividend" }
    };
    const SUGGESTIONS = {
        expense: [
            ["Groceries", "Groceries"], ["Swiggy", "Food"], ["Amazon", "Shopping"], ["Uber", "Transport"],
            ["Electricity bill", "Bills"], ["Pharmacy", "Health"], ["Movies", "Entertainment"], ["Mutual fund SIP", "Investments"]
        ],
        income: [
            ["Monthly salary", "Salary"], ["Freelance project", "Freelance"], ["Business revenue", "Business"],
            ["Rental income", "Rental"], ["Cashback", "Refund & Cashback"], ["Dividend", "Investments"]
        ]
    };
    const COMMON_ACCOUNTS = ["UPI", "Cash", "Credit Card", "HDFC Bank", "SBI", "ICICI Bank", "Axis Bank", "Kotak Bank", "Bank of Baroda", "PNB"];

    const field = name => document.getElementById(`${name}Input`);
    let editing = null;
    let type = "expense";
    let category = "";
    let tripChosen = false; // until the user picks one, the trip follows the date and category
    let saving = false;

    const chip = (value, label, iconMarkup = "") =>
        `<button type="button" class="chip" data-value="${escapeHTML(value)}">${iconMarkup}<span>${escapeHTML(label)}</span></button>`;

    function selectCategory(name) {
        category = name;
        markActive(document.querySelectorAll("#categoryChips .chip"), item => sameName(item.dataset.value, name));
        showTrip();
    }

    function showTrip() {
        const draft = {
            trip: editing?.trip, type, category, merchant: field("merchant").value,
            date: field("date").value, transfer: field("transfer").checked
        };
        document.getElementById("tripField").hidden = !AppState.trips.length || !isEarnedOrSpent(draft);
        if (tripChosen) return;
        field("trip").value = Trips.tripOf(draft)?.id || Trips.NOT_ON_A_TRIP;
    }

    function renderTrips() {
        tripChosen = false;
        field("trip").innerHTML = `<option value="${Trips.NOT_ON_A_TRIP}">Not part of a trip</option>`
            + AppState.trips.map(trip => `<option value="${escapeHTML(trip.id)}">${escapeHTML(trip.name)} · ${formatPeriod(trip)}</option>`).join("");
    }

    function selectAccount(name) {
        markActive(document.querySelectorAll("#accountChips .chip"), item => sameName(item.dataset.value, name));
    }

    function renderCategories() {
        const names = categoriesForType(type).map(item => item.name);
        // An imported or deleted category stays available while editing, instead of silently changing.
        if (editing?.type === type && !names.some(name => sameName(name, editing.category))) names.unshift(editing.category);
        document.getElementById("categoryChips").innerHTML = names.map(name => chip(name, name, getCategoryIcon(name))).join("");
        selectCategory(names.find(name => sameName(name, category)) || names[0]);
    }

    /** The user's own accounts first, most used leading, then common ones. */
    function renderAccounts() {
        const uses = new Map();
        for (const { account, source } of AppState.transactions.slice(0, 300)) {
            if (account && source !== "dummy") uses.set(account, (uses.get(account) || 0) + 1);
        }
        const own = [...uses].sort((a, b) => b[1] - a[1]).map(([name]) => name).slice(0, 5);
        const names = [...own, ...COMMON_ACCOUNTS.filter(name => !own.some(item => sameName(item, name)))];
        document.getElementById("accountChips").innerHTML = names.map(name => chip(name, name, getBankIcon(name))).join("");
        return own[0];
    }

    function setType(next) {
        type = next;
        const copy = COPY[type];
        const noun = type === "income" ? "income" : "expense";
        document.getElementById("transactionForm").dataset.type = type;
        document.getElementById("modalTypeBadge").dataset.type = type;
        setText("modalTypeBadge", copy.badge);
        setText("modalTitle", `${editing ? "Edit" : "Add"} ${noun}`);
        setText("merchantLabel", copy.label);
        field("merchant").placeholder = copy.placeholder;
        setText("saveTransactionBtn", `${editing ? "Update" : "Save"} ${noun}`);
        markActive(document.querySelectorAll(".type-button"), button => button.dataset.type === type);
        document.getElementById("merchantChips").innerHTML = SUGGESTIONS[type].map(([name]) => chip(name, name)).join("");
        renderCategories();
    }

    function open(initialType, transaction = null) {
        editing = transaction;
        category = transaction?.category || (initialType === "income" ? "Salary" : "Food");
        const usualAccount = renderAccounts();
        renderTrips();
        setType(initialType);

        field("amount").value = transaction?.amount ?? "";
        field("merchant").value = transaction?.merchant ?? "";
        field("account").value = transaction ? transaction.account : usualAccount || "UPI";
        field("date").value = transaction?.date ?? todayString();
        field("time").value = transaction ? transaction.time : toTimeString(new Date());
        field("note").value = transaction?.note ?? "";
        field("transfer").checked = Boolean(transaction?.transfer);
        selectAccount(field("account").value);
        showTrip();
        Modal.open("transactionModal");
    }

    async function submit(event) {
        event.preventDefault();
        const amount = Math.round(Number(field("amount").value) * 100) / 100;
        if (!(amount > 0)) return showToast("Enter a valid amount");
        if (saving) return; // a double tap must not create two transactions
        saving = true;
        try {
            const transaction = {
                source: "manual",
                createdAt: new Date().toISOString(),
                ...editing,
                id: editing?.id || generateId(),
                type, amount, category,
                merchant: field("merchant").value.trim() || category,
                account: field("account").value.trim(),
                date: field("date").value || todayString(),
                time: field("time").value,
                note: field("note").value.trim()
            };
            if (tripChosen) transaction.trip = field("trip").value;
            const isTransfer = field("transfer").checked;
            const changes = isTransfer === Boolean(editing?.transfer) ? [transaction] : Transfers.setByHand(transaction, isTransfer);
            await Transactions.save(changes);
            const learned = editing && await CategoryMemory.learn(editing, changes[0]);
            Modal.close("transactionModal");
            if (changes.length > 1) showToast(isTransfer ? "Both sides marked as your own transfer" : "Both sides are counted again");
            else if (learned) showToast(`${transaction.merchant} will be ${category} from now on`);
            else showToast(editing ? "Transaction updated" : "Transaction saved");
        } catch (error) {
            console.error("Saving failed:", error);
            showToast("Could not save. Please try again.");
        } finally {
            saving = false;
        }
    }

    function onChip(containerId, handler) {
        document.getElementById(containerId).addEventListener("click", event => {
            const target = event.target.closest(".chip");
            if (target) handler(target.dataset.value);
        });
    }

    function init() {
        document.querySelectorAll("[data-add]").forEach(button => {
            button.addEventListener("click", () => open(button.dataset.add));
        });
        document.querySelectorAll(".type-button").forEach(button => {
            button.addEventListener("click", () => setType(button.dataset.type));
        });
        document.querySelectorAll("[data-amount]").forEach(button => button.addEventListener("click", () => {
            field("amount").value = (Number(field("amount").value) || 0) + Number(button.dataset.amount);
        }));
        document.getElementById("clearAmountBtn").addEventListener("click", () => {
            field("amount").value = "";
            field("amount").focus();
        });

        onChip("categoryChips", selectCategory);
        onChip("accountChips", name => {
            field("account").value = name;
            selectAccount(name);
        });
        onChip("merchantChips", name => {
            field("merchant").value = name;
            selectCategory(SUGGESTIONS[type].find(([label]) => label === name)[1]);
        });
        field("trip").addEventListener("change", () => { tripChosen = true; });
        field("date").addEventListener("change", showTrip);
        field("transfer").addEventListener("change", showTrip);
        field("account").addEventListener("input", event => selectAccount(event.target.value));
        document.getElementById("accountOptions").innerHTML =
            BANKS.map(bank => `<option value="${escapeHTML(bank.name)}"></option>`).join("");
        document.getElementById("transactionForm").addEventListener("submit", submit);
    }

    return { init, open };
})();
