# -*- coding: utf-8 -*-
import json, os, glob, collections, re

ROOT = os.path.dirname(os.path.abspath(__file__))
files = ["zj2024.json","zj2025.json","zj2026.json","zj2024a.json","zj2025a.json","zj2026a.json","sd2024.json","sd2025.json","sd2026.json","tb1.json","tb2.json"]
qs = []
errs = []
for f in files:
    p = os.path.join(ROOT, "data", f)
    d = json.load(open(p, encoding="utf-8"))
    src = d.get("src")
    if src == "教材":
        for i, q in enumerate(d["qs"], 1):
            q["id"] = f"tb-{len(qs)+1}"
            q["src"] = "教材"
            qs.append(q)
    else:
        for q in d["qs"]:
            q["id"] = f"{d.get('sid', ('zj' if src=='浙江' else 'sd')+str(d['year']))}-{q['no']}"
            q["src"] = src
            q["year"] = d["year"]
            q["paper"] = d["paper"]
            qs.append(q)

# 教材题打散正确项位置，避免答案集中在 A/B；真题保持原卷顺序不动
ti = 0
for q in qs:
    if q["src"] != "教材":
        continue
    target = (ti * 3 + 1) % 4
    ti += 1
    o = q["o"]; a = q["a"]
    correct = o[a]
    rest = [x for i, x in enumerate(o) if i != a]
    new = []
    ri = 0
    for idx in range(4):
        if idx == target:
            new.append(correct)
        else:
            new.append(rest[ri]); ri += 1
    old = "ABCD"[a]
    q["o"] = new
    q["a"] = target
    q["e"] = q["e"].replace("故选" + old, "故选" + "ABCD"[target])

for q in qs:
    for k in ("id","src","q","o","a","e","k"):
        if k not in q: errs.append((q.get("id"), "missing "+k))
    if len(q.get("o", [])) != 4: errs.append((q.get("id"), "options != 4"))
    if not (0 <= q.get("a", -1) <= 3): errs.append((q.get("id"), "bad answer"))
    if q["src"] == "教材" and not q.get("book"): errs.append((q["id"], "missing book"))

ids = [q["id"] for q in qs]
dup = [k for k, v in collections.Counter(ids).items() if v > 1]

print("total", len(qs), "by src", collections.Counter(q["src"] for q in qs))
print("by book", collections.Counter(q.get("book","-") for q in qs))
print("answer dist", collections.Counter("ABCD"[q["a"]] for q in qs))
print("errors", errs[:10], "count", len(errs))
print("dups", dup[:10])

data = {"questions": qs}
json.dump(data, open(os.path.join(ROOT, "data", "all.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

page = open(os.path.join(ROOT, "app", "page.html"), encoding="utf-8").read()
js = open(os.path.join(ROOT, "app", "app.js"), encoding="utf-8").read()
js = js.replace("/*__DATA__*/ null", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
html = page + "\n" + js
open(os.path.join(ROOT, "历史选择题答题器.html"), "w", encoding="utf-8").write(html)
print("html bytes", len(html.encode("utf-8")))
