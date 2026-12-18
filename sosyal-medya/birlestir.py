# fikirler.json (metin) + gorseller.json (görsel) -> posts.js
import json
G={g["id"]:g for g in json.load(open("gorseller.json"))}
P=[{**{k:v for k,v in p.items() if k!="i"},"v":G[p["id"]]["v"],"g":G[p["id"]]["g"]} for p in json.load(open("fikirler.json"))]
import os
if os.path.exists("captionlar.json"):
    C={c["id"]:c["c"] for c in json.load(open("captionlar.json"))}
    for p in P: p["c"]=C.get(p["id"],p["c"])
assert len(P)==21
open("posts.js","w").write("/* birlestir.py üretir; fikirler.json ve gorseller.json dosyalarını düzenleyin. */\nconst POSTS = [\n"+",\n".join(json.dumps(p,ensure_ascii=False) for p in P)+"\n];\nconst BRIEF = "+json.dumps(open("BRIEF.md").read(),ensure_ascii=False)+";\n")
