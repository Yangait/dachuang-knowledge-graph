# -*- coding: utf-8 -*-
"""生成中国矿业大学（北京）中期答辩 PPT。"""
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

ROOT = Path(r"C:\Users\30275\Desktop\大创二dsh")
ASSETS = ROOT / "ppt_assets"
OUT = ROOT / "中国矿业大学北京-知识关系网-中期答辩.pptx"

RED = RGBColor(0x87, 0x00, 0x00)
DARK = RGBColor(0x1C, 0x19, 0x17)
CREAM = RGBColor(0xF7, 0xF3, 0xEC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0x6B, 0x62, 0x5B)
GOLD = RGBColor(0xC9, 0xA3, 0x6A)
LINE = RGBColor(0xDE, 0xD5, 0xC8)
SOFT = RGBColor(0xF0, 0xEA, 0xE1)
FONT = "Microsoft YaHei"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def rgb(hex_value):
    return RGBColor.from_string(hex_value.replace("#", "").upper())


def bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def rect(slide, x, y, w, h, fill=None, line=None, radius=False, line_w=0.8):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                   Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        shape.fill.background()
    else:
        shape.fill.solid(); shape.fill.fore_color.rgb = fill
    if line is None:
        shape.line.fill.background()
    else:
        shape.line.color.rgb = line; shape.line.width = Pt(line_w)
    if radius:
        try: shape.adjustments[0] = 0.08
        except Exception: pass
    return shape


def text(slide, content, x, y, w, h, size=18, bold=False, color=DARK,
         align=PP_ALIGN.LEFT, spacing=1.15, anchor=MSO_ANCHOR.TOP, font=FONT,
         space_after=0, italic=False):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = 0; tf.margin_right = 0; tf.margin_top = 0; tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    lines = str(content).split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(space_after)
        r = p.add_run(); r.text = line
        r.font.name = font; r.font.size = Pt(size); r.font.bold = bold
        r.font.italic = italic; r.font.color.rgb = color
    return box


def line(slide, x1, y1, x2, y2, color=RED, width=1.3):
    shape = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    shape.line.color.rgb = color; shape.line.width = Pt(width)
    return shape


def page(slide, number, dark=False):
    c = RGBColor(0xB9, 0xAC, 0x9E) if dark else RGBColor(0x9A, 0x90, 0x86)
    text(slide, f"{number:02d}", 12.3, 7.05, 0.55, 0.25, 9, False, c, PP_ALIGN.RIGHT)
    text(slide, "中国矿业大学（北京） · 大学生创新创业训练计划", 0.75, 7.05, 6.5, 0.25, 8, False, c)


def header(slide, kicker, title, number, dark=False):
    color = WHITE if dark else DARK
    sub = RGBColor(0xD7, 0xC9, 0xBB) if dark else MUTED
    text(slide, kicker.upper(), 0.78, 0.52, 5.2, 0.25, 9, True, RED if not dark else GOLD)
    text(slide, title, 0.75, 0.82, 10.8, 0.62, 30, True, color)
    line(slide, 0.78, 1.52, 12.55, 1.52, RED if not dark else RGBColor(0x6E, 0x4A, 0x44), 1.0)
    text(slide, f"{number:02d} / 12", 11.55, 0.54, 1.0, 0.25, 9, True, sub, PP_ALIGN.RIGHT)


def new_slide(bg_color=CREAM):
    s = prs.slides.add_slide(BLANK)
    bg(s, bg_color)
    return s


def picture(slide, path, x, y, w=None, h=None, border=True):
    im = Image.open(path)
    ratio = im.width / im.height
    if w is not None and h is None: h = w / ratio
    if h is not None and w is None: w = h * ratio
    pic = slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    if border:
        pic.line.color.rgb = RGBColor(0x3A, 0x33, 0x2D); pic.line.width = Pt(0.8)
    return pic


def pill(slide, label, x, y, w, color=RED, fill=None):
    rect(slide, x, y, w, 0.28, fill or color, None, True)
    text(slide, label, x, y + 0.045, w, 0.2, 9, True, WHITE if fill is None else color, PP_ALIGN.CENTER)


