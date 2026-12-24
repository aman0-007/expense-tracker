/* Remembers the category the user chose for a merchant, for transactions that arrive later. */

const CategoryMemory = {
    // Names the app made up because the message had none; they do not identify a merchant.
    PLACEHOLDER: /^(?:Salary|Dividend|Cashback|Refund|Investment|ATM Cash Withdrawal|UPI Payment|Online Credit)$|\s(?:Payment|Credit)$/,

    key(type, merchant) {
        return `${type}|${merchant.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()}`;
    },

    load(stored) {
        const entries = stored && typeof stored === "object" ? Object.entries(stored) : [];
        AppState.learnedCategories = new Map(entries.filter(([, category]) => category && typeof category === "string"));
    },

    toJSON() {
        return Object.fromEntries(AppState.learnedCategories);
    },

    save() {
        return Database.setSetting("learnedCategories", this.toJSON());
    },

    /** Learns from an edit. Both names are remembered, because messages keep using the original one.
        @returns whether there was something to learn */
    async learn(before, after) {
        if (before.type !== after.type || before.category === after.category || after.transfer) return false;
        const names = [before.merchant, after.merchant].filter(name => !this.PLACEHOLDER.test(name) && !sameName(name, before.category));
        if (!names.length) return false;
        for (const name of names) AppState.learnedCategories.set(this.key(after.type, name), after.category);
        await this.save();
        return true;
    },

    recall(type, merchant) {
        return AppState.learnedCategories.get(this.key(type, merchant));
    },

    async forgetCategory(category) {
        const before = AppState.learnedCategories.size;
        for (const [key, value] of AppState.learnedCategories) if (sameName(value, category)) AppState.learnedCategories.delete(key);
        if (AppState.learnedCategories.size !== before) await this.save();
    }
};
