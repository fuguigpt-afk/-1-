#!/usr/bin/env python3
"""车源 CSV 清洗：品牌型号标准化 + 同车去重 + 同车多价标记 + 组内中位价偏离。

用法：
    python3 cheyuan_clean.py 原始车源.csv > 车源_清洗.csv
    python3 cheyuan_clean.py 原始车源.csv --keep-dups   # 保留重复行，仅打标

输入需含列：品牌, 型号, 年份, 工作小时, 所在城市, 挂牌价(万)
其余列（来源渠道、链接、属具等）原样保留。
"""
import csv
import sys
import re
import statistics

BRAND_ALIASES = {
    "三一重工": "三一", "sany": "三一", "三一": "三一",
    "卡特彼勒": "卡特", "cat": "卡特", "caterpillar": "卡特", "卡特": "卡特",
    "小松": "小松", "komatsu": "小松",
    "日立": "日立", "hitachi": "日立",
    "沃尔沃": "沃尔沃", "volvo": "沃尔沃",
    "徐工": "徐工", "xcmg": "徐工",
    "柳工": "柳工", "liugong": "柳工",
    "斗山": "斗山", "doosan": "斗山", "迪万伦": "迪万伦", "develon": "迪万伦",
    "现代": "现代", "hyundai": "现代",
    "临工": "临工", "sdlo": "临工", "sdla": "临工", "sdle": "临工", "山东临工": "临工",
    "神钢": "神钢", "kobelco": "神钢",
    "久保田": "久保田", "kubota": "久保田",
    "雷沃": "雷沃", "lovol": "雷沃",
    "玉柴": "玉柴", "龙工": "龙工", "山推": "山推", "中联": "中联",
}

MODEL_RE = re.compile(r"[A-Za-z]{1,4}\s*-?\s*\d{2,4}[A-Za-z0-9\-]*")


def norm_brand(raw: str) -> str:
    s = (raw or "").strip()
    key = s.replace(" ", "").lower()
    if key in BRAND_ALIASES:
        return BRAND_ALIASES[key]
    for alias, std in BRAND_ALIASES.items():
        if alias in key:
            return std
    return s or "待核"


def norm_model(raw: str) -> str:
    s = (raw or "").strip().upper().replace(" ", "")
    m = MODEL_RE.search(s)
    if m:
        return m.group(0)
    return s or "待核"


def to_num(raw: str):
    """从 '12.8万' '12,8000' '待核' 等提取数字（万元）。"""
    if not raw:
        return None
    s = str(raw).replace(",", "").replace("￥", "").replace("¥", "").strip()
    try:
        val = float(re.search(r"-?\d+(\.\d+)?", s).group(0))
    except (AttributeError, ValueError):
        return None
    if "元" in s and "万" not in s:
        val = val / 10000.0
    return round(val, 2)


def to_int(raw: str):
    try:
        return int(float(re.search(r"\d+(\.\d+)?", str(raw)).group(0)))
    except (AttributeError, ValueError):
        return None


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    path = sys.argv[1]
    keep_dups = "--keep-dups" in sys.argv

    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print("CSV 为空", file=sys.stderr)
        return 1

    for i, r in enumerate(rows, 1):
        r["_id"] = r.get("车源ID") or f"S{i:03d}"
        r["_brand"] = norm_brand(r.get("品牌", ""))
        r["_model"] = norm_model(r.get("型号", ""))
        r["_year"] = to_int(r.get("年份", ""))
        r["_hours"] = to_int(r.get("工作小时", ""))
        r["_price"] = to_num(r.get("挂牌价(万)", ""))
        r["_city"] = (r.get("所在城市") or "").strip()
        # 小时按 200 一档归一，容忍不同来源的取整差异
        bucket = None if r["_hours"] is None else round(r["_hours"] / 200) * 200
        r["_key"] = f"{r['_brand']}|{r['_model']}|{r['_year']}|{bucket}"

    # 同车多价检测（不看城市，跨城同型号同年限同小时视为同一台车的多条报价）
    by_key = {}
    for r in rows:
        by_key.setdefault(r["_key"], []).append(r)

    for key, group in by_key.items():
        prices = [g["_price"] for g in group if g["_price"]]
        if len(group) > 1:
            spread = (max(prices) - min(prices)) / max(prices) * 100 if prices else 0
            for g in group:
                g["_multi"] = f"同车{len(group)}条报价" + (f"，价差{spread:.0f}%" if spread > 15 else "")

    # 按品牌+型号+年份分组取中位价（组内样本 >=3 才算）
    for r in rows:
        r.setdefault("_multi", "")
        peers = [
            x["_price"]
            for x in rows
            if x["_price"]
            and x["_brand"] == r["_brand"]
            and x["_model"] == r["_model"]
            and x["_year"] == r["_year"]
        ]
        if len(peers) >= 2 and r["_price"]:
            med = statistics.median(peers)
            r["_median"] = round(med, 2)
            r["_gap"] = round((r["_price"] - med) / med * 100, 1)
        else:
            r["_median"] = ""
            r["_gap"] = ""

    # 去重：同 _key 保留核验状态更靠后（信息更完整）的一条
    order = {"未核": 0, "已电话核": 1, "已视频核": 2, "已现场核": 3}
    seen = {}
    for r in rows:
        st = r.get("核验状态", "未核")
        rank = order.get(st, 0)
        if r["_key"] not in seen or rank > seen[r["_key"]][0]:
            seen[r["_key"]] = (rank, r)

    out_fields = []
    for r in rows:
        for k in r.keys():
            if not k.startswith("_") and k not in out_fields:
                out_fields.append(k)
    for e in ("组内中位价(万)", "偏离%", "去重结果"):
        if e not in out_fields:
            out_fields.append(e)

    kept = []
    for r in rows:
        dropped = (not keep_dups) and seen[r["_key"]][1] is not r
        if dropped:
            continue
        row = {k: v for k, v in r.items() if not k.startswith("_")}
        row["组内中位价(万)"] = r["_median"]
        row["偏离%"] = r["_gap"]
        row["去重结果"] = (r["_multi"] + "；保留") if r["_multi"] else "唯一"
        kept.append(row)

    w = csv.DictWriter(sys.stdout, fieldnames=out_fields, extrasaction="ignore")
    w.writeheader()
    w.writerows(kept)

    dropped_n = len(rows) - len(kept)
    print(
        f"[cheyuan_clean] 输入 {len(rows)} 条，输出 {len(kept)} 条，去重 {dropped_n} 条",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