# ---------------------------------------------------------------------------
# 01 封面
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
rect(s, 0, 0, 0.28, 7.5, RED)
picture(s, ASSETS / "cumtb-banner.png", 0.75, 0.55, 4.9, border=False)
text(s, "大学生创新创业训练计划 · 中期答辩", 0.78, 2.18, 6.5, 0.3, 11, True, RED)
text(s, "计算机课程知识关系网", 0.75, 2.62, 11.5, 0.9, 42, True, DARK)
text(s, "从课程目录到可追溯的跨课知识结构", 0.78, 3.55, 11.2, 0.45, 21, False, RED)
line(s, 0.78, 4.18, 6.2, 4.18, RED, 1.4)
text(s, "26 门课程 · 2731 个知识点 · 3089 条关系 · 12 个专题", 0.78, 4.38, 11.5, 0.32, 12, False, MUTED)
text(s, "中期汇报：数据底座、可视化与独立问答验证", 0.78, 4.78, 10.5, 0.35, 13, False, DARK)
for i, (label, value) in enumerate([("项目负责人", "XXX"), ("指导教师", "XXX"), ("学院 / 专业", "XXX"), ("答辩日期", "2026.11")]):
    x = 0.78 + (i % 2) * 3.2
    y = 5.85 + (i // 2) * 0.42
    text(s, label, x, y, 1.0, 0.22, 9, False, MUTED)
    text(s, value, x + 1.0, y - 0.01, 1.8, 0.24, 10, True, DARK)

# ---------------------------------------------------------------------------
# 02 目录
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "Contents", "中期汇报的四个问题", 2)
items = [
    ("01", "项目要解决什么问题", "课程知识碎片化、关系不可见、路径靠经验"),
    ("02", "中期做到了什么", "数据底座、三层可视化、跨课专题、独立问答"),
    ("03", "还有哪些没做好", "关系语义、模型幻觉、真实用户评估"),
    ("04", "下一步怎么走", "图谱增强问答、学习路径、评估与部署"),
]
for i, (num, title, desc) in enumerate(items):
    y = 1.85 + i * 1.18
    text(s, num, 0.78, y, 0.7, 0.45, 24, True, RED)
    text(s, title, 1.55, y - 0.02, 5.2, 0.4, 20, True, DARK)
    text(s, desc, 6.85, y + 0.02, 5.6, 0.35, 11, False, MUTED)
    line(s, 1.55, y + 0.62, 12.5, y + 0.62, LINE, 0.7)
rect(s, 11.35, 1.78, 0.16, 4.6, RED)
text(s, "MID\nTERM", 11.62, 2.2, 1.0, 1.1, 18, True, RED, spacing=1.0)
text(s, "2026.11", 11.55, 5.72, 1.2, 0.3, 9, False, MUTED)

# ---------------------------------------------------------------------------
# 03 背景
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 项目背景", "课程知识是分段的，但问题是跨课的", 3)
text(s, "学生在课程之间迁移时，缺的不是更多内容，而是内容之间的关系。", 0.78, 1.75, 11.8, 0.4, 13, False, MUTED)
cards = [
    ("01", "概念分散", "同一概念在不同课程里叫法不同，搜索和记忆都被切断。"),
    ("02", "关系隐形", "课程目录只列章节，不表达“用到、实现、对比、先修”。"),
    ("03", "路径靠经验", "下一步学什么，往往取决于学长经验，而不是可解释的依据。"),
]
for i, (num, title, desc) in enumerate(cards):
    x = 0.78 + i * 4.05
    rect(s, x, 2.45, 3.75, 2.65, WHITE, LINE, True)
    text(s, num, x + 0.28, 2.7, 0.6, 0.35, 18, True, RED)
    text(s, title, x + 0.28, 3.15, 3.1, 0.4, 19, True, DARK)
    text(s, desc, x + 0.28, 3.75, 3.1, 0.9, 11, False, MUTED, spacing=1.45)
rect(s, 0.78, 5.62, 11.75, 0.82, RED)
text(s, "课程目录回答“学什么”，不回答“和什么有关、为什么先学它”。", 1.05, 5.82, 11.2, 0.4, 15, True, WHITE)

