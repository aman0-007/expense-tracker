/* Money moved between the user's own accounts. It is kept in the history but is neither income nor spending. */

/** What a transaction means for the totals: "income", "expense" or "transfer". */
function flowOf(transaction) {
    return transaction.transfer ? "transfer" : transaction.type;
}

const Transfers = (() => {
    const WITHOUT_REFERENCE_MS = 10 * 60 * 1000;
    const BY_HAND_MS = 24 * 60 * 60 * 1000;

    const occurredAt = item => Date.parse(item.createdAt) || 0;
    const gap = (a, b) => Math.abs(occurredAt(a) - occurredAt(b));

    /** Banks print three or four digits of the same number, so only the last three are compared. */
    function splitAccount(account) {
        const [, bank, digits] = account.match(/^(.*?)(?: X\d*(\d{3}))?$/);
        return { bank, digits };
    }

    function areDifferentAccounts(a, b) {
        if (!a.account || !b.account) return false;
        const first = splitAccount(a.account);
        const second = splitAccount(b.account);
        if (first.bank !== second.bank) return true;
        return Boolean(first.digits && second.digits && first.digits !== second.digits);
    }

    /** Two bank messages about one transfer share a reference number. Without one on both sides,
        the timing must be close and neither side may be a known kind of income or shop. */
    function belongTogether(expense, income) {
        if (!areDifferentAccounts(expense, income)) return false;
        if (expense.refNo && income.refNo) return expense.refNo === income.refNo;
        return gap(expense, income) <= WITHOUT_REFERENCE_MS
            && expense.category === DEFAULT_CATEGORY_FOR.expense
            && income.category === DEFAULT_CATEGORY_FOR.income;
    }

    function pair(a, b) {
        a.transfer = b.transfer = true;
        a.transferPair = b.id;
        b.transferPair = a.id;
    }

    /** Marks new pairs in place and returns the changed transactions. Anything the user decided by hand is left alone. */
    function link(transactions) {
        const open = transactions.filter(item => item.source === "sms" && item.transfer === undefined);
        const incomes = new Map();
        for (const item of open) {
            if (item.type === "income") incomes.set(item.amount, [...(incomes.get(item.amount) || []), item]);
        }
        const changed = [];
        for (const expense of open.filter(item => item.type === "expense")) {
            const match = (incomes.get(expense.amount) || [])
                .filter(income => !income.transfer && belongTogether(expense, income))
                .sort((a, b) => gap(expense, a) - gap(expense, b))[0];
            if (!match) continue;
            pair(expense, match);
            changed.push(expense, match);
        }
        return changed;
    }

    /** Applies the user's own choice to a transaction and to its other half, if there is one.
        @returns every transaction to save */
    function setByHand(transaction, isTransfer) {
        const updated = { ...transaction, transfer: isTransfer };
        const others = AppState.transactions.filter(item => item.id !== transaction.id);
        const known = others.find(item => item.id === transaction.transferPair);
        if (!isTransfer) {
            delete updated.transferPair;
            if (!known) return [updated];
            const { transferPair, ...other } = known;
            return [updated, { ...other, transfer: false }];
        }
        const match = known || others
            .filter(item => item.type !== updated.type && item.amount === updated.amount && item.source !== "dummy" && !item.transfer
                && areDifferentAccounts(item, updated) && gap(item, updated) <= BY_HAND_MS)
            .sort((a, b) => gap(updated, a) - gap(updated, b))[0];
        if (!match) return [updated];
        const other = { ...match };
        pair(updated, other);
        return [updated, other];
    }

    return { link, setByHand };
})();
