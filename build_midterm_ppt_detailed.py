# -*- coding: utf-8 -*-
"""中国矿业大学（北京）项目中期答辩 PPT · 详细版。"""
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

ROOT = Path(r"C:\Users\30275\Desktop\大创二dsh")
ASSETS = ROOT / "ppt_assets"
OUT = ROOT / "中国矿业大学北京-知识关系网-中期答辩-详细版.pptx"

RED = RGBColor(0x87, 0x00, 0x00)
DARK = RGBColor(0x1C, 0x19, 0x17)
CREAM = RGBColor(0xF7, 0xF3, 0xEC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0x6B, 0x62, 0x5B)
GOLD = RGBColor(0xC9, 0xA3, 0x6A)
LINE = RGBColor(0xDE, 0xD5, 0xC8)
SOFT = RGBColor(0xF0, 0xEA, 0xE1)
DARK2 = RGBColor(0x18, 0x14, 0x12)
FONT = "Microsoft YaHei"
TOTAL = 20

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def bg(slide, color):
    fill = slide.background.fill; fill.solid(); fill.fore_color.rgb = color


def rect(slide, x, y, w, h, fill=None, line=None, radius=False, line_w=0.8):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                   Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: shape.fill.background()
    else: shape.fill.solid(); shape.fill.fore_color.rgb = fill
    if line is None: shape.line.fill.background()
    else: shape.line.color.rgb = line; shape.line.width = Pt(line_w)
    if radius:
        try: shape.adjustments[0] = 0.08
        except Exception: pass
    return shape


def oval(slide, x, y, w, h, fill=None, line=None, line_w=1.0):
    shape = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: shape.fill.background()
    else: shape.fill.solid(); shape.fill.fore_color.rgb = fill
    if line is None: shape.line.fill.background()
    else: shape.line.color.rgb = line; shape.line.width = Pt(line_w)
    return shape


