# Bouwt app/index.html uit src/index.html + app/data.json.  Gebruik: python3 build.py <src/index.html> <data.json> <uit/index.html>
import sys, json
src, data, out = sys.argv[1:4]
s = open(src, encoding="utf-8").read()
d = json.dumps(json.load(open(data, encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
assert "/*DATA*/null" in s
open(out, "w", encoding="utf-8").write(s.replace("/*DATA*/null", d, 1))
print(out, len(s) + len(d))
