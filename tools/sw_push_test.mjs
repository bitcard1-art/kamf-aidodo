// sw.js push / notificationclick 핸들러 단위 시험 (Node VM · 2026-12-23)
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const src = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const listeners = {};
const shown = [];
const opened = [];
let windows = [];
let focused = 0;
let navigatedTo = null;

const self = {
  location: { origin: "https://kamf.aidodo.kr" },
  addEventListener: (type, fn) => { listeners[type] = fn; },
  skipWaiting: () => Promise.resolve(),
  clients: { claim: () => Promise.resolve() },
  registration: { showNotification: (title, options) => { shown.push({ title, options }); return Promise.resolve(); } },
};
const clients = {
  matchAll: async () => windows,
  openWindow: async (url) => { opened.push(url); },
};
const sandbox = {
  self,
  clients,
  caches: { open: async () => ({ addAll: async () => {}, put: async () => {}, match: async () => null }) },
  fetch: async () => ({ ok: true, status: 200, clone: () => ({}) }),
  Response: class { constructor(body, init) { this.body = body; this.init = init; } },
  URL,
  console,
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

assert.ok(listeners.push, "push 리스너 등록");
assert.ok(listeners.notificationclick, "notificationclick 리스너 등록");

// 1) push — 서버 페이로드(제목·본문·booking_code·아이콘·배지·url)
const fire = (fn, ev) => { let pr = null; fn({ ...ev, waitUntil: (p) => { pr = p; } }); return pr; };
await fire(listeners.push, {
  data: { json: () => ({ title: "서울식당 예약이 확정되었습니다", body: "접수번호 KMB-20261225-1234 · 2026-12-25 19:00", booking_code: "KMB-20261225-1234", status: "confirmed", url: "https://kamf.aidodo.kr/#store-seoul/reserve", icon: "https://kamf.aidodo.kr/assets/icon-192.png", badge: "https://kamf.aidodo.kr/assets/icon-192.png", tag: "kamf-KMB-20261225-1234" }), text: () => "" },
});
assert.equal(shown.length, 1);
assert.equal(shown[0].title, "서울식당 예약이 확정되었습니다");
assert.equal(shown[0].options.body, "접수번호 KMB-20261225-1234 · 2026-12-25 19:00");
assert.equal(shown[0].options.tag, "kamf-KMB-20261225-1234");
assert.equal(shown[0].options.icon, "https://kamf.aidodo.kr/assets/icon-192.png");
assert.equal(shown[0].options.badge, "https://kamf.aidodo.kr/assets/icon-192.png");
assert.equal(shown[0].options.data.booking_code, "KMB-20261225-1234");
assert.equal(shown[0].options.data.url, "https://kamf.aidodo.kr/#store-seoul/reserve");

// 2) push — 페이로드가 깨져도 기본값으로 뜬다
await fire(listeners.push, { data: { json: () => { throw new Error("bad"); }, text: () => "plain" } });
assert.equal(shown.length, 2);
assert.equal(shown[1].options.data.url, "/#store-seoul/reserve");
assert.equal(shown[1].title, "KAMF 예약 알림");

// 3) notificationclick — 열린 창이 없으면 새 창을 #store-seoul/reserve 로 연다
let closed = false;
const notif = { close: () => { closed = true; }, data: { url: "https://kamf.aidodo.kr/#store-seoul/reserve" } };
await fire(listeners.notificationclick, { notification: notif });
assert.equal(closed, true);
assert.equal(opened.length, 1);
assert.equal(opened[0], "https://kamf.aidodo.kr/#store-seoul/reserve");

// 4) notificationclick — 열린 창이 있으면 포커스 + 이동
windows = [{ url: "https://kamf.aidodo.kr/", focus: async () => { focused += 1; }, navigate: async (u) => { navigatedTo = u; } }];
await fire(listeners.notificationclick, { notification: { close: () => {}, data: { url: "/#store-seoul/reserve" } } });
assert.equal(focused, 1);
assert.equal(navigatedTo, "https://kamf.aidodo.kr/#store-seoul/reserve");
assert.equal(opened.length, 1, "새 창은 다시 열지 않음");

console.log("PASS sw.js push/notificationclick 4개 시험");