def text(slide, content, x, y, w, h, size=18, bold=False, color=DARK, align=PP_ALIGN.LEFT,
         spacing=1.15, anchor=MSO_ANCHOR.TOP, font=FONT, space_after=0, italic=False):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, line in enumerate(str(content).split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.line_spacing = spacing; p.space_after = Pt(space_after)
        r = p.add_run(); r.text = line
        r.font.name = font; r.font.size = Pt(size); r.font.bold = bold
        r.font.italic = italic; r.font.color.rgb = color
    return box


def line(slide, x1, y1, x2, y2, color=RED, width=1.2):
    shape = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    shape.line.color.rgb = color; shape.line.width = Pt(width)
    return shape


def header(slide, kicker, title, number, dark=False):
    color = WHITE if dark else DARK
    text(slide, kicker, 0.78, 0.52, 5.2, 0.25, 9, True, RED if not dark else GOLD)
    text(slide, title, 0.75, 0.82, 11.0, 0.62, 29, True, color)
    line(slide, 0.78, 1.52, 12.55, 1.52, RED if not dark else RGBColor(0x6E, 0x4A, 0x44), 0.9)
    text(slide, f"{number:02d} / {TOTAL}", 11.6, 0.54, 1.0, 0.25, 9, True,
         RGBColor(0xB9, 0xAC, 0x9E) if dark else RGBColor(0x9A, 0x90, 0x86), PP_ALIGN.RIGHT)


def new_slide(color=CREAM):
    s = prs.slides.add_slide(BLANK); bg(s, color); return s


def picture(slide, path, x, y, w=None, h=None, border=True):
    im = Image.open(path); ratio = im.width / im.height
    if w is not None and h is None: h = w / ratio
    if h is not None and w is None: w = h * ratio
    pic = slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    if border: pic.line.color.rgb = RGBColor(0x3A, 0x33, 0x2D); pic.line.width = Pt(0.8)
    return pic


def pill(slide, label, x, y, w, color=RED, text_color=WHITE):
    rect(slide, x, y, w, 0.28, color, None, True)
    text(slide, label, x, y + 0.045, w, 0.2, 8.5, True, text_color, PP_ALIGN.CENTER)


def footer(slide, number):
    text(slide, "中国矿业大学（北京） · 大学生创新创业训练计划", 0.75, 7.08, 6.5, 0.22, 8, False, RGBColor(0x9A, 0x90, 0x86))
    text(slide, f"{number:02d}", 12.35, 7.08, 0.5, 0.22, 8, False, RGBColor(0x9A, 0x90, 0x86), PP_ALIGN.RIGHT)


# ---------------------------------------------------------------------------
# 01 封面
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
rect(s, 0, 0, 0.28, 7.5, RED)
picture(s, ASSETS / "cumtb-banner.png", 0.75, 0.55, 4.9, border=False)
text(s, "大学生创新创业训练计划 · 中期答辩", 0.78, 2.02, 7.2, 0.3, 11, True, RED)
text(s, "计算机课程知识关系网", 0.75, 2.45, 11.7, 0.9, 41, True, DARK)
text(s, "从课程目录到可追溯的跨课知识结构", 0.78, 3.35, 11.4, 0.45, 20, False, RED)
line(s, 0.78, 4.0, 6.0, 4.0, RED, 1.4)
text(s, "26 门课程 · 2731 个知识点 · 3089 条关系 · 471 条跨课", 0.78, 4.2, 11.5, 0.3, 12, False, MUTED)
text(s, "中期汇报：数据底座、可视化、专题与独立问答验证", 0.78, 4.62, 11.5, 0.32, 13, False, DARK)
for i, (label, value) in enumerate([("项目负责人", "XXX"), ("指导教师", "XXX"), ("学院 / 专业", "XXX"), ("答辩日期", "2026.11")]):
    x = 0.78 + (i % 2) * 3.05
    y = 5.7 + (i // 2) * 0.45
    text(s, label, x, y, 1.05, 0.22, 9, False, MUTED)
    text(s, value, x + 1.05, y - 0.01, 1.65, 0.24, 10, True, DARK)
text(s, "汇报人：XXX", 9.2, 6.65, 3.4, 0.28, 10, False, MUTED, PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# 02 路线
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "Contents", "中期汇报的四个问题", 2)
items = [
    ("01", "为什么做", "课程知识碎片化，课程目录不表达关系与路径"),
    ("02", "做到哪", "数据底座、三层可视化、12 个专题、独立问答"),
    ("03", "哪里没做好", "关系语义、模型边界、真实用户评估"),
    ("04", "接下来做什么", "图谱增强问答、学习路径、评估与部署"),
]
for i, (num, title, desc) in enumerate(items):
    y = 1.8 + i * 1.2
    text(s, num, 0.78, y, 0.7, 0.42, 24, True, RED)
    text(s, title, 1.55, y - 0.02, 4.8, 0.4, 20, True, DARK)
    text(s, desc, 6.55, y + 0.02, 5.5, 0.32, 10.5, False, MUTED)
    line(s, 1.55, y + 0.65, 12.45, y + 0.65, LINE, 0.7)
text(s, "2026.11", 11.35, 5.82, 1.2, 0.26, 8.5, False, MUTED)
footer(s, 2)

# ---------------------------------------------------------------------------
# 03 背景
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 项目背景", "课程知识是分段的，但问题是跨课的", 3)
text(s, "现有课程目录、知识图谱、通用问答各自解决了一部分，但没有同时解决“关系、路径、可信回答”。", 0.78, 1.72, 11.8, 0.35, 11.5, False, MUTED)
cards = [
    ("01", "概念分散", "同一概念在不同课程里叫法不同，搜索和记忆都被切断。"),
    ("02", "关系隐形", "课程目录只列章节，不表达“用到、实现、对比、先修”。"),
    ("03", "路径靠经验", "下一步学什么，往往取决于学长经验，而不是可解释依据。"),
]
for i, (num, title, desc) in enumerate(cards):
    x = 0.78 + i * 4.02
    rect(s, x, 2.4, 3.72, 2.55, WHITE, LINE, True)
    text(s, num, x + 0.26, 2.65, 0.55, 0.3, 17, True, RED)
    text(s, title, x + 0.26, 3.08, 3.1, 0.37, 18, True, DARK)
    text(s, desc, x + 0.26, 3.65, 3.1, 0.85, 10.5, False, MUTED, spacing=1.4)
rect(s, 0.78, 5.45, 11.72, 0.76, RED)
text(s, "课程目录回答“学什么”，不回答“和什么有关、为什么先学它”。", 1.04, 5.64, 11.2, 0.35, 14.5, True, WHITE)
text(s, "现有做法：课程目录偏静态，知识图谱偏展示，通用问答偏生成；本项目把三者拆开做扎实，再逐步合并。", 0.78, 6.45, 11.8, 0.3, 9.5, False, MUTED)
footer(s, 3)

# ---------------------------------------------------------------------------
# 04 研究意义（模板双圆版式）
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 1.2 研究意义", "把课程关系变成可计算、可验证的资产", 4)
oval(s, 1.15, 1.78, 2.05, 2.05, None, RED, 0.8)
oval(s, 1.38, 2.01, 1.59, 1.59, RED, None)
text(s, "理论意义", 1.38, 2.65, 1.59, 0.28, 10, True, WHITE, PP_ALIGN.CENTER)
rect(s, 3.55, 1.86, 8.75, 1.78, WHITE, LINE, True)
text(s, "从“目录树”到“关系网”", 3.78, 2.02, 8.25, 0.3, 12, True, RED)
text(s, "把课程之间的“用到、实现、约束、对比、同概念”显式化；\n关系带条件、来源与跨课标记，可查询、可验证、可复用；\n为课程知识图谱提供可版本化的数据模型。", 3.78, 2.42, 8.2, 0.95, 9.3, False, MUTED, spacing=1.45)
rect(s, 1.05, 4.02, 8.75, 1.78, WHITE, LINE, True)
text(s, "从“课程目录”到“学习路径”", 1.28, 4.18, 8.2, 0.3, 12, True, RED)
text(s, "学生：跨课路径与前置概念可见，不再只按课程目录走；\n教师：课程关系、重复内容与断点可盘点；\n系统：为图谱增强问答、学习路径提供候选与依据。", 1.28, 4.58, 8.1, 0.95, 9.3, False, MUTED, spacing=1.45)
oval(s, 10.15, 3.9, 2.05, 2.05, None, RED, 0.8)
oval(s, 10.38, 4.13, 1.59, 1.59, RED, None)
text(s, "现实意义", 10.38, 4.77, 1.59, 0.28, 10, True, WHITE, PP_ALIGN.CENTER)
rect(s, 0.78, 6.05, 11.55, 0.55, RED)
text(s, "不是“多画一张图”，而是让“课程之间有什么关系”成为可查询、可验证的数据。", 1.02, 6.19, 11.0, 0.28, 10, True, WHITE)
footer(s, 4)

# ---------------------------------------------------------------------------
# 05 研究现状（模板五领域版式）
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 1.3 国内外研究现状", "五类工作各解决一部分，但没有共用一套关系数据", 5)
rect(s, 5.05, 1.72, 3.25, 0.38, RED, None, True)
text(s, "研究现状分析", 5.05, 1.81, 3.25, 0.22, 9, True, WHITE, PP_ALIGN.CENTER)
works = [
    ("研究领域一", "课程知识图谱", "做法：课程/概念结构\n局限：缺跨课条件与来源\n启示：先补可追溯关系"),
    ("研究领域二", "学习路径推荐", "做法：课程排序与推荐\n局限：缺可解释先修依据\n启示：路径要可审计"),
    ("研究领域三", "教育问答 / LLM", "做法：生成解释与对话\n局限：缺边界/引用/拒答\n启示：先约束再生成"),
    ("研究领域四", "知识可视化", "做法：局部网络展示\n局限：缺统一空间坐标\n启示：总图/专题共用"),
    ("研究领域五", "学习分析 / 评估", "做法：行为统计与测评\n局限：缺知识关系联动\n启示：后续补用户实验"),
]
for i, (kicker, title, body) in enumerate(works):
    x = 0.78 + i * 2.4
    rect(s, x, 2.3, 2.22, 2.55, WHITE, LINE, True)
    text(s, kicker, x + 0.14, 2.44, 1.9, 0.2, 6.8, True, RED)
    text(s, title, x + 0.14, 2.68, 1.95, 0.26, 9.5, True, DARK)
    text(s, body, x + 0.14, 3.08, 1.95, 1.5, 7.3, False, MUTED, spacing=1.45)
    line(s, 6.65, 2.1, x + 1.1, 2.3, RGBColor(0xC9, 0xBC, 0xAF), 0.65)
text(s, "共同缺口", 0.78, 5.08, 1.1, 0.25, 8.5, True, RED)
text(s, "结构、推荐、问答、可视化、评估被分开做；没有一套“可追溯关系数据”同时支撑五者。", 1.95, 5.08, 10.4, 0.28, 8.6, False, MUTED)
rect(s, 0.78, 5.55, 11.55, 0.65, RED)
text(s, "本项目差异：同一套关系数据支撑总图、专题与问答；先把数据与边界做实，再谈智能。", 1.02, 5.72, 11.0, 0.3, 9.2, True, WHITE)
text(s, "调研范围：课程知识图谱、学习路径推荐、教育问答/大模型、知识可视化、学习分析。", 0.78, 6.55, 11.7, 0.25, 8, False, MUTED)
footer(s, 5)

# ---------------------------------------------------------------------------
# 04 目标与范围
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 目标与范围", "中期目标：底座优先，智能后置", 6)
rows = [
    ("01", "知识关系数据", "26 门课 / 2731 点 / 3089 条关系", "已完成", RED),
    ("02", "三层可视化", "总图 / 课程 / 专题；桌面与移动端", "已完成", RED),
    ("03", "跨课专题", "12 个专题；位置沿用总图", "已完成", RED),
    ("04", "独立问答", "流式、多轮、代码块、Key 服务端", "已验证", RGBColor(0x9A, 0x73, 0x32)),
    ("05", "图谱增强问答", "检索、引用、拒答、学习路径", "下一步", MUTED),
]
for i, (num, title, desc, status, color) in enumerate(rows):
    y = 1.78 + i * 0.9
    text(s, num, 0.78, y, 0.55, 0.28, 10.5, True, MUTED)
    text(s, title, 1.4, y - 0.04, 3.0, 0.33, 15.5, True, DARK)
    text(s, desc, 4.45, y, 6.1, 0.28, 10.5, False, MUTED)
    pill(s, status, 11.2, y + 0.02, 1.1, color)
    line(s, 0.78, y + 0.53, 12.45, y + 0.53, LINE, 0.55)
text(s, "做：关系数据、可视化、专题、独立问答验证", 0.78, 6.38, 5.8, 0.26, 9.5, False, MUTED)
text(s, "不做：课程讲解、自动生成关系、账号与学习档案", 6.6, 6.38, 6.0, 0.26, 9.5, False, MUTED)
footer(s, 6)

# ---------------------------------------------------------------------------
# 05 总体架构
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "02 / 总体架构", "一条数据链，三个应用出口", 7)
# three columns
rect(s, 0.78, 1.82, 3.55, 3.95, WHITE, LINE, True)
rect(s, 4.7, 1.82, 3.55, 3.95, WHITE, LINE, True)
rect(s, 8.62, 1.82, 3.55, 3.95, WHITE, LINE, True)
text(s, "数据层", 1.0, 2.02, 2.4, 0.3, 10, True, RED)
text(s, "knowledge-graph.json", 1.0, 2.45, 3.1, 0.32, 10.5, True, DARK)
text(s, "26 门课 · 266 模块\n2731 知识点 · 175 来源\n12 个专题", 1.0, 2.9, 3.0, 0.9, 10, False, MUTED, spacing=1.45)
text(s, "静态、可版本化、可审计", 1.0, 4.0, 3.0, 0.28, 9, False, RED)
text(s, "关系层", 4.92, 2.02, 2.4, 0.3, 10, True, RED)
text(s, "3023 图节点 / 3089 关系", 4.92, 2.45, 3.1, 0.32, 10.5, True, DARK)
text(s, "课程 → 模块 → 知识点 → 细分\n10 种关系类型\n471 条跨课关系", 4.92, 2.9, 3.0, 0.9, 10, False, MUTED, spacing=1.45)
text(s, "条件 + 来源 + 跨课标记", 4.92, 4.0, 3.1, 0.28, 9, False, RED)
text(s, "应用层", 8.84, 2.02, 2.4, 0.3, 10, True, RED)
text(s, "图谱浏览 / 专题 / 问答", 8.84, 2.45, 3.1, 0.32, 10.5, True, DARK)
text(s, "总图与课程视图\n12 个专题阅读路径\n独立 /chat 问答", 8.84, 2.9, 3.0, 0.9, 10, False, MUTED, spacing=1.45)
text(s, "下一步：检索增强", 8.84, 4.0, 3.1, 0.28, 9, False, RED)
for x in (4.35, 8.27):
    line(s, x, 3.75, x + 0.32, 3.75, RED, 1.2)
    text(s, "→", x + 0.02, 3.62, 0.3, 0.25, 12, True, RED)
# bottom quality band
rect(s, 0.78, 6.0, 11.4, 0.58, SOFT, None, True)
text(s, "质量门禁：重复名称 0 · 模块端点 0 · 空条件 0 · 孤立点 0 · 49 项单元测试 / 8 项浏览器测试", 1.0, 6.15, 10.9, 0.25, 9.5, True, DARK)
footer(s, 7)

# ---------------------------------------------------------------------------
# 06 规模与覆盖
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "02 / 数据规模", "26 门课，覆盖数学—硬件—软件", 8)
stats = [("26", "门课程"), ("2731", "个知识点"), ("3089", "条关系"), ("471", "条跨课")]
for i, (num, label) in enumerate(stats):
    x = 0.78 + i * 3.05
    text(s, num, x, 1.78, 2.2, 0.62, 31, True, RED)
    text(s, label, x, 2.45, 2.2, 0.25, 9.5, False, MUTED)
