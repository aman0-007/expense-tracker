/* Decides whether a parsed message is new, already known, or a second alert for a known payment. */

const Deduplicator = (() => {
    const SAME_MESSAGE_MS = 2 * 60 * 1000; // the live copy and the inbox copy differ by a moment
    const SAME_PAYMENT_MS = 15 * 60 * 1000; // a bank SMS can trail the app's notification

    const amountKey = item => `${item.type}:${Number(item.amount).toFixed(2)}`;
    const isBankUnknown = item => item.account === "Bank Account";
    const occurredAt = item => Date.parse(item.createdAt) || 0;

    function isSameMessage(a, b) {
        return a.source === b.source && a.hash === b.hash && Math.abs(a.at - b.at) <= SAME_MESSAGE_MS;
    }

    function hasSource(transaction, source) {
        return transaction.messages?.length
            ? transaction.messages.some(message => message.source === source)
            : transaction.source === source;
    }

    /** Builds lookup tables once so a large inbox does not rescan every transaction per message. */
    function createIndex(transactions, dismissed) {
        const byHash = new Map();
        const byAmount = new Map();
        const byLegacyId = new Map();
        const dismissedIds = new Set(dismissed.filter(entry => entry.legacyId).map(entry => entry.legacyId));

        const push = (map, key, value) => {
            const list = map.get(key);
            if (list) list.push(value);
            else map.set(key, [value]);
        };
        const add = transaction => {
            for (const message of transaction.messages || []) push(byHash, message.hash, { message, transaction });
            push(byAmount, amountKey(transaction), transaction);
            if (transaction.smsId) byLegacyId.set(transaction.smsId, transaction);
        };

        transactions.filter(transaction => transaction.source !== "dummy").forEach(add);
        for (const message of dismissed) if (message.hash) push(byHash, message.hash, { message, transaction: null });

        /** @returns {{action: "add"|"skip"|"merge", transaction?: object}} */
        function resolve(candidate) {
            const [message] = candidate.messages;
            if ((byHash.get(message.hash) || []).some(entry => isSameMessage(entry.message, message))) return { action: "skip" };

            for (const id of candidate.legacySmsIds || []) {
                if (dismissedIds.has(id)) return { action: "skip" };
                const known = byLegacyId.get(id);
                if (known && !known.messages) return { action: "merge", transaction: known };
            }

            const sameAmount = (byAmount.get(amountKey(candidate)) || [])
                .map(transaction => ({ transaction, gap: Math.abs(occurredAt(transaction) - occurredAt(candidate)) }))
                .filter(({ transaction, gap }) => gap <= SAME_PAYMENT_MS
                    && !(transaction.refNo && candidate.refNo && transaction.refNo !== candidate.refNo))
                .sort((a, b) => a.gap - b.gap);

            const match = sameAmount.find(({ transaction, gap }) => {
                if (transaction.refNo && transaction.refNo === candidate.refNo) return true;
                if (!hasSource(transaction, message.source)) return true;
                // A broker and the bank both reporting one payment
                if (isBankUnknown(transaction) !== isBankUnknown(candidate)) return transaction.category === candidate.category;
                // Two apps announcing one payment, e.g. PhonePe and the bank's own app
                return message.source === "notification" && gap <= SAME_MESSAGE_MS && transaction.account !== candidate.account;
            });
            return match ? { action: "merge", transaction: match.transaction } : { action: "add" };
        }

        function remember(transaction, message) {
            push(byHash, message.hash, { message, transaction });
        }

        return { add, resolve, remember };
    }

    /** Finds transactions made from the same messages as the incoming ones but stored under another id,
        e.g. when a backup is restored on a phone that has already read its inbox. */
    function findCopies(transactions, incoming) {
        const ids = new Set(incoming.map(item => item.id));
        const byHash = new Map();
        for (const message of incoming.flatMap(item => item.messages || [])) {
            byHash.set(message.hash, [...(byHash.get(message.hash) || []), message]);
        }
        return transactions.filter(item => !ids.has(item.id) && (item.messages || [])
            .some(message => (byHash.get(message.hash) || []).some(other => isSameMessage(message, other))));
    }

    /** Folds a second alert into a known transaction, in place. Bank SMS details beat an app
        notification; anything the user typed is left alone. */
    function merge(existing, candidate) {
        existing.messages = [...(existing.messages || []), ...candidate.messages];
        existing.refNo ||= candidate.refNo;
        const isMoreDetailed = existing.source === "notification" || (existing.source === "sms" && isBankUnknown(existing));
        if (isMoreDetailed && candidate.source === "sms") {
            existing.source = "sms";
            existing.account = candidate.account;
            if (CategoryMemory.PLACEHOLDER.test(existing.merchant)) {
                existing.merchant = candidate.merchant;
                existing.category = candidate.category;
            }
        }
        return existing;
    }

    return { createIndex, findCopies, merge };
})();