# ---------------------------------------------------------------------------
# 04 目标与完成度
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "01 / 中期目标", "中期不是结题：先把底座做扎实", 4)
rows = [
    ("01", "知识关系数据", "26 门课 / 2731 个知识点 / 3089 条关系", "已完成", RED),
    ("02", "三层可视化", "总图、课程、专题；桌面与移动端", "已完成", RED),
    ("03", "跨课专题", "12 个专题；专题空间位置沿用总图", "已完成", RED),
    ("04", "独立问答", "流式、多轮、代码块、Key 服务端", "已验证", GOLD),
    ("05", "图谱增强问答", "检索、引用、拒答、学习路径", "下一步", MUTED),
]
for i, (num, title, desc, status, color) in enumerate(rows):
    y = 1.78 + i * 0.95
    text(s, num, 0.78, y, 0.55, 0.3, 11, True, MUTED)
    text(s, title, 1.42, y - 0.04, 3.1, 0.35, 16, True, DARK)
    text(s, desc, 4.55, y, 5.8, 0.3, 11, False, MUTED)
    pill(s, status, 11.0, y + 0.03, 1.18, color if color != GOLD else RGBColor(0x9A, 0x73, 0x32))
    line(s, 0.78, y + 0.55, 12.45, y + 0.55, LINE, 0.6)
text(s, "先验证数据与交互，再谈“智能推荐”。", 0.78, 6.55, 7.5, 0.3, 11, False, MUTED)
text(s, "当前进度：4 / 5", 10.1, 6.52, 2.2, 0.3, 10, True, RED, PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# 05 数据底座（深色）
# ---------------------------------------------------------------------------
s = new_slide(RGBColor(0x18, 0x14, 0x12))
header(s, "02 / 数据底座", "先有一张可追溯的关系网", 5, dark=True)
stats = [("26", "门课程"), ("2731", "个知识点"), ("3089", "条关系"), ("471", "条跨课")]
for i, (num, label) in enumerate(stats):
    x = 0.78 + i * 3.05
    text(s, num, x, 2.05, 2.4, 0.85, 46, True, GOLD if i == 3 else WHITE)
    text(s, label, x, 2.95, 2.4, 0.3, 11, False, RGBColor(0xCE, 0xC2, 0xB5))
text(s, "12 个专题 · 175 个来源 · 每条关系都有类型、条件和来源", 0.78, 3.55, 11.8, 0.35, 12, False, RGBColor(0xCE, 0xC2, 0xB5))
line(s, 0.78, 4.12, 12.4, 4.12, RGBColor(0x4A, 0x3B, 0x34), 0.8)
text(s, "关系类型", 0.78, 4.38, 1.2, 0.3, 10, True, GOLD)
types = [("使用", "2244"), ("约束", "198"), ("表示", "158"), ("实现", "150"), ("转化", "104")]
for i, (label, count) in enumerate(types):
    x = 1.72 + i * 1.28
    text(s, count, x, 4.28, 0.8, 0.32, 17, True, WHITE)
    text(s, label, x, 4.66, 0.8, 0.22, 8.5, False, RGBColor(0xCE, 0xC2, 0xB5))
rect(s, 8.85, 4.3, 3.55, 1.55, RGBColor(0x2A, 0x1B, 0x18), RGBColor(0x5C, 0x3B, 0x34), True)
text(s, "示例关系", 9.1, 4.48, 1.2, 0.25, 9, True, GOLD)
text(s, "emb.rtos  →  os.priority", 9.1, 4.8, 3.1, 0.3, 11, True, WHITE)
text(s, "条件：抢占式调度  ·  来源：FreeRTOS 文档", 9.1, 5.18, 3.2, 0.45, 8.5, False, RGBColor(0xC9, 0xBC, 0xAF))
text(s, "不是“知识点越多越好”，而是“每条边都能解释为什么存在”。", 0.78, 6.35, 11.8, 0.35, 12, False, RGBColor(0xD8, 0xCB, 0xBC))

# ---------------------------------------------------------------------------
# 06 可视化
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "03 / 可视化", "从一张全图，到三种阅读尺度", 6)
picture(s, ASSETS / "graph.png", 0.7, 1.72, 6.65)
text(s, "全图：26 门课的空间分布", 0.75, 6.25, 4.5, 0.25, 9, False, MUTED)
points = [
    ("三层结构", "课程 → 模块 → 知识点，避免一上来就是 3000 个点。"),
    ("跨课筛选", "单独看 471 条跨课关系，回答“课程之间怎么连”。"),
    ("同一套坐标", "课程视图 / 专题视图不重排，保持空间记忆。"),
]
for i, (title, desc) in enumerate(points):
    y = 1.85 + i * 1.5
    text(s, f"0{i+1}", 7.85, y, 0.5, 0.3, 11, True, RED)
    text(s, title, 8.35, y - 0.05, 3.6, 0.35, 17, True, DARK)
    text(s, desc, 8.35, y + 0.38, 4.1, 0.7, 10.5, False, MUTED, spacing=1.35)
    line(s, 7.85, y + 0.95, 12.25, y + 0.95, LINE, 0.6)
