/*
 * Offline storage and sync, shared by the app page and the service worker.
 * It is a plain script (not a module) so the service worker can load it with importScripts.
 */
(function (root) {
  "use strict";

  const databaseName = "eurogrip-connect";
  let databasePromise = null;

  function openDatabase() {
    if (!root.indexedDB) return Promise.reject(new Error("This browser does not support offline storage."));
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = root.indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("outbox")) database.createObjectStore("outbox", { keyPath: "id" });
        if (!database.objectStoreNames.contains("catalogue")) database.createObjectStore("catalogue", { keyPath: "key" });
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          databasePromise = null;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error || new Error("Offline storage could not be opened."));
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
    return databasePromise;
  }

  function transact(storeName, mode, work) {
    return openDatabase().then((database) => new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = work(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error || new Error("Offline storage failed."));
      transaction.onabort = () => reject(transaction.error || new Error("Offline storage was aborted."));
    }));
  }

  const getAll = (storeName) => transact(storeName, "readonly", (store) => store.getAll());

  const store = {
    getOutbox: () => getAll("outbox"),
    saveEntry: (entry) => transact("outbox", "readwrite", (target) => target.put(entry)),
    removeEntry: (id) => transact("outbox", "readwrite", (target) => target.delete(id)),
    getCatalogue: (ownerId) => getAll("catalogue").then((rows) => rows.filter((row) => row.ownerId === ownerId)),
    replaceCatalogue: async (ownerId, products) => {
      const stale = (await getAll("catalogue")).filter((row) => row.ownerId === ownerId);
      await transact("catalogue", "readwrite", (target) => {
        stale.forEach((row) => target.delete(row.key));
        products.forEach((product) => target.put({ ...product, ownerId, key: ownerId + ":" + product.id }));
        return null;
      });
    },
  };

  /*
   * Sends queued sales and orders for the signed-in shop. Each entry keeps the clientRequestId
   * and clientOwnerId it was created with, so a repeat after a lost response is not stored twice.
   * A fresh CSRF token is fetched for every run.
   */
  async function run(target, fetcher) {
    const outcome = { sent: 0, retry: false, signedOut: false };
    const queued = (await target.getOutbox()).filter((entry) => entry.state === "queued");
    if (!queued.length) return outcome;
    const read = { credentials: "same-origin", cache: "no-store" };
    try {
      const me = await fetcher("/api/auth/me", read);
      if (me.status === 401) {
        for (const entry of queued) await target.saveEntry({ ...entry, state: "auth-needed" });
        return { ...outcome, signedOut: true };
      }
      if (!me.ok) return { ...outcome, retry: true };
      const user = await me.json();
      const mine = queued.filter((entry) => entry.ownerId === user.id)
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      if (!mine.length) return outcome;
      const tokenResponse = await fetcher("/api/auth/csrf", read);
      if (!tokenResponse.ok) return { ...outcome, retry: true };
      const csrf = await tokenResponse.json();
      for (const entry of mine) {
        const response = await fetcher(entry.endpoint, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
          body: JSON.stringify(entry.payload),
        });
        if (response.ok) {
          await target.removeEntry(entry.id);
          outcome.sent += 1;
        } else if (response.status === 401 || response.status === 403) {
          await target.saveEntry({ ...entry, state: "auth-needed" });
          outcome.signedOut = response.status === 401;
          break;
        } else if (response.status >= 500 || response.status === 429) {
          outcome.retry = true;
          break;
        } else {
          await target.saveEntry({ ...entry, state: "needs-attention", errorStatus: response.status });
        }
      }
    } catch (error) {
      outcome.retry = true;
    }
    return outcome;
  }

  /* The page and the service worker may both try to sync; take turns where the browser allows it. */
  function sync(target = store, fetcher = (...args) => root.fetch(...args)) {
    const locks = root.navigator && root.navigator.locks;
    return locks ? locks.request("eurogrip-sync", () => run(target, fetcher)) : run(target, fetcher);
  }

  root.EurogripOffline = { store, sync };
})(self);
