import json
import sys

sys.path.insert(0, "tools")
import _korean_fix_harness as H

QS = ["치킨", "해산물", "피자", "파스타", "스테이크", "베트남", "태국", "인도", "카페", "미용실", "스파"]

which = sys.argv[1] if len(sys.argv) > 1 else "assets/iksan.js"
if which != "assets/iksan.js":
    H.IKSAN = which
ctx = H.make_ctx()
n = H.load_region(ctx, "52140")
print("== 52140 loaded=%s file=%s" % (n, which))
for q in QS:
    print("   %-6s %s" % (q, ctx.eval("KAMF_IKSAN.matchCount(%s)" % json.dumps(q))))
