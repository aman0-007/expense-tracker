/* Preferences and categories. */

const Settings = {
    async load() {
        const stored = await Database.getSettings();
        const settings = AppState.settings;
        if (Number(stored.monthlyBudget) > 0) settings.budget = Number(stored.monthlyBudget);
        if (Object.hasOwn(CURRENCIES, stored.currency)) settings.currency = stored.currency;
        settings.appearance = stored.appearance === "dark" ? "dark" : "light";
        AppState.dismissedMessages = stored.dismissedMessages || [];
        Trips.setAll(stored.trips);
        CategoryMemory.load(stored.learnedCategories);
        this.applyTheme();
        this.applyCurrency();
        return stored;
    },

    async setBudget(budget) {
        AppState.settings.budget = budget;
        await Database.setSetting("monthlyBudget", budget);
        Router.refresh();
    },

    async setCurrency(symbol) {
        AppState.settings.currency = symbol;
        this.applyCurrency();
        await Database.setSetting("currency", symbol);
        Router.refresh();
    },

    async setAppearance(appearance) {
        AppState.settings.appearance = appearance;
        this.applyTheme();
        await Database.setSetting("appearance", appearance);
        Router.refresh();
    },

    applyCurrency() {
        document.querySelectorAll(".currency-symbol").forEach(element => { element.textContent = AppState.settings.currency; });
    },

    applyTheme() {
        const theme = AppState.settings.appearance;
        document.documentElement.dataset.theme = theme;
        document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111318" : "#F9F8F6";
        localStorage.setItem("theme", theme); // read by js/theme.js before the first paint
        Native.setTheme(theme);
    }
};

const Categories = {
    async load() {
        const stored = await Database.getAll("categories");
        const unique = [];
        const duplicates = [];
        for (const category of stored) {
            (unique.some(item => sameName(item.name, category.name)) ? duplicates : unique).push(category);
        }
        const missing = DEFAULT_CATEGORIES.filter(category => !unique.some(item => sameName(item.name, category.name)));
        if (duplicates.length) await Database.remove("categories", duplicates.map(category => category.id));
        if (missing.length) await Database.put("categories", missing);

        const defaultOrder = category => {
            const index = DEFAULT_CATEGORIES.findIndex(item => sameName(item.name, category.name));
            return index < 0 ? DEFAULT_CATEGORIES.length : index;
        };
        AppState.categories = [...unique, ...missing]
            .filter(category => category.name)
            .map(({ id, name, type, custom }) => ({ id: String(id), name: String(name), type: type || "expense", custom: Boolean(custom) }))
            .sort((a, b) => defaultOrder(a) - defaultOrder(b));
    },

    exists(name) {
        return AppState.categories.some(category => sameName(category.name, name));
    },

    async add(name, type) {
        const category = { id: generateId("cat"), name, type, custom: true };
        await Database.put("categories", [category]);
        AppState.categories.push(category);
    },

    async remove(id) {
        const category = AppState.categories.find(item => item.id === id);
        await Database.remove("categories", [id]);
        if (category) await CategoryMemory.forgetCategory(category.name);
        AppState.categories = AppState.categories.filter(category => category.id !== id);
    }
};
