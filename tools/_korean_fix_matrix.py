import json
import sys

sys.path.insert(0, "tools")
import _korean_fix_harness as H

QS = ["한식", "일식", "중식", "양식", "베트남", "쌀국수", "태국", "인도", "해산물",
      "치킨", "피자", "파스타", "카페", "스파", "마사지", "맛집", "분식"]

ctx = H.make_ctx()
for k in ["NT", "VN_DANANG", "TH_BANGKOK", "JP_TOKYO"]:
    n = H.load_region(ctx, k)
    print("== %s loaded=%s" % (k, n))
    for q in QS:
        print("   %-6s %s" % (q, ctx.eval("KAMF_IKSAN.matchCount(%s)" % json.dumps(q))))
