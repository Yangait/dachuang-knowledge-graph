# -*- coding: utf-8 -*-
"""根据图谱 JSON 和专题布局生成知识数据总表、全清单与专题明细。"""
import ast
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "六门课关系网_v1" / "data" / "knowledge-graph.json"
TOPIC_TS = ROOT / "六门课关系网_v1" / "src" / "graph" / "topicLayout.ts"
XLSX = ROOT / "知识数据总表.xlsx"
MD = ROOT / "知识数据清单.md"
THEME_MD = ROOT / "专题明细.md"

data = json.loads(SRC.read_text(encoding="utf-8"))

COURSE = {c["id"]: c for c in data["courses"]}
DOMAIN = {d["id"]: d["label"] for d in data["domains"]}
NODE = {n["id"]: n for n in data["nodes"]}
SOURCE = {s["id"]: s for s in data["sources"]}
TYPE = data["relation_types"]
ORIGIN = {"retained": "原图保留", "refined": "原图修订", "added": "本轮补充"}
KIND = {"module": "模块", "concept": "知识点", "detail": "细分知识点"}

for cid, course in COURSE.items():
    NODE[f"course.{cid}"] = {
        "id": f"course.{cid}", "label": course["label"], "kind": "course",
        "course": cid, "parent": f"domain.{course['domain']}", "aliases": [],
        "original_labels": [], "source_refs": [], "origin": "runtime",
    }
for domain_id, label in DOMAIN.items():
    NODE[f"domain.{domain_id}"] = {
        "id": f"domain.{domain_id}", "label": label, "kind": "domain",
        "course": "", "parent": "", "aliases": [], "original_labels": [],
        "source_refs": [], "origin": "runtime",
    }

children = defaultdict(list)
for node in data["nodes"]:
    children[node["parent"]].append(node["id"])

degree = Counter()
for relation in data["relations"]:
    degree[relation["source"]] += 1
    degree[relation["target"]] += 1

def module_of(node_id):
    seen = set()
    current = NODE.get(node_id)
    while current and current["kind"] not in ("module", "course") and current["id"] not in seen:
        seen.add(current["id"])
        current = NODE.get(current["parent"])
    return current["id"] if current else ""

def path_of(node_id):
    out, seen, current = [], set(), NODE.get(node_id)
    while current and current["id"] not in seen:
        seen.add(current["id"])
        out.append(current["label"])
        current = NODE.get(current["parent"])
    return " / ".join(reversed(out))

def sources_text(ids):
    return "；".join(SOURCE.get(i, {}).get("title", i) for i in dict.fromkeys(ids or []))

def course_label(cid):
    return COURSE.get(cid, {}).get("label", cid)

stats = data["stats"]
errors = []

# ---------- 一致性自检 ----------
if len(data["nodes"]) != stats["modules"] + stats["knowledge_points"]:
    errors.append(f"节点数不符：{len(data['nodes'])} vs {stats['modules']}+{stats['knowledge_points']}")
if len(data["relations"]) != stats["semantic_relations"]:
    errors.append(f"关系数不符：{len(data['relations'])} vs {stats['semantic_relations']}")
cross = sum(1 for r in data["relations"] if r["cross_course"])
if cross != stats["cross_course_relations"]:
    errors.append(f"跨课关系数不符：{cross} vs {stats['cross_course_relations']}")
for r in data["relations"]:
    if r["source"] not in NODE or r["target"] not in NODE:
        errors.append(f"关系端点不存在：{r['id']}")
    if r["source"] == r["target"]:
        errors.append(f"自环：{r['id']}")
    for ref in r["source_refs"]:
        if ref not in SOURCE:
            errors.append(f"来源不存在：{r['id']} -> {ref}")
for n in data["nodes"]:
    if n["parent"] not in NODE:
        errors.append(f"父节点不存在：{n['id']} -> {n['parent']}")
    if n["parent"].startswith("course.") and NODE[n["parent"]]["course"] != n["course"]:
        errors.append(f"父节点课程不一致：{n['id']}")
    for ref in n["source_refs"]:
        if ref not in SOURCE:
            errors.append(f"来源不存在：{n['id']} -> {ref}")
if len({r["id"] for r in data["relations"]}) != len(data["relations"]):
    errors.append("关系 ID 重复")
if len({n["id"] for n in data["nodes"]}) != len(data["nodes"]):
    errors.append("节点 ID 重复")

