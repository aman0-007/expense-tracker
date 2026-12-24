/* Automatic tracking: collects bank SMS and payment notifications from Android and files them. */

const Tracking = (() => {
    const KEYS = { sms: "expense_sms_tracking", notification: "expense_notif_tracking", checkpoint: "expense_last_sms_sync_ts" };
    const OVERLAP_MS = 10 * 60 * 1000; // re-read a little so nothing slips between two syncs
    const PARSE_CHUNK = 200;

    let markReady;
    let queue = new Promise(resolve => { markReady = resolve; }); // nothing is filed before the database has loaded

    const isEnabled = kind => localStorage.getItem(KEYS[kind]) !== "false";
    const setEnabled = (kind, on) => {
        localStorage.setItem(KEYS[kind], String(on));
        configureNative();
    };
    const getCheckpoint = () => Number(localStorage.getItem(KEYS.checkpoint)) || 0;
    const ignoreUntilNow = () => setCheckpoint(Date.now() + OVERLAP_MS);
    const setCheckpoint = time => localStorage.setItem(KEYS.checkpoint, String(time));

    /** Android filters at the source, so switched-off tracking never reaches the app. */
    function configureNative() {
        Native.configureTracking({
            sms: isEnabled("sms"),
            notifications: isEnabled("notification"),
            packages: Object.keys(PAYMENT_APPS)
        });
    }

    /** Runs jobs one at a time, so two alerts for one payment always see each other. */
    function enqueue(job) {
        const result = queue.then(job);
        queue = result.catch(error => console.error("Tracking failed:", error));
        return result;
    }

    async function parseAll(messages, parse) {
        const parsed = [];
        for (let i = 0; i < messages.length; i += PARSE_CHUNK) {
            parsed.push(...messages.slice(i, i + PARSE_CHUNK).map(parse).filter(Boolean));
            await new Promise(resolve => setTimeout(resolve)); // let the screen breathe
        }
        return parsed.sort((a, b) => a.messages[0].at - b.messages[0].at);
    }

    /** Files parsed transactions and returns the ones that were new. */
    async function file(candidates) {
        if (!candidates.length) return [];
        const index = Deduplicator.createIndex(AppState.transactions, AppState.dismissedMessages);
        const changed = new Map();
        const added = [];

        for (const { legacySmsIds, ...candidate } of candidates) {
            candidate.category = CategoryMemory.recall(candidate.type, candidate.merchant) || candidate.category;
            const { action, transaction } = index.resolve({ ...candidate, legacySmsIds });
            if (action === "skip") continue;
            if (action === "merge") {
                Deduplicator.merge(transaction, candidate);
                index.remember(transaction, candidate.messages[0]);
                changed.set(transaction.id, transaction);
            } else {
                index.add(candidate);
                changed.set(candidate.id, candidate);
                added.push(candidate);
            }
        }

        for (const item of Transfers.link([...AppState.transactions, ...added])) changed.set(item.id, item);
        if (added.length) await Transactions.removeSamples();
        await Transactions.save([...changed.values()]);
        return added;
    }

    function announce(added) {
        if (!added.length) return;
        const [first] = added;
        const trip = Trips.tripOf(first);
        const flow = flowOf(first);
        const what = flow === "transfer" ? `Own transfer of ${formatCurrency(first.amount)}`
            : flow === "investment" && first.type === "expense" ? `${formatCurrency(first.amount)} invested in ${first.merchant}`
            : `${formatSigned(first.type === "income" ? first.amount : -first.amount)} · ${first.merchant}`;
        showToast(added.length === 1
            ? `${what} added${trip ? ` to ${trip.name}` : ""}`
            : `${added.length} new transactions added`);
        Native.haptic();
    }

    function receiveSms(message) {
        if (!isEnabled("sms")) return Promise.resolve();
        return enqueue(async () => announce(await file(await parseAll([message], MessageParser.parseSms))));
    }

    /** Notifications are kept by Android while the app is closed and handed over here. */
    function collectNotifications() {
        return enqueue(async () => {
            const waiting = Native.takeNotifications();
            if (!isEnabled("notification")) return;
            announce(await file(await parseAll(waiting, MessageParser.parseNotification)));
        });
    }

    /** @returns the number of new transactions, or null when SMS could not be read */
    function syncInbox({ full = false } = {}) {
        return enqueue(async () => {
            if (!Native.hasSmsPermission()) return null;
            const since = full ? 0 : Math.max(0, getCheckpoint() - OVERLAP_MS);
            const messages = JSON.parse(await Native.readInbox(since) || "null");
            if (!messages) return null;
            const added = await file(await parseAll(messages, MessageParser.parseSms));
            const newest = messages.reduce((latest, message) => Math.max(latest, Number(message.date) || 0), getCheckpoint());
            setCheckpoint(newest);
            return added.length;
        });
    }

    async function catchUp() {
        try {
            await collectNotifications();
            const count = isEnabled("sms") ? await syncInbox() : 0;
            if (count) showToast(`${plural(count, "new transaction")} from bank SMS`);
        } catch {
            // Already logged by enqueue(); the next sync retries from the same point.
        }
    }

    /** @returns whether SMS tracking is now running */
    async function setSmsEnabled(on) {
        if (on && !Native.hasSmsPermission() && !(await Native.requestSmsPermission())) return false;
        if (on && !isEnabled("sms")) ignoreUntilNow(); // skip messages from while it was paused
        setEnabled("sms", on);
        if (on) catchUp();
        return on;
    }

    async function start() {
        markReady();
        if (!Native.isAvailable) return;
        configureNative();
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") catchUp();
        });
        const askedBefore = localStorage.getItem(KEYS.sms) !== null;
        if (!askedBefore) setEnabled("sms", Boolean(await Native.requestSmsPermission()));
        await catchUp();
        Router.refresh();
    }

    return {
        start, receiveSms, collectNotifications, syncInbox, setSmsEnabled,
        isSmsActive: () => isEnabled("sms") && Native.hasSmsPermission(),
        isNotificationActive: () => isEnabled("notification") && Native.hasNotificationAccess(),
        setNotificationsEnabled: on => setEnabled("notification", on),
        ignoreUntilNow
    };
})();
