"""Cross-check the stored browser observations against the published cash-flow fixtures.
This file reads existing evidence. It does not launch or impersonate a browser.
"""
from pathlib import Path
from decimal import Decimal
import csv
import json
import struct
import re

E = Path(__file__).resolve().parent


def read(name):
    return json.loads((E/name).read_text(encoding="utf-8"))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def cents(value):
    return int(Decimal(value.replace("−","-").replace("¥","").replace(",",""))*100)


def png(name):
    with (E/name).open("rb") as f:
        h=f.read(24)
    require(h[:8]==b"\x89PNG\r\n\x1a\n",name)
    return struct.unpack(">II",h[16:24])


def network(result):
    data=result["network"]
    for field in ("consoleAndPageErrors","failedRequests","externalRequests"):
        require(data[field]==0,field)
    require(len(data["httpResponses"])==data["httpRequests"]>0,"response count")
    for item in data["httpResponses"]:
        require(item["status"]==200, "HTTP status")
        rel=item["resource"].lstrip("/") or "index.html"
        require((E.parent/"reference"/rel).is_file(),"missing served resource")
    return len(data["httpResponses"])


def main():
    exp=read("../rubric/expected.json")
    count=0
    for name,size in (("desktop",(1440,900)),("mobile",(390,844))):
        test=read(name+".json")
        count+=network(test)
        for phase,key in (("initial","balance"),("changed","edit"),("reload","edit"),("reset","balance"),("resetReload","balance")):
            snap=test[phase]
            view=snap["viewport"]
            require((view["width"],view["height"])==size and view["scroll"]==view["client"],"width "+phase)
            require(not view["wide"] and not any(view["pairs"]) and not view["bounds"],"overlap "+phase)
            fixture=exp[key]
            require(snap["logosLoaded"] and snap["months"]==12,"resources "+phase)
            require(snap["budget"]==fixture["budget"],"budget "+phase)
            require(cents(snap["values"]["net"])==fixture["net"],"net "+phase)
            require(cents(snap["values"]["spend"])==fixture["spend"],"spend "+phase)
            require(list(map(cents,snap["balances"]))==fixture["end"],"end "+phase)
            require(snap["selected"]=="balance" and snap["month"]==(9 if key=="edit" else 1),"selection")
            require(snap["view"]==("trend" if key=="edit" else "flow"),"view")
            if phase!="resetReload":
                require(png(name+"-"+phase+".png")==size,"screen size")
        require(test["changed"]["store"]==test["reload"]["store"] and test["reset"]["store"] is None,"storage")
        require(test["dialogReturn"]==["table-open",False] and test["details"]["overflow"]==0,"dialog")
        require(test["sliderKey"]["focus"]["visible"] and test["sliderKey"]["budget"][0]==2700,"slider")
        require(test["offline"]["networkOnline"] is False and cents(test["offline"]["net"])==7992000,"offline")
        print(f"PASS {name}: 4 PNG viewports, 5 DOM states, monthly dialog, keyboard, offline edit")
    t=read("interactions.json")
    count+=network(t)
    require(all(v["scroll"]==v["client"] and not v["wide"] and not any(v["pairs"]) and not v["bounds"] for v in t["widths"]),"layout")
    require(all(f["visibleFocus"] and f["outline"]!="none" for f in t["keyboard"]),"focus")
    require([t[f] for f in ["badText","blank","roundLow","roundHalf","escape"]]==[2600,2600,2700,2800,2800],"number edits")
    require(t["denied"]==["未能保存","¥82,320"] and t["broken"]==["存档异常","¥65,520"],"storage handling")
    require(t["scoped"]==dict(unrelatedKept=True,appCleared=True),"scope")
    for name in ["high","low"]:
        require(cents(t[name]["values"]["net"])==exp[name]["net"],"limits")
    for j,goal in enumerate(t["goals"]):
        require(f"第 {exp['balance']['eta'][j]} 个月" in goal["caption"],"first hit")
        require(len(goal["rows"])==12,"goal month count")
        for row,expected in zip(goal["rows"],exp["balance"]["months"]):
            require(cents(row[1])==expected["amounts"][j] and cents(row[2])==expected["balance"][j],"monthly goal")
    print(f"PASS {len(t['widths'])} widths, {len(t['keyboard'])} focus stops, 36 goal rows, storage safeguards")
    with (E/"sample.csv").open(encoding="utf-8-sig",newline="") as f:
        rows=list(csv.reader(f))
    require(len(rows)==13 and len(rows[0])==23,"CSV dimensions")
    for row,m in zip(rows[1:],exp["balance"]["months"]):
        require(row[:3]==["2027","均衡",str(m["month"])],"CSV labels")
        want=[m["income"],m["fixed"],m["extra"],260000,140000,100000,m["flex"],m["spend"],m["net"],
              m["cumulative"],m["gap"],m["usable"],m["fee"],*m["amounts"],*m["balance"],m["excess"]]
        require(all(re.fullmatch(r"-?\d+\.\d{2}",n) for n in row[3:]),"money precision")
        require(list(map(cents,row[3:]))==want,"CSV money")
    lines=(E/"http.txt").read_text(encoding="utf8").splitlines()
    requests=[s for s in lines if '"GET ' in s]
    require(count==len(requests) and all('" 200 ' in s for s in requests),"HTTP log")
    print(f"PASS 240 exported amounts, {count} HTTP 200 responses, 0 page errors, 0 external requests")


if __name__=="__main__":
    main()