origin_count = Counter(n["origin"] for n in data["nodes"])
no_condition = sum(1 for r in data["relations"] if not r.get("condition"))
no_alias = sum(1 for n in data["nodes"] if not n["aliases"])
nodes_by_label = defaultdict(list)
for n in data["nodes"]:
    nodes_by_label[n["label"]].append(n)
dup_labels = {label: {n["id"] for n in members} for label, members in nodes_by_label.items()
              if len({n["course"] for n in members}) > 1}
groups = [set(g["node_ids"]) for g in data["concept_groups"]]
ungrouped_dups = [label for label, ids in dup_labels.items() if not any(ids <= group for group in groups)]
isolated_points = [n for n in data["nodes"] if n["kind"] != "module" and degree.get(n["id"], 0) == 0]
isolated_modules = sum(n["kind"] == "module" and not degree[n["id"]] for n in data["nodes"])
directed_count = sum(r["directed"] for r in data["relations"])
undirected_count = len(data["relations"]) - directed_count

# ---------- 专题：阶段顺序来自 src/graph/topicLayout.ts，成员与关系来自 JSON ----------
def parse_topic_plans(path):
    content = path.read_text(encoding="utf-8")
    topic_object = re.search(r"^export const topicPlans\b[^=]*=\s*\{(.*?)^\}", content, re.M | re.S)
    if not topic_object:
        raise ValueError(f"找不到专题排版定义 topicPlans：{path}")
    literal = r"""(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")"""
    section_pattern = re.compile(rf"\bsection\(\s*({literal})\s*,\s*({literal})\s*\)")
    plans = {}
    for tid, body in re.findall(r"^\s*([\w]+):\s*\{(.*?)^\s*\},", topic_object[1], re.M | re.S):
        reading = re.search(rf"\breading:\s*({literal})", body)
        if not reading:
            raise ValueError(f"专题 {tid} 缺少阅读顺序")
        plans[tid] = {
            "reading": ast.literal_eval(reading[1]),
            "sections": [(ast.literal_eval(name), ast.literal_eval(nodes).split())
                         for name, nodes in section_pattern.findall(body)],
        }
    return plans

plans = parse_topic_plans(TOPIC_TS)
themes = []
for t in data["themes"]:
    members = list(t["node_ids"])
    member_set = set(members)
    inner = [r for r in data["relations"] if r["source"] in member_set and r["target"] in member_set]
    plan = plans[t["id"]]
    section_of, order = {}, {}
    for si, (title, ids) in enumerate(plan["sections"]):
        for ni, nid in enumerate(ids):
            section_of[nid] = ("主线：" + title, si)
            order[nid] = ni
    main_ids = set(section_of)
    branch_ids = set()
    for bi, b in enumerate(t.get("support_branches", []), start=len(plan["sections"])):
        for ni, nid in enumerate(b["node_ids"]):
            branch_ids.add(nid)
            if nid not in section_of:
                section_of[nid] = (f"支撑：{b['title']}", bi)
                order[nid] = ni
    unknown = [nid for nid in members if nid not in section_of]
    if unknown:
        errors.append(f"专题 {t['id']} 有未归类节点：{unknown}")
    if set(section_of) - member_set:
        errors.append(f"专题 {t['id']} 的排版计划包含非成员：{sorted(set(section_of) - member_set)}")
    inner_degree = Counter()
    for r in inner:
        inner_degree[r["source"]] += 1
        inner_degree[r["target"]] += 1
    themes.append({
        "id": t["id"], "title": t["title"], "note": t["note"], "reading": plan["reading"],
        "members": members, "inner": inner, "sections": plan["sections"],
        "branches": t.get("support_branches", []),
        "section_of": section_of, "order": order,
        "inner_degree": inner_degree,
        "main_count": len(main_ids),
        "support_count": len(branch_ids - main_ids),
        "overlap_count": len(branch_ids & main_ids),
    })


