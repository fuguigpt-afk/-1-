#!/usr/bin/env python3
"""车源台账 KPI：毛利、毛利率、在库天数、资金占用。

用法：
    python3 compute_kpi.py 车源台账.csv > 车源_KPI.csv
    python3 compute_kpi.py 车源台账.csv --today 2026-12-03

输入列：车源ID,品牌,型号,收车价(万),整备费(万),运费(万),卖价(万),收车日,卖出日,状态
卖出日为空或状态含"在库"时，按 --today 计算在库天数、毛利留空。
"""
import csv
import sys
from datetime import date


def num(raw):
    if raw is None:
        return 0.0
    s = str(raw).replace(",", "").replace("万", "").replace("￥", "").strip()
    try:
        return float(s)
    except ValueError:
        return 0.0


def d(raw):
    if not raw:
        return None
    s = str(raw).strip().replace("/", "-").replace(".", "-")
    parts = s.split("-")
    if len(parts) == 3:
        return date(int(parts[0]), int(parts[1]), int(parts[2]))
    return None


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    today = date.today()
    if "--today" in sys.argv:
        today = d(sys.argv[sys.argv.index("--today") + 1]) or today

    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print("CSV 为空", file=sys.stderr)
        return 1

    total_cost = total_profit = 0.0
    days_list = []
    in_stock = 0

    for r in rows:
        buy = num(r.get("收车价(万)"))
        prep = num(r.get("整备费(万)"))
        freight = num(r.get("运费(万)"))
        sell = num(r.get("卖价(万)"))
        cost = buy + prep + freight
        start = d(r.get("收车日"))
        end = d(r.get("卖出日"))
        sold = bool(end) and "在库" not in str(r.get("状态", ""))

        if sold:
            profit = sell - cost
            margin = profit / sell * 100 if sell else 0
            days = (end - start).days if start else None
        else:
            profit, margin, days = None, None, ((today - start).days if start else None)
            in_stock += 1

        r["毛利(万)"] = "" if profit is None else round(profit, 2)
        r["毛利率%"] = "" if margin is None else round(margin, 1)
        r["在库天数"] = "" if days is None else days
        r["资金占用(万·天)"] = "" if days is None else round(cost * days, 1)

        total_cost += cost
        if profit is not None:
            total_profit += profit
        if days is not None:
            days_list.append(days)

    fields = list(rows[0].keys())
    for e in ("毛利(万)", "毛利率%", "在库天数", "资金占用(万·天)"):
        if e not in fields:
            fields.append(e)

    w = csv.DictWriter(sys.stdout, fieldnames=fields, extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)

    avg_days = sum(days_list) / len(days_list) if days_list else 0
    print(
        f"[compute_kpi] 台账 {len(rows)} 台｜总投入 {total_cost:.2f} 万｜"
        f"已实现毛利 {total_profit:.2f} 万｜平均在库 {avg_days:.0f} 天｜在库 {in_stock} 台",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