text(s, "G6 5.1 · 桌面 1600×1000 · 移动 390×844", 7.85, 6.55, 4.4, 0.25, 9, False, MUTED)

# ---------------------------------------------------------------------------
# 07 专题
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "03 / 专题", "专题是阅读路径，不是新的关系", 7)
picture(s, ASSETS / "topic.png", 0.7, 1.72, 6.25)
text(s, "专题视图：只显示专题成员，位置沿用总图", 0.75, 6.0, 5.5, 0.25, 9, False, MUTED)
text(s, "12", 7.45, 1.88, 1.0, 0.7, 42, True, RED)
text(s, "个跨课专题", 8.35, 2.12, 2.5, 0.3, 12, False, MUTED)
text(s, "从 C 源程序到机器执行", 7.45, 2.75, 4.8, 0.3, 14, True, DARK)
text(s, "网络、物联网与安全", 7.45, 3.15, 4.8, 0.3, 14, True, DARK)
text(s, "图形、图像与视觉", 7.45, 3.55, 4.8, 0.3, 14, True, DARK)
text(s, "数据、学习与决策", 7.45, 3.95, 4.8, 0.3, 14, True, DARK)
text(s, "……", 7.45, 4.35, 1.0, 0.3, 14, True, MUTED)
line(s, 7.45, 4.92, 12.3, 4.92, LINE, 0.7)
text(s, "阅读顺序 ≠ 先修关系", 7.45, 5.12, 4.7, 0.35, 15, True, RED)
text(s, "专题用来“沿着一个问题穿过课程”，不替代课程先修图，也不新增语义边。", 7.45, 5.55, 4.9, 0.85, 10.5, False, MUTED, spacing=1.4)

# ---------------------------------------------------------------------------
# 08 独立问答
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "04 / 独立问答", "先把模型链路跑通，再谈图谱增强", 8)
# 真实问答页的可读化界面示意（内容来自实际模型返回）
rect(s, 0.7, 1.72, 5.6, 4.35, RGBColor(0x15, 0x13, 0x11), RGBColor(0x3B, 0x33, 0x2B), True)
rect(s, 0.7, 1.72, 5.6, 0.46, RGBColor(0x24, 0x1E, 0x1A), None, True)
text(s, "←  返回图谱        问答", 0.92, 1.84, 3.5, 0.22, 8, False, RGBColor(0xD9, 0xCB, 0xBD))
rect(s, 3.02, 2.38, 3.02, 0.56, RED, None, True)
text(s, "用一句话解释进程和线程的区别", 3.16, 2.53, 2.76, 0.25, 8.2, False, WHITE, PP_ALIGN.CENTER)
rect(s, 0.98, 3.1, 4.95, 1.55, RGBColor(0x25, 0x20, 0x1C), RGBColor(0x3D, 0x34, 0x2C), True)
text(s, "进程是操作系统资源分配和保护的最小单位，拥有独立的内存空间；\n线程是 CPU 调度的最小单位，共享所属进程的资源。", 1.16, 3.3, 4.6, 0.9, 9.5, False, RGBColor(0xEC, 0xE4, 0xDA), spacing=1.35)
rect(s, 0.98, 5.32, 4.95, 0.54, RGBColor(0x22, 0x1D, 0x19), RGBColor(0x3D, 0x34, 0x2C), True)
text(s, "输入问题，Enter 发送…", 1.14, 5.49, 3.4, 0.2, 7.5, False, RGBColor(0x9D, 0x91, 0x85))
rect(s, 5.25, 5.39, 0.52, 0.36, RED, None, True)
text(s, "发送", 5.25, 5.48, 0.52, 0.16, 6.5, True, WHITE, PP_ALIGN.CENTER)
text(s, "界面示意：真实页面支持流式、多轮与代码块", 0.75, 6.22, 5.2, 0.24, 8.5, False, MUTED)
boxes = [("浏览器", "ChatView"), ("接口", "/api/chat · SSE"), ("模型", "qwen3.5 / 3.7")]
for i, (label, sub) in enumerate(boxes):
    x = 6.55 + i * 2.0
    rect(s, x, 1.85, 1.68, 0.78, WHITE, LINE, True)
    text(s, label, x + 0.12, 1.96, 1.4, 0.25, 9, True, RED)
    text(s, sub, x + 0.12, 2.22, 1.45, 0.25, 8, False, MUTED)
    if i < 2:
        line(s, x + 1.68, 2.24, x + 1.98, 2.24, RED, 1.0)