# ---------- 汇总 ----------
per_course = []
for cid, course in COURSE.items():
    modules = [n for n in data["nodes"] if n["course"] == cid and n["kind"] == "module"]
    concepts = [n for n in data["nodes"] if n["course"] == cid and n["kind"] != "module"]
    details = [n for n in concepts if n["kind"] == "detail"]
    per_course.append({
        "课程": course["label"], "ID": cid, "领域": DOMAIN.get(course["domain"], course["domain"]),
        "模块": len(modules), "知识点": len(concepts), "其中细分": len(details),
        "有向起点": sum(r["directed"] and NODE[r["source"]]["course"] == cid for r in data["relations"]),
        "有向终点": sum(r["directed"] and NODE[r["target"]]["course"] == cid for r in data["relations"]),
        "无向关系": sum(not r["directed"] and cid in (NODE[r["source"]]["course"], NODE[r["target"]]["course"])
                       for r in data["relations"]),
        "跨课关系": sum(1 for r in data["relations"] if r["cross_course"] and
                      (NODE[r["source"]]["course"] == cid or NODE[r["target"]]["course"] == cid)),
        "颜色": course["color"],
    })

NO_FILTER = "知识内容取自 data/knowledge-graph.json。专题阶段和阅读顺序取自 src/graph/topicLayout.ts。"
same_label_summary = f"{len(dup_labels)} 组" + "".join(f" · {label}" for label in dup_labels)
if ungrouped_dups:
    same_label_summary += "。尚未对齐到同一概念组的名称有" + "、".join(ungrouped_dups) + "。"
if errors:
    raise ValueError("清单自检失败：" + "；".join(errors))

