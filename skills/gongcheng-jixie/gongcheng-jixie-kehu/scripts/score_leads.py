#!/usr/bin/env python3
"""线索批量打分：7 维评分 -> A/B/C/D 分级 -> 下一步动作与跟进截止日。

用法：
    python3 score_leads.py 线索.csv > 线索_评分.csv
    python3 score_leads.py 线索.csv --base-date 2026-12-03

输入列（缺列自动按 0 分处理）：
线索ID,来源平台,昵称(脱敏),需求机型,预算(万),工况,所在地,决策人,时间紧迫度,资金方式,原始留言
"""
import csv
import re
import sys
from datetime import date, timedelta

SOUTH_CHINA = [
    "惠州", "东莞", "深圳", "广州", "河源", "汕尾", "佛山", "中山", "珠海", "江门",
    "肇庆", "清远", "韶关", "湛江", "茂名", "梅州", "汕头", "潮州", "揭阳", "阳江",
    "云浮", "广东", "华南", "珠三角",
]

URGENT = ["本周", "这周", "7天", "七天", "月底", "急", "马上", "这几天", "明天", "现在", "开工"]
MID_TERM = ["下月", "1个月", "一个月", "年前", "季度"]
COLD = ["不急", "再说", "以后", "了解", "看看"]

DECIDER_BOSS = ["老板", "机主", "包工头", "总经理", "董事长", "公司", "车队", "站长", "厂长"]
DECIDER_MID = ["中介", "同行", "贩子", "出口", "经销商"]
DECIDER_LOW = ["司机", "员工", "打工", "学徒", "学生"]


def text(row, key):
    return (row.get(key) or "").strip()


def score_budget(raw: str) -> int:
    nums = re.findall(r"\d+(?:\.\d+)?", raw.replace(",", ""))
    if not nums:
        return 0
    vals = [float(n) for n in nums]
    if any(3 <= v <= 500 for v in vals):  # 合理的万元区间
        return 20 if ("-" in raw or "~" in raw or "到" in raw or len(vals) >= 2) else 16
    return 0


def score_model(raw: str) -> int:
    if not raw:
        return 0
    if re.search(r"[A-Za-z]{1,4}\s*-?\s*\d{2,4}", raw):  # 明确型号
        return 15
    if re.search(r"\d{1,2}\s*吨|小挖|中挖|大挖|微挖|装载机|吊车|泵车", raw):  # 明确吨位/品类
        return 13
    if any(k in raw for k in ["挖机", "钩机", "工程机械", "设备"]):
        return 6
    return 0


def score_work(raw: str) -> int:
    if not raw or raw in {"待核", "无", "-"}:
        return 0
    if any(
        k in raw
        for k in ["工期", "方", "土方", "矿山", "市政", "拆", "农田", "水利", "隧道", "砂石", "包月", "台班", "出租", "清淤", "复垦"]
    ):
        return 15
    return 8


def score_decider(raw: str) -> int:
    if any(k in raw for k in DECIDER_BOSS):
        return 15
    if any(k in raw for k in DECIDER_MID):
        return 12
    if any(k in raw for k in DECIDER_LOW):
        return 6
    return 5


def score_urgency(raw: str) -> int:
    if not raw:
        return 5
    if any(k in raw for k in COLD):  # 先判"不急/以后/再看看"，避免"不急"命中"急"
        return 3
    if any(k in raw for k in URGENT):
        return 15
    if any(k in raw for k in MID_TERM):
        return 10
    return 5


def score_location(raw: str) -> int:
    if not raw:
        return 3
    if any(k in raw for k in SOUTH_CHINA):
        return 10
    return 5


def score_funds(raw: str) -> int:
    if "全款" in raw or "现金" in raw:
        return 10
    if any(k in raw for k in ["按揭", "分期", "贷款"]):
        return 7 if ("已" in raw or "批" in raw) else 5
    if not raw:
        return 4
    return 6


def grade(total: int, decider: int):
    # 拍不了板的人（个人/员工/学生）最高只能到 B，避免把"培育型"当本周业绩
    if decider < 12 and total >= 75:
        total = 74
    if total >= 75:
        return "A", 2, "48 小时内电话/微信首联：发 2 台匹配车源视频 + 报价，直接约看车"
    if total >= 60:
        return "B", 3, "3 天内跟进：发车况报告 + 同型号对比，抛选择题推进"
    if total >= 45:
        return "C", 7, "7 天培育：发行情简报/成交案例，进朋友圈内容池"
    return "D", 30, "不单独跟进，仅内容触达；有新互动再重新打分"


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    path = sys.argv[1]
    base = date.today()
    if "--base-date" in sys.argv:
        base = date.fromisoformat(sys.argv[sys.argv.index("--base-date") + 1])

    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        print("CSV 为空", file=sys.stderr)
        return 1

    counts = {"A": 0, "B": 0, "C": 0, "D": 0}
    for r in rows:
        parts = {
            "预算": score_budget(text(r, "预算(万)")),
            "机型": score_model(text(r, "需求机型")),
            "工况": score_work(text(r, "工况")),
            "决策人": score_decider(text(r, "决策人")),
            "紧迫度": score_urgency(text(r, "时间紧迫度")),
            "地域": score_location(text(r, "所在地")),
            "资金": score_funds(text(r, "资金方式")),
        }
        total = sum(parts.values())
        g, days, action = grade(total, parts["决策人"])
        if g == "B" and parts["决策人"] < 12:
            action = "3 天内跟进，先确认谁是决策人：" + action
        counts[g] += 1
        r["评分"] = total
        r["分级"] = g
        r["得分明细"] = "/".join(f"{k}{v}" for k, v in parts.items())
        r["下一步动作"] = action
        r["跟进截止日"] = (base + timedelta(days=days)).isoformat()

    fields = list(rows[0].keys())
    for extra in ("评分", "分级", "得分明细", "下一步动作", "跟进截止日"):
        if extra not in fields:
            fields.append(extra)

    w = csv.DictWriter(sys.stdout, fieldnames=fields, extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)
    print(
        f"[score_leads] {len(rows)} 条：A {counts['A']} / B {counts['B']} / C {counts['C']} / D {counts['D']}",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