rect(s, 0.78, 2.95, 2.75, 3.1, WHITE, LINE, True)
rect(s, 3.78, 2.95, 2.75, 3.1, WHITE, LINE, True)
rect(s, 6.78, 2.95, 2.75, 3.1, WHITE, LINE, True)
rect(s, 9.78, 2.95, 2.75, 3.1, WHITE, LINE, True)
text(s, "软件 17", 0.98, 3.15, 2.3, 0.25, 10, True, RED)
text(s, "C · 编译 · OS · 数据结构\n网络 · 数据库 · 软工 · 云\n网安 · AI · 图形 · 图像\n挖掘 · 分布式库 · 嵌入式\n物联网 · 汇编", 0.98, 3.5, 2.35, 1.9, 8.2, False, MUTED, spacing=1.35)
text(s, "硬件 4", 3.98, 3.15, 2.3, 0.25, 10, True, RED)
text(s, "数字电子技术\n计算机组成原理\n微机原理\n模拟电子技术", 3.98, 3.5, 2.35, 1.4, 8.6, False, MUTED, spacing=1.55)
text(s, "数学 4", 6.98, 3.15, 2.3, 0.25, 10, True, RED)
text(s, "离散数学\n概率论与数理统计\n线性代数\n高等数学", 6.98, 3.5, 2.35, 1.4, 8.6, False, MUTED, spacing=1.55)
text(s, "科学 1", 9.98, 3.15, 2.3, 0.25, 10, True, RED)
text(s, "大学物理", 9.98, 3.5, 2.3, 0.3, 9, False, MUTED)
text(s, "12 个专题 · 175 个来源 · 266 个模块 · 74 个细分", 9.98, 5.35, 2.35, 0.5, 8.2, False, MUTED)
text(s, "课程不是并列堆叠：数学为物理/图形/概率提供工具，数电/组成/微机/嵌入式形成硬件链，C/数据结构/OS/网络/数据库形成软件链。", 0.78, 6.3, 11.8, 0.55, 9.5, False, MUTED, spacing=1.3)
footer(s, 8)

