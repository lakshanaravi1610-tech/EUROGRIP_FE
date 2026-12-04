import { useCallback, useEffect, useState } from "react";
import { expireSession, isTemporary, post } from "../api.js";

const { store, sync } = self.EurogripOffline;
const events = new EventTarget();
let syncing = false;

const announce = (type) => events.dispatchEvent(new Event(type));

function listen(type, listener) {
  events.addEventListener(type, listener);
  return () => events.removeEventListener(type, listener);
}

export const onSynced = (listener) => listen("synced", listener);

async function entriesFor(ownerId) {
  return (await store.getOutbox())
    .filter((entry) => entry.ownerId === ownerId)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

export async function removeEntry(id) {
  await store.removeEntry(id);
  announce("changed");
}

/* After a shop signs in again, its entries that were waiting for sign-in can be sent. */
export async function requeue(ownerId) {
  for (const entry of await entriesFor(ownerId)) {
    if (entry.state === "auth-needed") await store.saveEntry({ ...entry, state: "queued" });
  }
  announce("changed");
}

export async function syncNow() {
  if (syncing || !navigator.onLine) return;
  syncing = true;
  announce("changed");
  let outcome = { sent: 0, signedOut: false };
  try {
    outcome = await sync();
  } finally {
    syncing = false;
    announce("changed");
    if (outcome.sent) announce("synced");
    if (outcome.signedOut) expireSession();
  }
}

function requestBackgroundSync() {
  navigator.serviceWorker?.ready
    .then((registration) => registration.sync?.register("eurogrip-outbox"))
    .catch(() => { /* the online event and the retry timer still send the queue */ });
}

navigator.serviceWorker?.addEventListener("message", (event) => {
  if (event.data?.type !== "OUTBOX_UPDATED") return;
  announce("changed");
  if (event.data.sent) announce("synced");
  if (event.data.signedOut) expireSession();
});

export function newRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
    .join("").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/*
 * Sends a sale or order, or keeps it on this device when it cannot be sent now.
 * Resolves to "sent", "queued" or "auth-needed"; rejects when the server refuses the entry.
 */
export async function submitOrQueue({ endpoint, fields, description, ownerId }) {
  const requestId = newRequestId();
  const payload = { ...fields, clientRequestId: requestId, clientOwnerId: ownerId };
  const keep = async (state) => {
    await store.saveEntry({
      id: requestId, ownerId, kind: endpoint === "/sales" ? "sale" : "order",
      endpoint: `/api${endpoint}`, payload, description, state,
      createdAt: new Date().toISOString(),
    });
    announce("changed");
    if (state === "queued") requestBackgroundSync();
    return state;
  };
  if (!navigator.onLine) return keep("queued");
  try {
    await post(endpoint, payload, { expireOn401: false });
    return "sent";
  } catch (error) {
    if (isTemporary(error)) return keep("queued");
    if (error.status !== 401 && error.status !== 403) throw error;
    const state = await keep("auth-needed");
    if (error.status === 401) expireSession();
    return state;
  }
}

export function useOutbox(ownerId) {
  const [state, setState] = useState({ entries: [], available: true, syncing: false });

  const refresh = useCallback(() => {
    if (!ownerId) return;
    entriesFor(ownerId)
      .then((entries) => setState({ entries, available: true, syncing }))
      .catch(() => setState({ entries: [], available: false, syncing: false }));
  }, [ownerId]);

  useEffect(() => {
    refresh();
    return listen("changed", refresh);
  }, [refresh]);

  const pending = state.entries.filter((entry) => entry.state !== "needs-attention").length;
  return { ...state, pending, attention: state.entries.length - pending };
}
