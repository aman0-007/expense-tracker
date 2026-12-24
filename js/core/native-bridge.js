/* The only place that talks to the Android host. Everything here is a safe no-op in a browser. */

const Native = (() => {
    const host = window.AndroidBridge || null;
    const pending = new Map();
    let nextRequestId = 1;

    /** Starts slow native work off the UI thread and resolves when Android calls back. */
    function request(method, ...args) {
        return new Promise(resolve => {
            const id = String(nextRequestId++);
            pending.set(id, resolve);
            host[method](id, ...args);
        });
    }

    // Entry points called by MainActivity.java
    window.NativeCallbacks = {
        resolve(id, value) {
            const resolve = pending.get(id);
            pending.delete(id);
            if (resolve) resolve(value);
        },
        onSmsReceived: message => Tracking.receiveSms(message),
        onNotificationsPending: () => Tracking.collectNotifications(),
        onBackPressed: () => Router.handleBack()
    };

    return {
        isAvailable: Boolean(host),
        hasSmsPermission: () => Boolean(host?.hasSmsPermission()),
        requestSmsPermission: () => request("requestSmsPermission"),
        hasNotificationAccess: () => Boolean(host?.hasNotificationAccess()),
        openNotificationSettings: () => host?.openNotificationSettings(),
        readInbox: since => request("readInbox", since),
        takeNotifications: () => (host ? JSON.parse(host.takePendingNotifications()) : []),
        configureTracking: config => host?.configureTracking(JSON.stringify(config)),
        saveFile: (name, content) => request("saveFile", name, content),
        setTheme: theme => host?.setTheme(theme),
        haptic: () => host?.haptic()
    };
})();
