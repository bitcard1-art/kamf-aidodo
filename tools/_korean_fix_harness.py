#!/usr/bin/env python3
"""KAMF 검색 규칙 회귀 확인 — 브라우저 없이 iksan.js 를 quickjs 로 실행한다.

DOM·fetch 를 최소 스텁으로 두고, 실제 data/*.json 을 quickjs 안에서 읽어
「한식」 등 검색 결과 수를 지역별로 센다(배포 전 회귀 확인용).

사용법: python3 tools/_korean_fix_harness.py [지역코드 ...] [--queries 한식,중식]
"""
import os

import quickjs

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
IKSAN = os.path.join(ROOT, "assets", "iksan.js")

PRELUDE = r"""
var __errors = [];
var window = this;
var console = { log: function () {}, warn: function () {}, error: function (m) { __errors.push(String(m)); } };
var document = {
  documentElement: { lang: 'ko', classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } } },
  readyState: 'complete',
  addEventListener: function () {}, removeEventListener: function () {},
  getElementById: function () { return null; },
  querySelector: function () { return null; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, dataset: {}, classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } }, appendChild: function () {}, setAttribute: function () {}, addEventListener: function () {} }; },
  body: { appendChild: function () {}, classList: { add: function () {}, remove: function () {}, toggle: function () {} }, dataset: {} },
  head: { appendChild: function () {} }
};
var location = { href: 'https://kamf.aidodo.kr/', search: '', hash: '', pathname: '/', origin: 'https://kamf.aidodo.kr' };
var history = { replaceState: function () {}, pushState: function () {} };
var navigator = { language: 'ko', languages: ['ko'], userAgent: 'harness', onLine: true, share: function () {} };
var localStorage = { _d: {}, getItem: function (k) { return this._d[k] == null ? null : this._d[k]; }, setItem: function (k, v) { this._d[k] = String(v); }, removeItem: function (k) { delete this._d[k]; } };
var sessionStorage = localStorage;
var matchMedia = function () { return { matches: false, addListener: function () {}, addEventListener: function () {}, removeEventListener: function () {} }; };
var L = {
  map: function () { return { setView: function () { return this; }, on: function () {}, off: function () {}, addLayer: function () {}, removeLayer: function () {}, getCenter: function () { return { lat: 12.24, lng: 109.19 }; }, getZoom: function () { return 13; }, getSize: function () { return { x: 1000, y: 800 }; }, latLngToContainerPoint: function () { return { x: 0, y: 0 }; }, containerPointToLatLng: function () { return { lat: 0, lng: 0 }; }, panBy: function () {}, fitBounds: function () {}, flyTo: function () {}, flyToBounds: function () {}, invalidateSize: function () {}, remove: function () {}, eachLayer: function () {} }; },
  tileLayer: function () { return { addTo: function () { return this; }, on: function () {} }; },
  marker: function () { return { bindPopup: function () { return this; }, on: function () {}, setIcon: function () {}, addTo: function () { return this; }, getLatLng: function () { return { lat: 0, lng: 0 }; }, openPopup: function () { return this; } }; },
  layerGroup: function () { return { addLayer: function () {}, addLayers: function () {}, clearLayers: function () {}, eachLayer: function () {}, getLayers: function () { return []; }, remove: function () {}, addTo: function () { return this; } }; },
  markerClusterGroup: function () { return { addLayer: function () {}, addLayers: function () {}, clearLayers: function () {}, eachLayer: function () {}, getLayers: function () { return []; }, remove: function () {}, addTo: function () { return this; } }; },
  divIcon: function (o) { return o; },
  latLng: function (a, b) { return [a, b]; },
  latLngBounds: function () { return { extend: function () {}, isValid: function () { return true; } }; },
  control: { layers: function () { return { addTo: function () { return this; } }; } },
  DomUtil: { create: function () { return { appendChild: function () {}, classList: { add: function () {}, remove: function () {} } }; } }
};
function fetch(url) {
  var path = String(url).replace(/^\.\//, '').replace(/^https?:\/\/[^/]+\//, '').split('?')[0];
  var text = __read(path);
  if (text == null) { __errors.push('fetch 404 ' + path); return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.resolve(null); }, text: function () { return Promise.resolve(''); } }); }
  return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(JSON.parse(text)); }, text: function () { return Promise.resolve(text); } });
}
function setTimeout(fn) { return 0; }
function clearTimeout() {}
function setInterval() { return 0; }
function clearInterval() {}
"""