# ---------------------------------------------------------------------------
# 07 数据模型
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "02 / 数据模型", "四层节点，十类关系，字段可追溯", 9)
# hierarchy
text(s, "节点层级", 0.78, 1.8, 2.0, 0.28, 9, True, RED)
levels = [("课程 course", "26", 0.78, 2.18, 4.7), ("模块 module", "266", 1.05, 2.75, 4.15),
          ("知识点 concept", "2657", 1.32, 3.32, 3.6), ("细分 detail", "74", 1.59, 3.89, 3.05)]
for label, count, x, y, w in levels:
    rect(s, x, y, w, 0.42, WHITE, LINE, True)
    text(s, label, x + 0.14, y + 0.11, 2.8, 0.2, 9.5, True, DARK)
    text(s, count, x + w - 0.75, y + 0.09, 0.6, 0.22, 9, True, RED, PP_ALIGN.RIGHT)
    if y < 3.8: line(s, x + 0.25, y + 0.42, x + 0.25, y + 0.56, RED, 0.8)
text(s, "父子关系构成层级；每个节点带 course / parent / aliases / source_refs。", 0.78, 4.55, 5.25, 0.5, 9, False, MUTED, spacing=1.3)
# relation card
rect(s, 6.35, 1.78, 6.05, 4.9, RGBColor(0x20, 0x1B, 0x18), None, True)
text(s, "关系字段", 6.62, 1.98, 2.0, 0.25, 9, True, GOLD)
text(s, "source  →  target", 6.62, 2.32, 5.3, 0.3, 12, True, WHITE)
text(s, "type / label / directed", 6.62, 2.72, 5.3, 0.25, 9, False, RGBColor(0xD8, 0xCB, 0xBC))
text(s, "condition  适用条件", 6.62, 3.1, 5.3, 0.28, 9, False, RGBColor(0xD8, 0xCB, 0xBC))
text(s, "source_refs  可回查来源", 6.62, 3.48, 5.3, 0.28, 9, False, RGBColor(0xD8, 0xCB, 0xBC))
text(s, "cross_course  是否跨课", 6.62, 3.86, 5.3, 0.28, 9, False, RGBColor(0xD8, 0xCB, 0xBC))
line(s, 6.62, 4.35, 12.0, 4.35, RGBColor(0x5A, 0x3E, 0x35), 0.7)
text(s, "示例", 6.62, 4.52, 1.0, 0.22, 8.5, True, GOLD)
text(s, "emb.rtos  →  os.priority", 6.62, 4.8, 5.3, 0.28, 10.5, True, WHITE)
text(s, "type: uses\ncondition: 抢占式调度\nsource_refs: FreeRTOS 文档", 6.62, 5.18, 5.2, 0.9, 8.8, False, RGBColor(0xD8, 0xCB, 0xBC), spacing=1.4)
text(s, "2997 数据节点 = 266 模块 + 2657 知识点 + 74 细分；加 26 个课程节点 = 3023 图节点；层级线 2997 条。", 0.78, 5.35, 5.15, 0.55, 8.8, False, MUTED, spacing=1.3)
footer(s, 9)

