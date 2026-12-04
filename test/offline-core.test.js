import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { parseProperties } from "../src/i18n/properties.js";

const source = readFileSync(new URL("../public/offline-core.js", import.meta.url), "utf8");

function loadSync() {
  const scope = {};
  vm.runInNewContext(source, { self: scope, Date, JSON, String });
  return scope.EurogripOffline.sync;
}

function memoryStore(entries) {
  const rows = new Map(entries.map((entry) => [entry.id, entry]));
  return {
    rows,
    getOutbox: async () => [...rows.values()],
    saveEntry: async (entry) => rows.set(entry.id, entry),
    removeEntry: async (id) => rows.delete(id),
  };
}

const entry = (id, ownerId = "shop-1", createdAt = `2026-01-0${id}`) => ({
  id: String(id), ownerId, createdAt, state: "queued", endpoint: "/api/sales",
  payload: { clientRequestId: `request-${id}`, clientOwnerId: ownerId },
});

const reply = (status, body = {}) => ({ ok: status < 300, status, json: async () => body });

/* Answers the sign-in and token calls; each queued POST takes the next status in `statuses`. */
function server(statuses, { user = "shop-1", meStatus = 200 } = {}) {
  const posts = [];
  let tokens = 0;
  const fetcher = async (url, options) => {
    if (url === "/api/auth/me") return reply(meStatus, { id: user });
    if (url === "/api/auth/csrf") return reply(200, { headerName: "X-CSRF-TOKEN", token: `token-${++tokens}` });
    posts.push({ url, headers: options.headers, body: JSON.parse(options.body) });
    const next = statuses.shift();
    if (next === "offline") throw new TypeError("Failed to fetch");
    return reply(next);
  };
  return { fetcher, posts, tokens: () => tokens };
}

test("sends queued entries oldest first with their original request ids and a fresh token", async () => {
  const store = memoryStore([entry(2), entry(1)]);
  const api = server([201, 201]);
  const outcome = await loadSync()(store, api.fetcher);
  assert.equal(outcome.sent, 2);
  assert.equal(store.rows.size, 0);
  assert.deepEqual(api.posts.map((post) => post.body.clientRequestId), ["request-1", "request-2"]);
  assert.equal(api.posts[0].body.clientOwnerId, "shop-1");
  assert.equal(api.posts[0].headers["X-CSRF-TOKEN"], "token-1");

  store.rows.set("3", entry(3));
  api.posts.length = 0;
  await loadSync()(store, server([201]).fetcher);
  assert.equal(store.rows.size, 0);
});

test("repeats the same request id after a lost response", async () => {
  const store = memoryStore([entry(1)]);
  const api = server(["offline", 201]);
  const first = await loadSync()(store, api.fetcher);
  assert.equal(first.retry, true);
  assert.equal(store.rows.get("1").state, "queued");
  await loadSync()(store, api.fetcher);
  assert.equal(api.posts[0].body.clientRequestId, api.posts[1].body.clientRequestId);
  assert.equal(api.tokens(), 2);
});

test("never sends another shop's entries", async () => {
  const store = memoryStore([entry(1, "shop-2")]);
  const api = server([]);
  await loadSync()(store, api.fetcher);
  assert.equal(api.posts.length, 0);
  assert.equal(store.rows.get("1").state, "queued");
});

test("keeps entries for later when the session has ended", async () => {
  const store = memoryStore([entry(1), entry(2)]);
  const api = server([], { meStatus: 401 });
  const outcome = await loadSync()(store, api.fetcher);
  assert.equal(outcome.signedOut, true);
  assert.equal(api.posts.length, 0);
  assert.deepEqual([...store.rows.values()].map((row) => row.state), ["auth-needed", "auth-needed"]);
});

test("stops on a server fault but flags a refused entry and carries on", async () => {
  const faulty = memoryStore([entry(1), entry(2)]);
  const first = server([503]);
  assert.equal((await loadSync()(faulty, first.fetcher)).retry, true);
  assert.equal(first.posts.length, 1);
  assert.equal(faulty.rows.size, 2);

  const refused = memoryStore([entry(1), entry(2)]);
  const second = server([409, 201]);
  const outcome = await loadSync()(refused, second.fetcher);
  assert.equal(outcome.sent, 1);
  assert.equal(refused.rows.get("1").state, "needs-attention");
  assert.equal(refused.rows.get("1").errorStatus, 409);
});

test("all three languages define the same messages", () => {
  const keys = ["en", "hi", "ta"].map((lang) => Object.keys(parseProperties(
    readFileSync(new URL(`../src/i18n/messages_${lang}.properties`, import.meta.url), "utf8"),
  )).sort());
  assert.ok(keys[0].length > 300);
  assert.deepEqual(keys[1], keys[0]);
  assert.deepEqual(keys[2], keys[0]);
});