# ---------- Excel ----------
HEAD_FILL = PatternFill("solid", fgColor="1F3864")
HEAD_FONT = Font(bold=True, color="FFFFFF", size=11)
TITLE_FONT = Font(bold=True, size=14)
THIN = Side(style="thin", color="D9D9D9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

def sheet(wb, title, headers, rows, widths, first=False, wrap_cols=(), freeze="A2"):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title
    ws.append(headers)
    for cell in ws[1]:
        cell.fill = HEAD_FILL
        cell.font = HEAD_FONT
        cell.alignment = Alignment(vertical="center", horizontal="center", wrap_text=True)
        cell.border = BORDER
    ws.row_dimensions[1].height = 30
    for row in rows:
        ws.append(row)
    for idx, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width
    if freeze:
        ws.freeze_panes = freeze
    if rows:
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{len(rows) + 1}"
    for row in ws.iter_rows(min_row=2, max_row=len(rows) + 1):
        for cell in row:
            cell.alignment = Alignment(vertical="top", wrap_text=(cell.column in wrap_cols))
            cell.border = BORDER
    return ws

wb = Workbook()

# 说明
ws = wb.active
ws.title = "说明"
ws["A1"] = f"{data['title']} · 数据总表"
ws["A1"].font = TITLE_FONT
ws.column_dimensions["A"].width = 26
ws.column_dimensions["B"].width = 96
lines = [
    ("数据文件", SRC.relative_to(ROOT).as_posix()),
    ("文件大小 / 版本", f"{SRC.stat().st_size:,} 字节 · schema {data['schema_version']} · 数据版本 {data['version']}"),
    ("课程", f"{len(data['courses'])} 门：" + "、".join(c["label"] for c in data["courses"])),
    ("节点", f"{len(data['nodes'])} 个 = {stats['modules']} 个模块 + {stats['knowledge_points']} 个知识点"
             f"（其中细分知识点 {sum(1 for n in data['nodes'] if n['kind'] == 'detail')} 个）。"
             f"网站另生成 {len(COURSE)} 个课程节点，共 {len(data['nodes']) + len(COURSE)} 个图节点。"),
    ("关系", f"{len(data['relations'])} 条语义关系，其中跨课程 {cross} 条。"),
    ("层级", f"数据节点的 parent 字段记录 {len(data['nodes'])} 条层级归属。"),
    ("来源", f"{len(data['sources'])} 条参考文献/教材，每条关系与节点都带 source_refs"),
    ("专题", f"{len(data['themes'])} 个：各含 node_ids（成员）、support_branches（支撑分支）与阅读顺序"),
    ("修订", f"{len(data['changes'])} 条记录，说明对原图内容的修正与补充"),
    ("节点来源构成", "、".join(f"{ORIGIN.get(k, k)} {v} 个" for k, v in origin_count.items())),
    ("关系方向", f"有向 {directed_count} 条，以箭头指示方向。无向 {undirected_count} 条，两端顺序仅用于存储。"),
    ("没有语义边的知识点", f"{len(isolated_points)} 个" + "".join(f" · {n['label']}（{n['id']}）" for n in isolated_points)),
    ("没有语义边的模块", f"{isolated_modules} 个"),
    ("同名不同课", same_label_summary),
    ("需要复核的缺口", f"{no_condition} 条关系没有填“条件/边界”；{no_alias} 个节点没有别名（可用别名搜索的只有 {len(data['nodes']) - no_alias} 个）"),
    ("自检结果", "未发现问题" if not errors else "；".join(errors)),
    ("说明", NO_FILTER),
]
for name, value in lines:
    ws.append([name, value])
for row in ws.iter_rows(min_row=2, max_row=len(lines) + 1):
    row[0].font = Font(bold=True)
    row[0].alignment = Alignment(vertical="top")
    row[1].alignment = Alignment(vertical="top", wrap_text=True)

# 课程
sheet(wb, "课程", ["课程", "ID", "领域", "模块数", "知识点数", "其中细分", "有向起点", "有向终点", "无向关系", "跨课关系", "图例色"],
      [[c["课程"], c["ID"], c["领域"], c["模块"], c["知识点"], c["其中细分"], c["有向起点"], c["有向终点"], c["无向关系"], c["跨课关系"], c["颜色"]] for c in per_course],
      [14, 8, 12, 10, 10, 10, 11, 11, 11, 11, 12])

# 模块
module_rows = []
for n in data["nodes"]:
    if n["kind"] != "module":
        continue
    kids = children[n["id"]]
    module_rows.append([
        course_label(n["course"]), n["id"], n["label"], len(kids),
        sum(1 for k in kids if NODE[k]["kind"] == "detail"),
        ORIGIN.get(n["origin"], n["origin"]),
        "；".join(n["original_labels"]), sources_text(n["source_refs"]),
    ])
module_rows.sort(key=lambda r: (r[0], r[2]))
sheet(wb, f"模块({len(module_rows)})", ["课程", "模块ID", "模块名称", "直属下级", "其中细分", "来源标记", "原图标签", "依据"],
      module_rows, [13, 26, 30, 9, 9, 11, 26, 40], wrap_cols=(7, 8))

# 知识点
node_rows = []
for n in data["nodes"]:
    if n["kind"] == "module":
        continue
    parent = NODE.get(n["parent"], {})
    node_rows.append([
        course_label(n["course"]), n["id"], n["label"], KIND.get(n["kind"], n["kind"]),
        parent.get("label", ""), n["parent"], path_of(n["id"]),
        ORIGIN.get(n["origin"], n["origin"]),
        "；".join(n["aliases"]), "；".join(n["original_labels"]),
        len(n["source_refs"]), sources_text(n["source_refs"]), degree.get(n["id"], 0),
    ])
node_rows.sort(key=lambda r: (r[0], r[5], r[2]))
sheet(wb, f"知识点({len(node_rows)})", ["课程", "ID", "名称", "类型", "上级", "上级ID", "完整路径", "来源标记",
                         "别名", "原图标签", "依据数", "依据", "关系数"],
      node_rows, [13, 30, 22, 11, 22, 30, 46, 10, 30, 26, 7, 44, 7], wrap_cols=(7, 9, 10, 12))

# 关系
rel_rows = []
for r in data["relations"]:
    rel_rows.append([
        r["id"], TYPE.get(r["type"], r["type"]), r["type"],
        NODE[r["source"]]["label"], r["source"], course_label(NODE[r["source"]]["course"]),
        NODE[r["target"]]["label"], r["target"], course_label(NODE[r["target"]]["course"]),
        "有向 →" if r["directed"] else "无向 —",
        "是" if r["cross_course"] else "否",
        r["label"], r.get("condition", ""), sources_text(r["source_refs"]),
        len(r["source_refs"]),
    ])
rel_rows.sort(key=lambda r: r[0])
sheet(wb, f"关系({len(rel_rows)})", ["ID", "类型", "类型键", "源节点", "源ID", "源课程", "目标节点", "目标ID", "目标课程",
                       "方向", "跨课", "关系说明", "条件/边界", "依据", "依据数"],
      rel_rows, [9, 10, 18, 24, 28, 12, 24, 28, 12, 9, 6, 40, 44, 40, 7],
      wrap_cols=(12, 13, 14))

# 来源
sheet(wb, f"来源({len(data['sources'])})", ["ID", "标题", "URL", "说明"],
      [[s["id"], s["title"], s["url"], s["note"]] for s in data["sources"]],
      [22, 44, 62, 70], wrap_cols=(2, 3, 4))

# 专题
theme_rows = []
for t in themes:
    inner = t["inner"]
    courses = sorted({NODE[i]["course"] for i in t["members"]})
    theme_rows.append([
        t["id"], t["title"], t["note"], len(t["members"]), len(inner),
        sum(1 for r in inner if r["cross_course"]),
        t["main_count"], t["support_count"],
        len(t["sections"]), len(t["branches"]),
        "、".join(course_label(c) for c in courses),
        "；".join(f"{NODE[b['anchor']]['label']}→{b['title']}({len(b['node_ids'])})" for b in t["branches"]),
        t["reading"],
    ])
sheet(wb, f"专题({len(themes)})", ["ID", "专题", "说明", "成员节点", "内部关系", "其中跨课", "主线节点", "仅支撑节点",
                     "阶段数", "支撑分支数", "覆盖课程", "支撑分支（锚点→分支）", "阅读顺序说明"],
      theme_rows, [18, 26, 54, 9, 9, 9, 9, 9, 7, 9, 38, 56, 56], wrap_cols=(3, 11, 12, 13))

# 专题 · 知识点
theme_node_rows = []
for t in themes:
    for nid in t["members"]:
        node = NODE[nid]
        section, si = t["section_of"][nid]
        anchor = ""
        if section.startswith("支撑："):
            for b in t["branches"]:
                if nid in b["node_ids"]:
                    anchor = NODE[b["anchor"]]["label"]
                    break
        theme_node_rows.append([
            t["title"], section, "支撑" if section.startswith("支撑：") else "主线",
            si + 1, t["order"][nid] + 1, course_label(node.get("course", "")), nid, node["label"],
            KIND.get(node["kind"], node.get("kind", "")), anchor,
            t["inner_degree"].get(nid, 0), degree.get(nid, 0),
            sources_text(node.get("source_refs", [])),
        ])
sheet(wb, f"专题-知识点({len(theme_node_rows)})", ["专题", "归属（阶段/分支）", "角色", "阶段序号", "行序号", "课程", "ID", "名称",
                              "类型", "锚点", "专题内关系数", "全局关系数", "依据"],
      theme_node_rows, [26, 24, 6, 8, 7, 13, 30, 22, 11, 16, 11, 10, 40], wrap_cols=(13,))

# 专题 · 关系
theme_rel_rows = []
for t in themes:
    for r in sorted(t["inner"], key=lambda x: x["id"]):
        theme_rel_rows.append([
            t["title"], r["id"], TYPE.get(r["type"], r["type"]),
            NODE[r["source"]]["label"], r["source"], course_label(NODE[r["source"]]["course"]),
            NODE[r["target"]]["label"], r["target"], course_label(NODE[r["target"]]["course"]),
            "有向 →" if r["directed"] else "无向 —",
            "是" if r["cross_course"] else "否",
            r["label"], r.get("condition", ""), sources_text(r["source_refs"]),
        ])
sheet(wb, f"专题-关系({len(theme_rel_rows)})", ["专题", "关系ID", "类型", "源节点", "源ID", "源课程", "目标节点", "目标ID", "目标课程",
                            "方向", "跨课", "关系说明", "条件/边界", "依据"],
      theme_rel_rows, [26, 9, 10, 22, 28, 12, 22, 28, 12, 9, 6, 38, 40, 38], wrap_cols=(12, 13, 14))

# 概念组
sheet(wb, f"概念组({len(data['concept_groups'])})", ["ID", "名称", "节点数", "说明", "节点"],
      [[g["id"], g["label"], len(g["node_ids"]), g["note"],
        "；".join(f"{i} {NODE[i]['label']}" for i in g["node_ids"])] for g in data["concept_groups"]],
      [18, 20, 8, 50, 70], wrap_cols=(4, 5))

# 修订
sheet(wb, f"修订记录({len(data['changes'])})", ["#", "类别", "课程", "原内容", "修订后", "理由", "依据"],
      [[i + 1, c.get("category", ""), course_label(c.get("course", "")), c.get("original", ""),
        c.get("revision", ""), c.get("reason", ""), sources_text(c.get("source_refs", []))]
       for i, c in enumerate(data["changes"])],
      [5, 12, 12, 46, 46, 44, 40], wrap_cols=(4, 5, 6, 7))

wb.save(XLSX)

# ---------- Markdown ----------
out = []
w = out.append
w(f"# {data['title']} · 数据全清单\n")
w(f"> 图谱数据来自 `{SRC.relative_to(ROOT).as_posix()}`"
  f"（{SRC.stat().st_size:,} 字节，schema {data['schema_version']}，数据版本 {data['version']}）。")
w("> 专题的阶段与阅读顺序取自 `src/graph/topicLayout.ts`。\n")
w("## 一、总览\n")
w("| 项目 | 数量 |\n| --- | ---: |")
w(f"| 领域 | {len(data['domains'])} |")
w(f"| 课程 | {len(data['courses'])} |")
w(f"| 模块 | {stats['modules']} |")
w(f"| 知识点 | {stats['knowledge_points']}（其中细分 {sum(1 for n in data['nodes'] if n['kind'] == 'detail')}） |")
w(f"| 语义关系 | {len(data['relations'])}（跨课 {cross}） |")
w(f"| 层级归属（parent 派生，不占关系表） | {len(data['nodes'])} |")
w(f"| 来源文献 | {len(data['sources'])} |")
w(f"| 专题 | {len(data['themes'])} |")
w(f"| 修订记录 | {len(data['changes'])} |")
w(f"| 节点来源构成 | {'、'.join(f'{ORIGIN.get(k, k)} {v}' for k, v in origin_count.items())} |")
w(f"| 关系方向 | 有向 {directed_count} · 无向 {undirected_count} |")
w(f"| 没有语义边的知识点 | {len(isolated_points)} 个" + "".join(f" · {n['label']}" for n in isolated_points) + " |")
w(f"| 没有语义边的模块 | {isolated_modules} 个 |")
w(f"| 同名不同课 | {same_label_summary} |")
w(f"| 待复核缺口 | {no_condition} 条关系未填条件；{no_alias} 个节点无别名 |")
w(f"| 自检 | {'通过，未发现端点缺失、自环、悬空来源或重复 ID' if not errors else '；'.join(errors)} |\n")

w("### 各门课分布\n")
w("| 课程 | 领域 | 模块 | 知识点 | 细分 | 有向起点 | 有向终点 | 无向关系 | 跨课 |\n| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
for c in per_course:
    w(f"| {c['课程']} | {c['领域']} | {c['模块']} | {c['知识点']} | {c['其中细分']} | {c['有向起点']} | {c['有向终点']} | {c['无向关系']} | {c['跨课关系']} |")
w("")

w("## 二、知识点（按 课程 → 模块 → 知识点 全列）\n")
for oc in data["courses"]:
    cid = oc["id"]
    w(f"### {oc['label']}（{cid}）· {DOMAIN.get(oc['domain'], '')}\n")
    for m in [n for n in data["nodes"] if n["course"] == cid and n["kind"] == "module"]:
        w(f"**{m['label']}** `{m['id']}` · 依据：{sources_text(m['source_refs'])}\n")
        for kid in children[m["id"]]:
            k = NODE[kid]
            bits = [f"- `{k['id']}` **{k['label']}**"]
            if k["kind"] == "detail":
                bits.append("（细分）")
            if k.get("aliases"):
                bits.append("别名：" + "、".join(k["aliases"]))
            if k.get("original_labels"):
                bits.append("原图：" + "、".join(k["original_labels"]))
            bits.append(f"关系 {degree.get(kid, 0)} 条")
            w("  ".join(bits))
            for sub in children.get(kid, []):
                sk = NODE[sub]
                w(f"  - `{sk['id']}` **{sk['label']}**（细分）· 关系 {degree.get(sub, 0)} 条")
        w("")

w(f"## 三、关系全表（{len(data['relations'])} 条，按课程组合分组）\n")
w("有向关系用 `→` 指示方向。无向关系用 `—` 连接，两个端点的顺序仅用于存储。\n")
course_order = {cid: i for i, cid in enumerate(COURSE)}
by_pair = defaultdict(list)
for r in data["relations"]:
    a, b = NODE[r["source"]]["course"], NODE[r["target"]]["course"]
    by_pair[tuple(sorted((a, b), key=course_order.get))].append(r)
for (a, b) in sorted(by_pair, key=lambda p: (course_order[p[0]], course_order[p[1]])):
    label = f"{course_label(a)} 与 {course_label(b)}" if a != b else f"{course_label(a)} 内部"
    w(f"### {label}（{len(by_pair[(a, b)])} 条）\n")
    for r in sorted(by_pair[(a, b)], key=lambda x: x["id"]):
        arrow = "→" if r["directed"] else "—"
        w(f"- `{r['id']}` {NODE[r['source']]['label']} {arrow} {NODE[r['target']]['label']}"
          f" ｜{TYPE.get(r['type'], r['type'])}｜{r['label']}")
        if r.get("condition"):
            w(f"  - 条件：{r['condition']}")
        w(f"  - 依据：{sources_text(r['source_refs'])}")
    w("")

w(f"## 四、专题（{len(themes)} 个）\n")
for t in themes:
    support = t["support_count"]
    w(f"### {t['title']} `{t['id']}`\n")
    w(f"{t['note']}\n")
    w(f"成员 {len(t['members'])} 个（阶段 {t['main_count']} + 仅支撑 {support}），"
      f"专题内关系 {len(t['inner'])} 条。完整明细见 `专题明细.md`。\n")
    for title, ids in t["sections"]:
        w(f"- 阶段 **{title}**（{len(ids)}）：" + "、".join(NODE[i]["label"] for i in ids))
    for b in t["branches"]:
        w(f"- 支撑分支 **{b['title']}**（锚点 {NODE[b['anchor']]['label']}）："
          + "、".join(NODE[i]["label"] for i in b["node_ids"]))
    w("")

w("## 五、概念组（按组内说明对照各课知识点）\n")
for g in data["concept_groups"]:
    w(f"- **{g['label']}** `{g['id']}`：" + "、".join(f"{NODE[i]['label']}（{course_label(NODE[i]['course'])}）" for i in g["node_ids"])
      + (f" —— {g['note']}" if g.get("note") else ""))
w("")

w(f"## 六、来源文献（{len(data['sources'])} 条）\n")
for s in data["sources"]:
    w(f"- `{s['id']}` [{s['title']}]({s['url']})" + (f" —— {s['note']}" if s.get("note") else ""))
w("")

w(f"## 七、修订记录（{len(data['changes'])} 条）\n")
w("| # | 类别 | 课程 | 原内容 | 修订后 | 理由 |\n| ---: | --- | --- | --- | --- | --- |")
for i, c in enumerate(data["changes"], 1):
    def esc(x):
        return str(x).replace("|", "\\|").replace("\n", " ")
    w(f"| {i} | {esc(c.get('category', ''))} | {esc(course_label(c.get('course', '')))} | "
      f"{esc(c.get('original', ''))} | {esc(c.get('revision', ''))} | {esc(c.get('reason', ''))} |")
w("")

MD.write_text("\n".join(out), encoding="utf-8")

# ---------- 专题明细.md ----------
membership = Counter(nid for t in themes for nid in t["members"])
multi = {nid: c for nid, c in membership.items() if c > 1}
rel_themes = defaultdict(set)
for t in themes:
    for r in t["inner"]:
        rel_themes[r["id"]].add(t["id"])
shared_rels = sum(1 for ids in rel_themes.values() if len(ids) > 1)

to = []
p = to.append
p(f"# {len(themes)} 个专题 · 知识点与关系明细\n")
p("> 专题成员来自 `data/knowledge-graph.json` 的 `themes[].node_ids`；阶段顺序来自 `src/graph/topicLayout.ts` 的 `topicPlans`；"
  "支撑分支来自 `themes[].support_branches`。")
p("> 关系口径与网站专题视图一致：**两端都在该专题成员内**的语义关系，层级归属（parent）不计入。\n")
p("## 一、总览\n")
p("| 专题 | ID | 成员 | 主线 | 仅支撑 | 专题内关系 | 其中跨课 | 阶段数 | 支撑分支 | 覆盖课程 |")
p("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |")
for t in themes:
    support = t["support_count"]
    courses = sorted({NODE[i]["course"] for i in t["members"]})
    p(f"| {t['title']} | `{t['id']}` | {len(t['members'])} | {t['main_count']} | {support} | {len(t['inner'])} | "
      f"{sum(1 for r in t['inner'] if r['cross_course'])} | {len(t['sections'])} | {len(t['branches'])} | "
      f"{'、'.join(course_label(c) for c in courses)} |")
p(f"\n{len(themes)} 个专题共 {sum(len(t['members']) for t in themes)} 个成员名额，涉及 {len(membership)} 个不同知识点"
  f"（{len(multi)} 个出现在多个专题）；关系 {sum(len(t['inner']) for t in themes)} 条次，"
  f"其中 {shared_rels} 条同时属于多个专题。\n")

p("## 二、逐个专题\n")
for ti, t in enumerate(themes, 1):
    support = t["support_count"]
    courses = sorted({NODE[i]["course"] for i in t["members"]})
    p(f"### {ti}. {t['title']} `{t['id']}`\n")
    p(f"{t['note']}\n")
    p(f"- 成员 **{len(t['members'])}**：主线 {t['main_count']} + 仅支撑 {support}")
    p(f"- 专题内关系 **{len(t['inner'])}** 条（跨课 {sum(1 for r in t['inner'] if r['cross_course'])}）")
    p(f"- 覆盖课程：{'、'.join(course_label(c) for c in courses)}")
    if t["overlap_count"]:
        p(f"- 另有 {t['overlap_count']} 个主线节点也在支撑分支列出，成员数按节点 ID 去重。")
    if t["reading"]:
        p(f"- 阅读顺序：{t['reading']}")
    p("")

    p("#### 主线阶段\n")
    for si, (title, ids) in enumerate(t["sections"]):
        p(f"**阶段 {si + 1}｜{title}**（{len(ids)} 个）\n")
        p("| 节点 | ID | 课程 | 类型 | 专题内关系 | 全局关系 |")
        p("| --- | --- | --- | --- | ---: | ---: |")
        for nid in ids:
            node = NODE[nid]
            p(f"| {node['label']} | `{nid}` | {course_label(node['course'])} | {KIND.get(node['kind'], node['kind'])} | "
              f"{t['inner_degree'].get(nid, 0)} | {degree.get(nid, 0)} |")
        p("")

    if t["branches"]:
        p("#### 支撑分支\n")
        for b in t["branches"]:
            p(f"**{b['title']}**（锚点 {NODE[b['anchor']]['label']}，{len(b['node_ids'])} 个）\n")
            p("| 节点 | ID | 课程 | 类型 | 专题内关系 | 全局关系 |")
            p("| --- | --- | --- | --- | ---: | ---: |")
            for nid in b["node_ids"]:
                node = NODE[nid]
                p(f"| {node['label']} | `{nid}` | {course_label(node['course'])} | {KIND.get(node['kind'], node['kind'])} | "
                  f"{t['inner_degree'].get(nid, 0)} | {degree.get(nid, 0)} |")
            p("")

    p(f"#### 专题内关系（{len(t['inner'])} 条）\n")
    p("| ID | 端点一 | 方向 | 端点二 | 类型 | 关系说明 | 条件/边界 | 依据 |")
    p("| --- | --- | :-: | --- | --- | --- | --- | --- |")
    for r in sorted(t["inner"], key=lambda x: x["id"]):
        arrow = "→" if r["directed"] else "—"
        src, dst = NODE[r["source"]], NODE[r["target"]]
        src_label = src["label"] + (f"（{course_label(src['course'])}）" if src["course"] != dst["course"] else "")
        dst_label = dst["label"] + (f"（{course_label(dst['course'])}）" if src["course"] != dst["course"] else "")
        condition = (r.get("condition") or "—").replace("|", "\\|")
        p(f"| `{r['id']}` | {src_label} | {arrow} | {dst_label} | {TYPE.get(r['type'], r['type'])} | "
          f"{r['label']} | {condition} | {sources_text(r['source_refs'])} |")
    p("")

p("## 三、检查要点\n")
p(f"- 专题成员数合计 {sum(len(t['members']) for t in themes)}，去重后 {len(membership)} 个知识点；"
  f"出现在多个专题的 {len(multi)} 个：")
for nid, c in sorted(multi.items(), key=lambda x: (-x[1], x[0])):
    names = "、".join(t["title"] for t in themes if nid in t["members"])
    p(f"  - {NODE[nid]['label']}（`{nid}`）：{c} 个专题 —— {names}")
p("- 专题成员按节点 ID 区分。各专题的主线、支撑和内部关系数见总览。")
p("")

THEME_MD.write_text("\n".join(to), encoding="utf-8")

print("xlsx:", XLSX, XLSX.stat().st_size)
print("md:", MD, MD.stat().st_size)
print("self-check errors:", errors or "none")
print("nodes:", len(data["nodes"]), "relations:", len(data["relations"]), "sources:", len(data["sources"]))