# ---------------------------------------------------------------------------
# 08 关系体系
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "02 / 关系设计", "不是“连上线”，而是说明连接的性质", 10)
types = [("使用 uses", "2244"), ("约束 constraint", "198"), ("表示 representation", "158"),
         ("实现 implementation", "150"), ("转化 transformation", "104"), ("对比 contrast", "91"),
         ("同概念 same_concept", "48"), ("组成 composition", "44"),
         ("运行时支持 runtime_support", "32"), ("数学基础 mathematical_basis", "20")]
for i, (label, count) in enumerate(types):
    col = i // 5; row = i % 5
    x = 0.78 + col * 5.55
    y = 1.82 + row * 0.75
    text(s, label, x, y, 3.5, 0.28, 10, False, MUTED)
    text(s, count, x + 3.65, y - 0.01, 0.85, 0.3, 12, True, RED, PP_ALIGN.RIGHT)
    line(s, x, y + 0.47, x + 4.5, y + 0.47, LINE, 0.5)
text(s, "关系类型不是装饰：同一对节点，如果关系不同，学习含义就不同。", 0.78, 5.62, 5.8, 0.3, 9.5, False, MUTED)
rect(s, 6.75, 5.35, 5.55, 1.25, SOFT, None, True)
text(s, "471 条跨课关系：把 26 门课从“并列目录”变成可追踪的跨课路径。", 6.98, 5.58, 5.1, 0.35, 9.8, True, DARK)
text(s, "示例：emb.rtos → os.priority；asm.call_stack → cp.call_stack；micro.sram → de.sram", 6.98, 5.98, 5.1, 0.45, 8.4, False, MUTED, spacing=1.3)
footer(s, 10)

# ---------------------------------------------------------------------------
# 09 专题
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "03 / 专题", "专题是阅读路径，不是新的关系", 11)
picture(s, ASSETS / "topic.png", 0.7, 1.72, 6.1)
text(s, "专题视图：只显示专题成员，位置沿用总图", 0.75, 5.98, 5.5, 0.25, 8.5, False, MUTED)
text(s, "12", 7.15, 1.88, 0.9, 0.7, 38, True, RED)
text(s, "个跨课专题", 8.0, 2.08, 2.5, 0.3, 11, False, MUTED)
text(s, "从 C 源程序到机器执行\n网络、物联网与安全\n图形、图像与视觉\n数据、学习与决策\n从物理场到微机与嵌入式", 7.15, 2.7, 4.8, 1.55, 11, True, DARK, spacing=1.65)
line(s, 7.15, 4.5, 12.2, 4.5, LINE, 0.7)
text(s, "专题由“主线 + 支撑分支”组成", 7.15, 4.72, 4.8, 0.3, 10, True, RED)
text(s, "主线负责阅读顺序，支撑分支补充前置概念；专题不新增语义边。", 7.15, 5.1, 5.0, 0.6, 9.5, False, MUTED, spacing=1.35)
text(s, "关键取舍：阅读顺序 ≠ 先修关系。", 7.15, 5.95, 4.8, 0.3, 10, True, RED)
footer(s, 11)

# ---------------------------------------------------------------------------
# 10 可视化与交互
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "03 / 可视化", "总图、课程、专题，共用一套空间坐标", 12)
picture(s, ASSETS / "graph.png", 0.7, 1.72, 6.05)
text(s, "全图：26 门课的空间分布", 0.75, 5.65, 4.5, 0.25, 8.5, False, MUTED)
items = [
    ("深度 2 / 3 / 4", "课程、模块、知识点逐层展开，首屏不糊。"),
    ("筛选", "只看跨课 / 层级连线 / 文字标签 / 关系类型。"),
    ("定位与导出", "搜索定位、邻居高亮、PNG 导出。"),
    ("移动端", "390×844 无横向溢出，面板可收起。"),
]
for i, (title, desc) in enumerate(items):
    y = 1.78 + i * 0.98
    text(s, f"0{i+1}", 6.95, y, 0.45, 0.25, 9.5, True, RED)
    text(s, title, 7.4, y - 0.03, 2.6, 0.28, 12, True, DARK)
    text(s, desc, 7.4, y + 0.3, 3.6, 0.3, 8.8, False, MUTED)
    line(s, 6.95, y + 0.65, 11.55, y + 0.65, LINE, 0.5)
picture(s, ASSETS / "mobile.png", 11.45, 4.2, 1.0, border=True)
text(s, "390px", 11.45, 6.55, 0.8, 0.2, 7.5, False, MUTED)
text(s, "G6 5.1.1 · Vue 3.5 · TypeScript strict", 6.95, 6.35, 4.4, 0.25, 8.5, False, MUTED)
footer(s, 12)

# ---------------------------------------------------------------------------
# 11 问答架构
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "04 / 独立问答", "先把模型链路跑通，再谈图谱增强", 13)
# flow
boxes = [("浏览器", "ChatView", 0.78), ("接口", "/api/chat · SSE", 3.4), ("服务端", "Node 代理", 6.02), ("模型", "DashScope 兼容", 8.64)]
for label, sub, x in boxes:
    rect(s, x, 1.85, 2.35, 0.86, WHITE, LINE, True)
    text(s, label, x + 0.15, 1.98, 1.9, 0.24, 9, True, RED)
    text(s, sub, x + 0.15, 2.26, 2.05, 0.24, 8.5, False, MUTED)
for x in (3.13, 5.75, 8.37):
    line(s, x, 2.28, x + 0.27, 2.28, RED, 1.0)
