"""星禾题包独立校验。仅使用标准库，不运行网页代码。Python 3.9+"""
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
import csv
import hashlib
import json

BASE = Path(__file__).resolve().parent
INPUT = BASE / "inputs"
SOURCES = ("cashflow.csv", "assumptions.json")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_inputs():
    for name in SOURCES:
        b = (INPUT / name).read_bytes()
        digest = hashlib.sha256(b).hexdigest()
        print(f"{name} sha256={digest} bytes={len(b)}")
        require(b == (BASE / "reference" / "data" / name).read_bytes(), f"data copy mismatch: {name}")
    with (INPUT / SOURCES[0]).open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        require(reader.fieldnames == ["month", "income", "housing", "essentials", "one_off"], "columns")
        rows = list(reader)
    require(len(rows) == 12, "row count")
    require(all(len(row)==5 and all(s is not None and s.isascii() and s.isdecimal()
                and int(s) <= 10_000_000 for s in row.values()) for row in rows), "integer CNY fields")
    matrix = [[int(v) for v in row.values()] for row in rows]
    require([r[0] for r in matrix] == list(range(1, 13)), "months 1 through 12")
    cfg = json.loads((INPUT / SOURCES[1]).read_text(encoding="utf-8"))
    require(cfg["currency"] == "CNY" and cfg["year"] == 2027 and cfg["feeBps"] == 25, "assumptions")
    require(sum(g["weight"] for g in cfg["goals"]) == 100, "allocation weights")
    print("CSV: 12 data rows x 5 columns | input: CNY | results: fen (1/100 CNY) | duration: months")
    return matrix, cfg


def simulate(matrix, cfg, values):
    # 直接用十进制元；先分份额，封顶后收回未消化的金额再逐项划转。
    cent = Decimal("0.01")
    accounts = [Decimal(g["opening"]) for g in cfg["goals"]]
    targets = [Decimal(g["target"]) for g in cfg["goals"]]
    shares = [Decimal(g["weight"]) / 100 for g in cfg["goals"]]
    eta = [0 if x == y else None for x, y in zip(accounts, targets)]
    fee_ratio = Decimal(cfg["feeBps"]) / 10000
    records = []
    debt = Decimal(0)
    cumulative = 0

    def cents(x):
        return int(x * 100)

    for ix in range(cfg["horizonMonths"]):
        month, income, home, basic, extra = matrix[ix % 12]
        fixed = home + basic + extra
        spend = fixed + sum(values)
        net = income - spend
        cumulative += net
        spare = Decimal(net) - debt
        debt = max(-spare, 0)
        funds = max(spare, Decimal(0))
        charge = (fee_ratio * funds).quantize(cent, rounding=ROUND_HALF_UP)
        actual = funds - charge
        parts = [int(actual * p * 100) * cent for p in shares[:-1]]
        parts.append(actual - sum(parts))
        before = accounts[:]
        accounts = [min(t, a+p) for t, a, p in zip(targets, before, parts)]
        pool = actual - sum(accounts) + sum(before)
        for j, target in enumerate(targets):
            add = min(pool, target-accounts[j])
            accounts[j] += add
            pool -= add
            if accounts[j] >= target and eta[j] is None:
                eta[j] = ix+1
        credited = [cents(x-y) for x, y in zip(accounts, before)]
        require(sum(credited) + cents(pool) + cents(charge) == cents(funds), "cash conservation")
        if ix < 12:
            records.append(dict(month=month, income=cents(income), fixed=cents(fixed),
                                extra=cents(extra), flex=cents(sum(values)), spend=cents(spend),
                                net=cents(net), cumulative=cents(cumulative), gap=cents(debt),
                                usable=cents(funds), fee=cents(charge), amounts=credited,
                                excess=cents(pool), balance=list(map(cents, accounts))))
    return dict(months=records, end=records[-1]["balance"], eta=eta,
                spend=sum(m["spend"] for m in records), net=records[-1]["cumulative"],
                fees=sum(m["fee"] for m in records), gap=records[-1]["gap"],
                excess=sum(m["excess"] for m in records))


def cases(matrix,cfg):
    choices = {p["id"]: p["budget"] for p in cfg["plans"]}
    choices.update(edit=[3100, 1400, 1000], low=[1200, 0, 0], high=[6800, 4800, 4300],
                   odd=[2900, 1300, 500])
    return {key: dict(budget=budget, **simulate(matrix, cfg, budget)) for key, budget in choices.items()}


def main():
    matrix, cfg = read_inputs()
    totals = tuple(sum(col) for col in zip(*matrix))[1:]
    require(totals == (253500, 62400, 47450, 18130), "incorrect source totals")
    print(f"income/housing/essentials/one_off CNY: {totals}")
    results = cases(matrix, cfg)
    frozen = json.loads((BASE / "rubric" / "expected.json").read_text(encoding="utf-8"))
    require(set(results)==set(frozen), "case list")
    for name, case in results.items():
        require(case == frozen[name], f"fixture mismatch: {name}")
        print(f"{name}: annual_net={case['net']} fee={case['fees']} end={case['end']} eta={case['eta']}")
    year = results["balance"]
    require(year["net"] == 100 * (253500-62400-47450-18130-12*5000), "annual check")
    require(year["months"][0]["amounts"] == [344137, 206482, 137656], "January split")
    require(year["months"][8]["gap"] == 55000 and year["months"][9]["fee"] == 1403, "gap and rounding")
    require(year["end"] == [3000000, 6000000, 4835617] and year["eta"] == [6,12,25], "goals")
    print("PASS: input copies / totals / 7 x 12 monthly results / 120-month cap / conservation")


if __name__ == "__main__":
    main()
