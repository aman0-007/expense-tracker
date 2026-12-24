/* JSON export and import. */

const Backup = {
    async export() {
        const name = `expense-tracker-backup-${todayString()}.json`;
        const content = JSON.stringify({
            version: 2,
            exportedAt: new Date().toISOString(),
            settings: AppState.settings,
            categories: AppState.categories,
            trips: AppState.trips,
            learnedCategories: CategoryMemory.toJSON(),
            transactions: AppState.transactions
        }, null, 2);

        if (Native.isAvailable) return Native.saveFile(name, content);

        const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
    },

    /** Checks everything before anything is written. Throws when the file is not a backup. */
    parse(text) {
        const data = JSON.parse(text);
        if (!Array.isArray(data?.transactions)) throw new Error("Not an Expense Tracker backup");
        const transactions = data.transactions.map(normalizeTransaction).filter(Boolean);
        if (data.transactions.length && !transactions.length) throw new Error("No usable transactions");
        return {
            transactions,
            skipped: data.transactions.length - transactions.length,
            settings: data.settings || {},
            trips: Array.isArray(data.trips) ? data.trips : [],
            learnedCategories: data.learnedCategories || {},
            categories: (Array.isArray(data.categories) ? data.categories : []).filter(category => category?.name)
        };
    },

    async restore({ transactions, settings, trips, learnedCategories, categories }) {
        for (const { name, type } of categories) {
            if (!Categories.exists(name)) {
                await Categories.add(String(name), ["income", "both"].includes(type) ? type : "expense");
            }
        }
        if (Number(settings.budget) > 0) await Settings.setBudget(Number(settings.budget));
        if (Object.hasOwn(CURRENCIES, settings.currency)) await Settings.setCurrency(settings.currency);
        if (["light", "dark"].includes(settings.appearance)) await Settings.setAppearance(settings.appearance);
        Trips.setAll([...trips, ...AppState.trips.filter(trip => !trips.some(item => item?.id === trip.id))]);
        await Database.setSetting("trips", AppState.trips);
        CategoryMemory.load({ ...CategoryMemory.toJSON(), ...learnedCategories });
        await CategoryMemory.save();
        // The backup's copy wins, because it holds the user's own changes. Saved first, so nothing can get lost.
        const copies = Deduplicator.findCopies(AppState.transactions, transactions);
        await Transactions.save(transactions);
        await Transactions.discard(copies);
        Router.refresh();
    }
};