text(s, "qwen3.5-flash（快速）/ qwen3.7-plus（增强）", 8.64, 2.9, 3.8, 0.25, 8.5, False, MUTED)
text(s, "安全边界", 0.78, 3.5, 1.5, 0.3, 10, True, RED)
text(s, "Key 只在服务端 .env；前端构建不含 Key；超时、限流、非法 JSON 自动回退。", 0.78, 3.84, 11.5, 0.35, 10, False, MUTED)
text(s, "当前能力", 0.78, 4.5, 1.5, 0.3, 10, True, RED)
text(s, "多轮对话 · 流式输出 · Markdown/代码块 · 停止生成 · 本地历史", 0.78, 4.84, 11.5, 0.3, 10, False, MUTED)
rect(s, 0.78, 5.55, 11.55, 0.75, SOFT, None, True)
text(s, "边界：当前问答不检索图谱，不声称“可解释推荐”；下一步才做候选检索、引用与拒答。", 1.0, 5.75, 11.1, 0.3, 9.5, True, DARK)
footer(s, 13)

# ---------------------------------------------------------------------------
# 12 问答界面
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "04 / 问答交互", "独立页面，不引用图谱数据", 14)
# chat mock
rect(s, 0.7, 1.72, 5.45, 4.35, RGBColor(0x15, 0x13, 0x11), RGBColor(0x3B, 0x33, 0x2B), True)
rect(s, 0.7, 1.72, 5.45, 0.46, RGBColor(0x24, 0x1E, 0x1A), None, True)
text(s, "← 返回图谱        问答", 0.92, 1.84, 3.5, 0.22, 8, False, RGBColor(0xD9, 0xCB, 0xBD))
rect(s, 2.9, 2.38, 2.9, 0.56, RED, None, True)
text(s, "解释一下虚拟内存和页表", 3.03, 2.53, 2.64, 0.25, 8.2, False, WHITE, PP_ALIGN.CENTER)
rect(s, 0.96, 3.1, 4.9, 1.55, RGBColor(0x25, 0x20, 0x1C), RGBColor(0x3D, 0x34, 0x2C), True)
text(s, "页表把虚拟地址映射到物理页；虚拟内存让进程看到连续地址空间，\n缺页时由操作系统换入页面。", 1.14, 3.3, 4.55, 0.9, 9.5, False, RGBColor(0xEC, 0xE4, 0xDA), spacing=1.35)
rect(s, 0.96, 5.3, 4.9, 0.54, RGBColor(0x22, 0x1D, 0x19), RGBColor(0x3D, 0x34, 0x2C), True)
text(s, "输入问题，Enter 发送…", 1.12, 5.47, 3.3, 0.2, 7.5, False, RGBColor(0x9D, 0x91, 0x85))
rect(s, 5.12, 5.37, 0.5, 0.36, RED, None, True)
text(s, "发送", 5.12, 5.46, 0.5, 0.16, 6.3, True, WHITE, PP_ALIGN.CENTER)
text(s, "界面示意；真实页面支持流式与代码块", 0.75, 6.22, 4.8, 0.22, 8, False, MUTED)
text(s, "为什么先独立", 6.55, 1.92, 2.2, 0.3, 10, True, RED)
text(s, "先验证模型接入、SSE 流式、Key 安全、失败回退；这些与图谱检索解耦。", 6.55, 2.3, 5.6, 0.6, 10, False, MUTED, spacing=1.35)
text(s, "为什么不是 RAG", 6.55, 3.15, 2.2, 0.3, 10, True, RED)
text(s, "没有稳定检索和评估前，直接做 RAG 会把“图谱正确”和“模型幻觉”混在一起，难以定位问题。", 6.55, 3.53, 5.6, 0.75, 10, False, MUTED, spacing=1.35)
text(s, "下一版", 6.55, 4.6, 2.2, 0.3, 10, True, RED)
text(s, "问题 → 实体/知识点候选 → 子图 → 受约束回答 → 引用/拒答。", 6.55, 4.98, 5.8, 0.55, 10, False, MUTED, spacing=1.3)
footer(s, 14)

# ---------------------------------------------------------------------------
# 13 质量治理
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "05 / 质量治理", "数据质量是一等公民", 15)
metrics = [("0", "重复知识点名称"), ("0", "模块作为关系端点"), ("0", "空条件关系"), ("0", "孤立知识点")]
for i, (num, label) in enumerate(metrics):
    x = 0.78 + i * 3.05
    rect(s, x, 1.82, 2.8, 1.42, WHITE, LINE, True)
    text(s, num, x + 0.2, 1.96, 0.7, 0.55, 30, True, RED)
    text(s, label, x + 0.2, 2.63, 2.35, 0.3, 9, False, MUTED)
text(s, "2026-11 全量审计：修正 33 组重复命名、7 条模块端点、199 条空条件；关系全部可回查。", 0.78, 3.52, 11.8, 0.35, 9.8, False, MUTED)
line(s, 0.78, 4.12, 12.45, 4.12, LINE, 0.7)
checks = [("49", "单元测试"), ("8", "浏览器测试"), ("390px", "移动端无溢出"), ("0", "前端 Key 泄漏")]
for i, (num, label) in enumerate(checks):
    x = 0.78 + i * 3.05
    text(s, num, x, 4.4, 1.6, 0.42, 21, True, DARK)
    text(s, label, x, 4.88, 2.5, 0.28, 9, False, MUTED)
text(s, "检查不是一次性动作：新增课程、专题、关系都跑同一套审计。", 0.78, 5.85, 11.8, 0.3, 10, False, MUTED)
rect(s, 0.78, 6.35, 11.55, 0.5, SOFT, None, True)
text(s, "从“能看”到“能信”：关系有条件、有来源、跨课有标记。", 1.0, 6.49, 10.8, 0.25, 9.5, True, DARK)
footer(s, 15)

