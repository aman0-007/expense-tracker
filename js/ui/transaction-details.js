const TransactionDetails = (() => {
    let current = null;

    function open(id) {
        current = Transactions.find(id);
        if (!current) return;
        const isIncome = current.type === "income";

        setText("detailsMerchant", current.merchant);
        setText("detailsAmount", `${isIncome ? "+" : "−"}${formatCurrency(current.amount)}`);
        setText("detailsType", isIncome ? "Income" : "Expense");
        document.getElementById("detailsHero").dataset.type = current.type;
        setText("detailsCategory", current.category);
        setText("detailsDate", formatDate(current.date));
        setText("detailsTime", current.time || "—");
        setText("detailsNote", current.note || "—");
        setText("detailsSource", SOURCE_LABELS[current.source]);
        setText("detailsRef", current.refNo || "");
        document.getElementById("detailsRefRow").hidden = !current.refNo;
        document.getElementById("detailsAccount").innerHTML = current.account
            ? `<span class="details-account-chip">${getBankIcon(current.account)}<span>${escapeHTML(current.account)}</span></span>`
            : "—";
        Modal.open("detailsModal");
    }

    async function remove() {
        const transaction = current;
        const confirmed = await confirmAction({
            title: "Delete transaction?",
            message: `${transaction.merchant} · ${formatCurrency(transaction.amount)} will be removed.`,
            confirmLabel: "Delete"
        });
        if (!confirmed) return;
        await Transactions.remove([transaction]);
        Modal.close("detailsModal");
        showToast("Transaction deleted");
    }

    function init() {
        document.addEventListener("click", event => {
            const row = event.target.closest("[data-transaction-id]");
            if (row) open(row.dataset.transactionId);
        });
        document.getElementById("editTransactionBtn").addEventListener("click", () => {
            Modal.close("detailsModal");
            TransactionForm.open(current.type, current);
        });
        document.getElementById("deleteTransactionBtn").addEventListener("click", remove);
    }

    return { init };
})();