def make_ctx():
    ctx = quickjs.Context()

    def read_file(path):
        p = os.path.join(ROOT, path)
        if not os.path.isfile(p):
            return None
        with open(p, encoding="utf-8") as f:
            return f.read()

    ctx.add_callable("__read", read_file)
    ctx.eval(PRELUDE)
    with open(IKSAN, encoding="utf-8") as f:
        src = f.read()
    intl = os.path.join(ROOT, "assets", "intl-regions.js")
    if os.path.isfile(intl):
        with open(intl, encoding="utf-8") as f:
            ctx.eval(f.read())
    # 검증용 훅(이 파일만의 사본 — 실제 assets/iksan.js 는 건드리지 않는다)
    hook = ("\n  window.__dbg = { state: state, compute: compute, textOf: textOf, REGIONS: REGIONS,"
            " HANGUK: (typeof HANGUK_TEST === 'function' ? HANGUK_TEST : null),"
            " NEAR: (typeof KOREAN_NEAR_TEST === 'function' ? KOREAN_NEAR_TEST : null) };\n")
    idx = src.rstrip().rfind("})();")
    src = src[:idx] + hook + src[idx:]
    ctx.eval(src)
    return ctx


def settle(ctx, limit=200000):
    for _ in range(limit):
        if not ctx.execute_pending_job():
            return


def load_region(ctx, key):
    ctx.eval("window.__loaded = 0; KAMF_IKSAN.setRegion('%s').then(function (a) { window.__loaded = a.length; });" % key)
    for _ in range(200000):
        if not ctx.execute_pending_job():
            break
    return ctx.eval("window.__loaded")


def queries(ctx, qs):
    out = {}
    for q in qs:
        out[q] = ctx.eval("KAMF_IKSAN.matchCount(%s)" % repr_js(q))
    return out


def top_names(ctx, q, n=8):
    import json
    ctx.eval("window.__r = __dbg.compute.call(null, void 0) && null;")
    ctx.eval("__dbg.state.key = %s; window.__res = __dbg.compute();" % repr_js(q))
    names = ctx.eval("JSON.stringify(__res.list.slice(0,%d).map(function(it){return it.name+' | '+(it.catM||'')+'/'+(it.catS||'')+(it._han?' [한식]':'');}))" % n)
    meta = ctx.eval("JSON.stringify({n:__res.list.length, cuisineFallback:__res.cuisineFallback, hanCount:__res.hanCount, dishFallback:__res.dishFallback, unknown:__res.unknown, catIntent:__res.catIntent})")
    return json.loads(names), json.loads(meta)


def repr_js(s):
    import json
    return json.dumps(s)


if __name__ == "__main__":
    import sys
    ctx = make_ctx()
    keys = [a for a in sys.argv[1:] if not a.startswith("--")] or ["NT", "52140"]
    qs = ["한식", "중식", "일식", "양식", "분식", "맛집", "스파"]
    for k in keys:
        n = load_region(ctx, k)
        print(k, "loaded", n, "active", ctx.eval("KAMF_IKSAN.region()"), "isExt", ctx.eval("KAMF_IKSAN.isExt()"), "count", ctx.eval("KAMF_IKSAN.count()"))
        for q, c in queries(ctx, qs).items():
            print("   ", q, c)
    errs = ctx.eval("JSON.stringify(__errors.slice(0,5))")
    print("errors:", errs)