# ---------------------------------------------------------------------------
# 14 工程实现与取舍
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "05 / 工程实现", "技术栈不复杂，取舍要讲清楚", 16)
cols = [
    ("前端", "Vue 3.5 + TS strict\nAntV G6 5.1.1\nVite 8 · Tailwind 4", "图谱渲染、投影、交互"),
    ("数据", "canonical JSON\n2997 节点 / 3089 边\n175 来源", "版本化、可审计、离线"),
    ("服务", "Node 24\n/api/chat · SSE\nDashScope 兼容", "流式、代理、Key 隔离"),
]
for i, (title, stack, note) in enumerate(cols):
    x = 0.78 + i * 4.1
    rect(s, x, 1.8, 3.75, 1.95, WHITE, LINE, True)
    text(s, title, x + 0.25, 2.0, 2.0, 0.3, 11, True, RED)
    text(s, stack, x + 0.25, 2.38, 3.1, 0.8, 9, False, DARK, spacing=1.35)
    text(s, note, x + 0.25, 3.25, 3.1, 0.28, 8.5, False, MUTED)
text(s, "三个关键取舍", 0.78, 4.08, 2.2, 0.3, 10, True, RED)
tradeoffs = [
    ("静态 JSON，不用图数据库", "换可复现、可审计、零部署；代价是复杂查询要前端/服务端补。"),
    ("专题坐标沿用总图", "换空间记忆与切换连续性；代价是专题不能随意重排。"),
    ("问答先独立", "换模型链路可单独验证；代价是当前回答没有图谱约束。"),
]
for i, (title, desc) in enumerate(tradeoffs):
    x = 0.78 + i * 4.1
    text(s, f"0{i+1}", x, 4.48, 0.45, 0.3, 9, True, RED)
    text(s, title, x + 0.45, 4.46, 3.3, 0.3, 11, True, DARK)
    text(s, desc, x + 0.45, 4.85, 3.25, 0.7, 8.8, False, MUTED, spacing=1.35)
text(s, "工程指标：构建通过；49 项单元测试；8 项浏览器测试；移动端无横向溢出；构建产物无 Key。", 0.78, 6.38, 11.7, 0.3, 9, False, MUTED)
footer(s, 16)

# ---------------------------------------------------------------------------
# 15 阶段性成果
# ---------------------------------------------------------------------------
s = new_slide(RGBColor(0x18, 0x14, 0x12))
header(s, "06 / 阶段成果", "现在能演示什么", 15, dark=True)
items = [
    ("01", "总图", "26 门课的空间分布；三层节点；跨课筛选。"),
    ("02", "专题", "12 个专题；进入专题沿用总图坐标。"),
    ("03", "问答", "多轮、流式、代码块；独立于图谱。"),
    ("04", "质量", "0 重复名称 / 0 空条件 / 0 孤立点。"),
]
for i, (num, title, desc) in enumerate(items):
    x = 0.78 + (i % 2) * 5.95
    y = 1.9 + (i // 2) * 1.65
    text(s, num, x, y, 0.5, 0.3, 11, True, GOLD)
    text(s, title, x + 0.55, y - 0.03, 2.0, 0.32, 15, True, WHITE)
    text(s, desc, x + 0.55, y + 0.38, 4.8, 0.4, 9.5, False, RGBColor(0xCE, 0xC2, 0xB5))
text(s, "演示路径建议：总图 → 跨课筛选 → 专题 → 问答，控制在 90 秒内。", 0.78, 5.58, 11.6, 0.3, 10, False, RGBColor(0xD8, 0xCB, 0xBC))
rect(s, 0.78, 6.08, 11.55, 0.55, RGBColor(0x2A, 0x1B, 0x18), None, True)
text(s, "不是“功能越多越好”，而是“每一个演示都能对应一个设计决策”。", 1.0, 6.24, 11.1, 0.25, 9.5, True, GOLD)
footer(s, 17)

# ---------------------------------------------------------------------------
# 16 问题
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "06 / 问题与不足", "真正难的不是把图做大", 18)
issues = [
    ("01", "数据标注成本高", "关系类型、条件、来源都要人工判断；规模越大，边际成本越高。"),
    ("02", "关系 ≠ 先修", "uses / representation 不能直接当学习顺序；课程先修图仍需单独维护。"),
    ("03", "模型幻觉", "独立问答没有图谱约束；下一步必须做候选检索、引用和拒答。"),
    ("04", "缺少对照与用户", "没有与现有平台的系统对比，也没有学生使用数据和学习效果评估。"),
]
for i, (num, title, desc) in enumerate(issues):
    x = 0.78 + (i % 2) * 6.0
    y = 1.83 + (i // 2) * 2.05
    text(s, num, x, y, 0.55, 0.32, 12, True, RED)
    text(s, title, x + 0.62, y - 0.03, 4.8, 0.35, 15.5, True, DARK)
    text(s, desc, x + 0.62, y + 0.42, 4.9, 0.75, 9.5, False, MUTED, spacing=1.35)
    line(s, x, y + 1.38, x + 5.5, y + 1.38, LINE, 0.5)
text(s, "所以下一步不是继续堆功能，而是补“可信”和“评估”。", 0.78, 6.3, 11.7, 0.3, 11, True, RED)
footer(s, 18)

# ---------------------------------------------------------------------------
# 17 下一步
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "06 / 下一步", "从“能查”到“可信、可解释”", 19)
phases = [
    ("01", "中期后 4 周", "图谱增强问答", "候选节点检索 · 关系引用 · 超纲拒答"),
    ("02", "中期后 8 周", "学习路径", "目标/已学诊断 · 先修排序 · 课程路径"),
    ("03", "中期后 12 周", "评估与部署", "20 条任务 · 用户测试 · 上线迭代"),
]
for i, (num, when, title, desc) in enumerate(phases):
    x = 0.78 + i * 4.1
    rect(s, x, 1.88, 3.7, 3.15, WHITE, LINE, True)
    text(s, num, x + 0.25, 2.08, 0.5, 0.3, 16, True, RED)
    text(s, when, x + 0.25, 2.52, 2.9, 0.25, 9.5, False, MUTED)
    text(s, title, x + 0.25, 2.95, 3.0, 0.35, 15, True, DARK)
    text(s, desc, x + 0.25, 3.52, 3.0, 0.8, 9, False, MUTED, spacing=1.35)
    if i < 2: line(s, x + 3.7, 3.45, x + 4.05, 3.45, RED, 1.0)