text(s, "安全边界", 6.55, 3.05, 1.5, 0.3, 10, True, RED)
text(s, "Key 只在服务端读取，不进前端构建；超时、限流、非法 JSON 自动回退。", 6.55, 3.38, 5.8, 0.55, 10.5, False, MUTED, spacing=1.35)
text(s, "当前能力", 6.55, 4.15, 1.5, 0.3, 10, True, RED)
text(s, "多轮对话 · 流式输出 · Markdown/代码块 · 停止生成 · 本地历史", 6.55, 4.48, 5.9, 0.55, 10.5, False, MUTED, spacing=1.35)
rect(s, 6.55, 5.35, 5.7, 0.8, SOFT, None, True)
text(s, "边界：当前不检索图谱，不声称“可解释推荐”。下一步才做检索增强。", 6.78, 5.55, 5.25, 0.35, 9.5, True, DARK)

# ---------------------------------------------------------------------------
# 09 质量
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "05 / 质量", "数据质量是一等公民", 9)
metrics = [("0", "重复知识点名称"), ("0", "模块作为关系端点"), ("0", "空条件关系"), ("0", "孤立知识点")]
for i, (num, label) in enumerate(metrics):
    x = 0.78 + i * 3.05
    rect(s, x, 1.85, 2.8, 1.55, WHITE, LINE, True)
    text(s, num, x + 0.22, 2.02, 0.8, 0.6, 34, True, RED)
    text(s, label, x + 0.22, 2.78, 2.35, 0.35, 10, False, MUTED)
text(s, "2026-11 全量审计：修正 33 组重复命名、7 条模块端点、199 条空条件；关系全部可回查。", 0.78, 3.7, 11.8, 0.4, 10.5, False, MUTED)
line(s, 0.78, 4.35, 12.45, 4.35, LINE, 0.7)
checks = [("49", "单元测试"), ("8", "浏览器测试"), ("390px", "移动端无横向溢出"), ("0", "前端 Key 泄漏")]
for i, (num, label) in enumerate(checks):
    x = 0.78 + i * 3.05
    text(s, num, x, 4.6, 1.6, 0.45, 22, True, DARK)
    text(s, label, x, 5.1, 2.6, 0.3, 9.5, False, MUTED)
text(s, "审计不是一次性动作：每次新增课程、专题、关系，都跑同一套检查。", 0.78, 6.12, 11.8, 0.35, 11, False, MUTED)

