/* IndexedDB access. Every write resolves only once its transaction has been committed. */

const Database = (() => {
    const NAME = "ExpenseTrackerDB";
    const VERSION = 1;
    const STORES = ["transactions", "categories", "settings"];
    let connection = null;

    function open() {
        connection ??= new Promise((resolve, reject) => {
            const request = indexedDB.open(NAME, VERSION);
            request.onupgradeneeded = () => {
                for (const name of STORES) {
                    if (!request.result.objectStoreNames.contains(name)) {
                        request.result.createObjectStore(name, { keyPath: "id" });
                    }
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => {
                connection = null;
                reject(request.error);
            };
        });
        return connection;
    }

    async function run(storeName, mode, action) {
        const db = await open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            const request = action(transaction.objectStore(storeName));
            transaction.oncomplete = () => resolve(request?.result);
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });
    }

    return {
        getAll: store => run(store, "readonly", s => s.getAll()),
        put: (store, items) => run(store, "readwrite", s => { items.forEach(item => s.put(item)); }),
        remove: (store, ids) => run(store, "readwrite", s => { ids.forEach(id => s.delete(id)); }),
        clear: store => run(store, "readwrite", s => s.clear()),
        async getSettings() {
            const rows = await this.getAll("settings");
            return Object.fromEntries(rows.map(row => [row.id, row.value]));
        },
        setSetting(id, value) {
            return this.put("settings", [{ id, value }]);
        }
    };
})();