text(s, "关键指标：回答必须有图谱依据；没有依据时明确说“图谱未收录”。", 0.78, 5.5, 11.7, 0.3, 10, False, MUTED)
text(s, "中期之后，重点从“做了多少”转向“是否可信、是否有人用”。", 0.78, 6.0, 11.7, 0.3, 11, True, RED)
footer(s, 19)

# ---------------------------------------------------------------------------
# 18 封底
# ---------------------------------------------------------------------------
s = new_slide(RED)
picture(s, ASSETS / "cumtb-banner.png", 0.75, 0.55, 4.9, border=False)
text(s, "请各位老师批评指正", 0.78, 2.45, 11.8, 0.9, 39, True, WHITE)
line(s, 0.78, 3.6, 5.3, 3.6, GOLD, 1.4)
text(s, "计算机课程知识关系网 · 中期答辩", 0.78, 3.86, 11.5, 0.32, 14, False, RGBColor(0xF2, 0xE6, 0xD8))
text(s, "下一步：图谱增强问答、学习路径与真实用户评估", 0.78, 4.34, 11.5, 0.3, 10.5, False, RGBColor(0xD9, 0xC7, 0xB5))
text(s, "项目负责人：XXX   ·   指导教师：XXX", 0.78, 6.35, 7.5, 0.28, 9.5, False, RGBColor(0xE8, 0xD8, 0xC8))
text(s, "2026.11", 11.5, 6.35, 1.0, 0.28, 9.5, False, RGBColor(0xE8, 0xD8, 0xC8), PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# 备注
# ---------------------------------------------------------------------------
notes = [
    "开场：各位老师好，我汇报的是计算机课程知识关系网的中期进展。今天不逐页讲功能，重点讲清楚四件事：为什么做、做到哪、哪里没做好、下一步做什么。",
    "汇报路线：先讲问题和目标，再讲数据与系统，最后讲不足和计划。中期不是结题，重点是证明方向可行、底座扎实。",
    "背景：课程知识是分段的。概念叫法不统一、课程目录不表达关系、下一步学什么靠经验。现有课程目录、知识图谱、通用问答各解决一部分，但没有同时解决关系、路径和可信回答。",
    "研究意义：理论上，把课程知识从目录树变成带条件、带来源的关系网；实践上，支撑学生的跨课路径、教师的课程盘点和系统的问答/路径底座。",
    "相关工作：课程知识图谱、学习路径推荐、教育问答/大模型、知识可视化各解决一部分，但没有共用一套可追溯关系数据；我们的差异是同一套数据支撑总图、专题和问答。",
    "目标与范围：四块已完成或验证，图谱增强问答还没做。我们明确不做课程讲解、自动生成关系、账号系统，先把数据与交互底座做扎实。",
    "总体架构：数据层是 canonical JSON，关系层是 2997 个节点和 3089 条关系，应用层是图谱、专题和问答。质量门禁贯穿全链路。",
    "数据规模：26 门课，软件 17、硬件 4、数学 4、科学 1；2731 个知识点，3089 条关系，471 条跨课。课程不是并列堆叠，而是有数学、硬件、软件三条依赖链。",
    "数据模型：课程、模块、知识点、细分四层；关系带 type、condition、source_refs、cross_course。每个节点都能回溯到来源，不是只有一张图。",
    "关系设计：10 种关系类型，使用类最多，但约束、表示、实现、对比同样重要。471 条跨课关系是这张网区别于课程目录的关键。",
    "专题：12 个专题是阅读路径，不是新的语义关系。专题成员是图谱子集，位置沿用总图坐标，所以从总图切到专题不会失去空间记忆。",
    "可视化：三种视图、三个深度、跨课筛选、搜索定位和 PNG 导出；移动端 390px 无横向溢出。这里重点讲交互取舍，不讲 G6 API。",
    "独立问答架构：浏览器到 /api/chat，Node 代理到 DashScope 兼容接口，Key 只在服务端。SSE 流式、超时/限流/非法 JSON 回退。",
    "问答交互：当前独立，不读取图谱；先验证模型链路、流式、安全和失败回退。下一步才做候选检索、引用和拒答。",
    "质量治理：重复名称、模块端点、空条件、孤立点都清零；49 项单元测试、8 项浏览器测试；构建产物无 Key。数据质量是项目的一部分。",
    "工程取舍：静态 JSON 换可审计和零部署；专题坐标沿用总图换空间记忆；问答先独立换链路可验证。每个取舍都有代价，讲清楚比堆技术栈重要。",
    "阶段成果：现在可以演示总图、跨课筛选、专题和独立问答。建议现场控制在 90 秒，每个演示对应一个设计决策。",
    "问题：数据标注成本、关系语义不等于先修、模型幻觉、缺少对照和用户评估。这四个问题决定下一步不是继续堆功能。",
    "下一步：4 周图谱增强问答，8 周学习路径，12 周评估与部署。关键指标是回答有图谱依据，没有依据要拒答。",
    "结束：请各位老师批评指正。",
]
for i, slide in enumerate(prs.slides):
    if i < len(notes):
        slide.notes_slide.notes_text_frame.text = notes[i]

prs.save(OUT)
print("saved", OUT, "slides", len(prs.slides))