# ---------------------------------------------------------------------------
# 10 问题
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "06 / 问题与不足", "真正难的不是把图做大", 10)
issues = [
    ("01", "数据标注成本高", "关系类型、条件、来源都要人工判断；规模越大，边际成本越高。"),
    ("02", "关系 ≠ 先修", "uses / representation 不能直接当“学习顺序”，课程先修图仍需单独维护。"),
    ("03", "模型幻觉", "独立问答没有图谱约束；下一步必须做候选检索、引用和拒答。"),
    ("04", "缺少真实用户", "目前只有工程验证，没有学生使用数据和学习效果评估。"),
]
for i, (num, title, desc) in enumerate(issues):
    x = 0.78 + (i % 2) * 6.05
    y = 1.82 + (i // 2) * 2.15
    text(s, num, x, y, 0.55, 0.35, 13, True, RED)
    text(s, title, x + 0.62, y - 0.03, 4.7, 0.38, 17, True, DARK)
    text(s, desc, x + 0.62, y + 0.45, 4.9, 0.8, 10.5, False, MUTED, spacing=1.35)
    line(s, x, y + 1.45, x + 5.55, y + 1.45, LINE, 0.6)
text(s, "所以下一步不是继续堆功能，而是补“可信”和“评估”。", 0.78, 6.35, 11.8, 0.35, 12, True, RED)

# ---------------------------------------------------------------------------
# 11 下一步
# ---------------------------------------------------------------------------
s = new_slide(CREAM)
header(s, "06 / 下一步", "从“能查”到“可信、可解释”", 11)
phases = [
    ("01", "中期后 4 周", "图谱增强问答", "候选节点检索 · 关系引用 · 超纲拒答"),
    ("02", "中期后 8 周", "学习路径", "目标/已学诊断 · 先修排序 · 课程路径"),
    ("03", "中期后 12 周", "评估与部署", "20 条任务 · 用户测试 · 上线与迭代"),
]
for i, (num, when, title, desc) in enumerate(phases):
    x = 0.78 + i * 4.15
    rect(s, x, 2.0, 3.75, 3.4, WHITE, LINE, True)
    text(s, num, x + 0.28, 2.22, 0.6, 0.35, 18, True, RED)
    text(s, when, x + 0.28, 2.7, 3.0, 0.3, 10, False, MUTED)
    text(s, title, x + 0.28, 3.15, 3.1, 0.4, 18, True, DARK)
    text(s, desc, x + 0.28, 3.75, 3.0, 0.9, 10, False, MUTED, spacing=1.4)
    if i < 2: line(s, x + 3.75, 3.7, x + 4.15, 3.7, RED, 1.0)
text(s, "关键指标：回答必须有图谱依据；没有依据时明确说“图谱未收录”。", 0.78, 5.9, 11.8, 0.35, 11, False, MUTED)
text(s, "中期之后，重点从“做了多少”转向“是否可信、是否有人用”。", 0.78, 6.35, 11.8, 0.35, 12, True, RED)

# ---------------------------------------------------------------------------
# 12 封底
# ---------------------------------------------------------------------------
s = new_slide(RED)
picture(s, ASSETS / "cumtb-banner.png", 0.75, 0.55, 4.9, border=False)
text(s, "请各位老师批评指正", 0.78, 2.55, 11.8, 0.9, 40, True, WHITE)
line(s, 0.78, 3.72, 5.3, 3.72, GOLD, 1.4)
text(s, "计算机课程知识关系网 · 中期答辩", 0.78, 3.98, 11.5, 0.35, 15, False, RGBColor(0xF2, 0xE6, 0xD8))
text(s, "下一步：图谱增强问答、学习路径与真实用户评估", 0.78, 4.48, 11.5, 0.35, 11, False, RGBColor(0xD9, 0xC7, 0xB5))
text(s, "项目负责人：XXX   ·   指导教师：XXX", 0.78, 6.35, 7.5, 0.3, 10, False, RGBColor(0xE8, 0xD8, 0xC8))
text(s, "2026.11", 11.5, 6.35, 1.0, 0.3, 10, False, RGBColor(0xE8, 0xD8, 0xC8), PP_ALIGN.RIGHT)

# ---------------------------------------------------------------------------
# 演讲备注
# ---------------------------------------------------------------------------
notes = [
    "开场：各位老师好，我汇报的是计算机课程知识关系网的中期进展。先用一句话说明：我们不是再做一个课程目录，而是把课程之间的知识关系整理成可追溯的数据。",
    "今天只讲四件事：为什么做、做到哪、哪里没做好、下一步怎么走。",
    "背景：课程知识是分段的。同一个概念在不同课程里叫法不同；课程目录不表达关系；下一步学什么往往靠经验。这三个问题决定了我们要做关系层，而不是内容堆叠。",
    "中期完成度：数据、可视化、专题、独立问答四块已完成或验证；图谱增强问答还没做。中期不是结题，先把底座做扎实。",
    "数据：26 门课、2731 个知识点、3089 条关系，其中 471 条跨课。每条关系都有类型、条件和来源；不是模型自动生成后直接入库。",
    "可视化：全图不是一张图，而是三种阅读尺度。三层结构降低首屏复杂度；跨课筛选直接回答课程之间怎么连；课程/专题视图沿用总图坐标。",
    "专题：12 个专题是阅读路径，不是新关系。成员是图谱子集，位置沿用总图，所以从总图切到专题不会失去空间记忆。",
    "独立问答：当前不读取图谱。先验证模型接入、流式、安全边界；Key 只在服务端。下一步再做检索增强，避免一开始就把模型和图谱绑死。",
    "质量：全量审计后，重复名称、模块端点、空条件、孤立点都清零；49 项单元测试、8 项浏览器测试通过。数据质量是项目的一部分，不是附属工作。",
    "问题：数据标注成本、关系语义不等于先修、模型幻觉、缺少真实用户。这四个问题决定了下一步不是继续堆功能，而是补可信和评估。",
    "下一步：4 周做图谱增强问答，8 周做学习路径，12 周做评估与部署。关键指标是回答有图谱依据，没有依据要拒答。",
    "结束：请各位老师批评指正。",
]
for i, s in enumerate(prs.slides):
    if i < len(notes):
        s.notes_slide.notes_text_frame.text = notes[i]

prs.save(OUT)
print("saved", OUT, "slides", len(prs.slides))
