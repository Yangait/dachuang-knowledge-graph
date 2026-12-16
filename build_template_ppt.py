# -*- coding: utf-8 -*-
"""中国矿业大学（北京）中期答辩模板：按参考照片的版式，内容为占位。"""
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

ROOT = Path(r"C:\Users\30275\Desktop\大创二dsh")
A = ROOT / "template_assets"
OUT = ROOT / "中国矿业大学北京-中期答辩-模板.pptx"

RED = RGBColor(0x87, 0x00, 0x00)
DARKRED = RGBColor(0x6E, 0x0A, 0x0A)
BLACK = RGBColor(0x1A, 0x1A, 0x1A)
GREY = RGBColor(0x6B, 0x6B, 0x6B)
LIGHT = RGBColor(0xF2, 0xF2, 0xF2)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xC9, 0xC9, 0xC9)
FONT = "Microsoft YaHei"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def bg(slide, color=WHITE):
    fill = slide.background.fill; fill.solid(); fill.fore_color.rgb = color


def rect(slide, x, y, w, h, fill=None, line=None, radius=False, line_w=0.8):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                   Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: shape.fill.background()
    else: shape.fill.solid(); shape.fill.fore_color.rgb = fill
    if line is None: shape.line.fill.background()
    else: shape.line.color.rgb = line; shape.line.width = Pt(line_w)
    if radius:
        try: shape.adjustments[0] = 0.06
        except Exception: pass
    return shape


def oval(slide, x, y, w, h, fill=None, line=None, line_w=1.0):
    shape = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: shape.fill.background()
    else: shape.fill.solid(); shape.fill.fore_color.rgb = fill
    if line is None: shape.line.fill.background()
    else: shape.line.color.rgb = line; shape.line.width = Pt(line_w)
    return shape


def text(slide, content, x, y, w, h, size=18, bold=False, color=BLACK, align=PP_ALIGN.LEFT,
         spacing=1.15, anchor=MSO_ANCHOR.TOP, font=FONT, space_after=0):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, line in enumerate(str(content).split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align; p.line_spacing = spacing; p.space_after = Pt(space_after)
        r = p.add_run(); r.text = line
        r.font.name = font; r.font.size = Pt(size); r.font.bold = bold; r.font.color.rgb = color
    return box


def line(slide, x1, y1, x2, y2, color=RED, width=1.0):
    shp = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    shp.line.color.rgb = color; shp.line.width = Pt(width)
    return shp


def picture(slide, path, x, y, w=None, h=None):
    im = Image.open(path); ratio = im.width / im.height
    if w is not None and h is None: h = w / ratio
    if h is not None and w is None: w = h * ratio
    return slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))


def slide():
    s = prs.slides.add_slide(BLANK); bg(s, WHITE); return s


def full_waves(s):
    picture(s, A / "wave-top.png", 0, 0, 13.333)
    picture(s, A / "wave-bottom.png", 0, 5.35, 13.333)


def content_waves(s):
    picture(s, A / "wave-bottom.png", 0, 5.45, 13.333)


def tabs(s, active):
    labels = [("研究内容", 7.65), ("研究进展", 8.95), ("困难与问题", 10.25), ("研究计划", 11.65)]
    for label, x in labels:
        on = label == active
        text(s, label, x, 0.22, 1.15, 0.25, 8, on, RED if on else BLACK, PP_ALIGN.CENTER)
        if on: line(s, x + 0.1, 0.52, x + 1.05, 0.52, RED, 1.4)


def header(s, number, title, active="研究内容"):
    picture(s, A / "cumtb-emblem-circle.png", 0.28, 0.16, 0.52)
    text(s, str(number), 0.95, 0.19, 0.55, 0.28, 10, True, RED)
    text(s, title, 1.45, 0.17, 5.9, 0.38, 19, True, BLACK)
    tabs(s, active)
    line(s, 0.78, 0.9, 12.55, 0.9, LINE, 0.7)


def placeholder_image(s, x, y, w, h, label="此处插入实验图 / 系统截图"):
    rect(s, x, y, w, h, LIGHT, LINE, False)
    text(s, label, x + 0.1, y + h / 2 - 0.15, w - 0.2, 0.3, 8.5, False, GREY, PP_ALIGN.CENTER)


def page_no(s, n):
    text(s, str(n), 12.5, 7.12, 0.45, 0.2, 8, False, GREY, PP_ALIGN.RIGHT)


# 01 cover
s = slide(); full_waves(s)
picture(s, A / "cumtb-banner.png", 4.15, 0.5, 4.9)
text(s, "毕业论文中期答辩模板", 0.8, 2.15, 11.7, 0.8, 38, True, BLACK, PP_ALIGN.CENTER)
text(s, "Graduation Thesis Mid-term Defense Template", 0.8, 2.93, 11.7, 0.3, 13, False, GREY, PP_ALIGN.CENTER)
line(s, 4.25, 3.5, 9.1, 3.5, RGBColor(0xB9, 0x8E, 0x8E), 0.8)
text(s, "◆  ◆  ◆", 6.2, 3.4, 1.0, 0.2, 8, False, RED, PP_ALIGN.CENTER)
fields = [("答辩人", "XXX"), ("导  师", "XXX"), ("班  级", "XXX"), ("日  期", "2026.11")]
for i, (label, value) in enumerate(fields):
    x = 2.55 + (i % 2) * 4.5
    y = 4.4 + (i // 2) * 0.65
    rect(s, x, y + 0.05, 0.18, 0.18, RED, None)
    text(s, label, x + 0.35, y, 0.8, 0.25, 10, False, GREY)
    text(s, value, x + 1.2, y, 1.5, 0.25, 10, True, BLACK)
text(s, "中国矿业大学（北京）", 5.2, 6.55, 3.0, 0.25, 9, False, GREY, PP_ALIGN.CENTER)

# 02 contents
s = slide(); full_waves(s)
oval(s, 1.05, 2.0, 2.35, 2.35, None, RED, 0.9)
oval(s, 1.2, 2.15, 2.05, 2.05, None, RGBColor(0xC9, 0x9A, 0x9A), 0.7)
text(s, "目录", 1.45, 2.95, 1.6, 0.4, 22, True, RED, PP_ALIGN.CENTER)
items = [("01", "研究内容介绍"), ("02", "研究工作进展"), ("03", "存在的困难及问题"), ("04", "下一步研究计划")]
for i, (n, t) in enumerate(items):
    y = 1.62 + i * 1.08
    text(s, n, 4.65, y, 0.7, 0.35, 19, True, RED)
    text(s, t, 5.55, y - 0.02, 5.4, 0.38, 20, True, BLACK)
    line(s, 5.55, y + 0.48, 11.8, y + 0.48, LINE, 0.7)
page_no(s, 2)

# 03 part one
s = slide(); full_waves(s)
oval(s, 1.05, 2.05, 2.4, 2.4, None, RED, 0.9)
text(s, "01", 1.35, 2.65, 1.8, 0.6, 34, True, RED, PP_ALIGN.CENTER)
text(s, "PART ONE", 1.3, 3.35, 1.9, 0.25, 10, True, RED, PP_ALIGN.CENTER)
text(s, "研究内容介绍", 5.55, 2.2, 6.3, 0.6, 32, True, BLACK)
text(s, "Research Contents", 5.6, 2.9, 5.0, 0.3, 13, False, GREY)
line(s, 5.6, 3.35, 8.7, 3.35, RED, 1.0)
for i, t in enumerate(["研究背景", "研究意义", "国内外研究现状", "课题研究内容"]):
    text(s, "▸  " + t, 5.75, 3.7 + i * 0.58, 5.0, 0.3, 12, False, BLACK)
page_no(s, 3)

# 04 1.1 background
s = slide(); content_waves(s); header(s, "1.1", "研究背景", "研究内容")
text(s, "此处用三句话说明研究背景：问题是什么、为什么重要、现有做法缺什么。", 0.8, 1.25, 11.8, 0.3, 10, False, GREY)
cards = [("01", "问题现状", "此处输入问题现状，用总结性语句概括即可。"), ("02", "现有不足", "此处输入现有方法/平台的不足，避免堆细节。"), ("03", "研究切入", "此处输入本研究的切入点，和不足一一对应。")]
for i, (n, t, d) in enumerate(cards):
    x = 0.8 + i * 4.0
    rect(s, x, 1.9, 3.7, 2.75, WHITE, LINE, True)
    text(s, n, x + 0.25, 2.1, 0.5, 0.3, 12, True, RED)
    text(s, t, x + 0.25, 2.5, 3.1, 0.35, 17, True, BLACK)
    text(s, d, x + 0.25, 3.05, 3.1, 0.9, 10, False, GREY, spacing=1.45)
rect(s, 0.8, 5.15, 11.75, 0.6, RED)
text(s, "此处输入一句研究问题陈述：本研究要解决……问题。", 1.05, 5.31, 11.2, 0.3, 11, True, WHITE)
page_no(s, 4)

# 05 1.2 significance
s = slide(); content_waves(s); header(s, "1.2", "研究意义", "研究内容")
oval(s, 1.0, 1.45, 2.15, 2.15, None, RED, 0.8); oval(s, 1.22, 1.67, 1.7, 1.7, RED, None)
text(s, "理论意义", 1.22, 2.35, 1.7, 0.25, 10, True, WHITE, PP_ALIGN.CENTER)
rect(s, 3.45, 1.5, 8.8, 1.75, WHITE, LINE, True)
text(s, "此处输入理论意义", 3.7, 1.7, 8.2, 0.3, 12, True, RED)
text(s, "用总结性语句概括：对现有理论/模型的补充、修正或扩展；不要写成研究内容复述。", 3.7, 2.1, 8.2, 0.8, 10, False, GREY, spacing=1.4)
rect(s, 1.0, 3.55, 8.8, 1.75, WHITE, LINE, True)
text(s, "此处输入现实意义", 1.25, 3.75, 8.2, 0.3, 12, True, RED)
text(s, "用总结性语句概括：对行业、教学、管理或工程的直接价值；尽量给对象和场景。", 1.25, 4.15, 8.2, 0.8, 10, False, GREY, spacing=1.4)
oval(s, 10.45, 3.35, 2.15, 2.15, None, RED, 0.8); oval(s, 10.67, 3.57, 1.7, 1.7, RED, None)
text(s, "现实意义", 10.67, 4.25, 1.7, 0.25, 10, True, WHITE, PP_ALIGN.CENTER)
text(s, "提示：一页只讲“为什么值得做”，不展开方法。", 0.8, 5.7, 8.0, 0.25, 8.5, False, GREY)
page_no(s, 5)

# 06 1.3 related work
s = slide(); content_waves(s); header(s, "1.3", "国内外研究现状", "研究内容")
rect(s, 5.0, 1.18, 3.2, 0.36, RED, None, True)
text(s, "研究现状分析", 5.0, 1.27, 3.2, 0.2, 9, True, WHITE, PP_ALIGN.CENTER)
fields = [
    ("研究领域一", "查阅文献资料和论文；对研究方向提出理论假设；设计研究方法；论文框架及内容撰写。"),
    ("研究领域二", "查阅文献资料和论文；对研究方向提出理论假设；设计研究方法；论文框架及内容撰写。"),
    ("研究领域三", "查阅文献资料和论文；对研究方向提出理论假设；设计研究方法；论文框架及内容撰写。"),
    ("研究领域四", "查阅文献资料和论文；对研究方向提出理论假设；设计研究方法；论文框架及内容撰写。"),
    ("研究领域五", "查阅文献资料和论文；对研究方向提出理论假设；设计研究方法；论文框架及内容撰写。"),
]
for i, (title, body) in enumerate(fields):
    x = 0.72 + i * 2.38
    rect(s, x, 1.85, 2.2, 2.9, WHITE, LINE, True)
    text(s, title, x + 0.12, 2.02, 1.95, 0.25, 8, True, WHITE, PP_ALIGN.CENTER)
    rect(s, x + 0.08, 1.95, 1.98, 0.28, RED, None)
    text(s, title, x + 0.12, 2.01, 1.95, 0.18, 7.5, True, WHITE, PP_ALIGN.CENTER)
    text(s, body, x + 0.14, 2.4, 1.9, 1.7, 7.2, False, GREY, spacing=1.35)
    line(s, 6.6, 1.56, x + 1.1, 1.85, RGBColor(0xC9, 0x9A, 0x9A), 0.7)
text(s, "总结", 0.75, 5.2, 0.7, 0.25, 9, True, RED)
text(s, "描述各领域研究进展的逻辑关系，指出共同缺口，并引出本研究的切入点。", 1.5, 5.2, 10.5, 0.3, 8.8, False, GREY)
page_no(s, 6)

# 07 1.4 research content
s = slide(); content_waves(s); header(s, "1.4", "课题研究内容", "研究内容")
text(s, "研究目标", 0.8, 1.2, 1.2, 0.28, 10, True, RED)
text(s, "基于……方法/理论，解决……问题，形成……系统/结论。", 1.95, 1.2, 10.4, 0.3, 9, False, GREY)
line(s, 0.8, 1.58, 12.5, 1.58, LINE, 0.7)
contents = [("研究内容一", "简述研究内容，确保信息完整、避免细节堆砌。"), ("研究内容二", "简述研究内容，确保信息完整、避免细节堆砌。"), ("研究内容三", "简述研究内容，确保信息完整、避免细节堆砌。")]
for i, (t, d) in enumerate(contents):
    x = 0.8 + i * 4.0
    rect(s, x, 1.85, 3.7, 2.8, WHITE, LINE, True)
    rect(s, x, 1.85, 3.7, 0.38, RED, None)
    text(s, t, x + 0.2, 1.94, 3.2, 0.22, 9, True, WHITE, PP_ALIGN.CENTER)
    text(s, d, x + 0.22, 2.5, 3.2, 0.9, 10, False, GREY, spacing=1.45)
    text(s, "预期结果", x + 0.22, 3.55, 1.4, 0.25, 9, True, RED)
    text(s, "此处输入预期结果。", x + 0.22, 3.9, 3.2, 0.3, 9, False, GREY)
    if i < 2: text(s, "→", x + 3.76, 3.05, 0.25, 0.3, 16, True, RED)
text(s, "提示：三块内容按“理论—方法—验证”或“数据—模型—应用”排，不要并列同义。", 0.8, 5.4, 11.6, 0.25, 8.5, False, GREY)
page_no(s, 7)

# 08 part two
s = slide(); full_waves(s)
oval(s, 1.05, 2.05, 2.4, 2.4, None, RED, 0.9)
text(s, "02", 1.35, 2.65, 1.8, 0.6, 34, True, RED, PP_ALIGN.CENTER)
text(s, "PART TWO", 1.3, 3.35, 1.9, 0.25, 10, True, RED, PP_ALIGN.CENTER)
text(s, "研究工作进展", 5.55, 2.2, 6.3, 0.6, 32, True, BLACK)
text(s, "Research Progress", 5.6, 2.9, 5.0, 0.3, 13, False, GREY)
line(s, 5.6, 3.35, 8.7, 3.35, RED, 1.0)
for i, t in enumerate(["研究内容一", "研究内容二", "研究内容三", "研究进展小结"]):
    text(s, "▸  " + t, 5.75, 3.7 + i * 0.58, 5.0, 0.3, 12, False, BLACK)
page_no(s, 8)

# 09 2.1 progress one
s = slide(); content_waves(s); header(s, "2.1", "研究内容一", "研究进展")
placeholder_image(s, 0.75, 1.2, 6.2, 4.35, "此处插入实验结果图 / 系统截图")
text(s, "实验结果", 7.35, 1.25, 1.6, 0.3, 11, True, RED)
text(s, "此处描述实验结果。先用一句话给结论，再补充关键数据或对比。", 8.85, 1.25, 4.0, 0.55, 9, False, GREY, spacing=1.35)
line(s, 7.35, 1.85, 12.4, 1.85, LINE, 0.7)
text(s, "研究讨论", 7.35, 2.1, 1.6, 0.3, 11, True, RED)
text(s, "此处描述研究讨论：与已有工作相比，结果差异在哪里；为什么会出现这种差异；下一步怎么验证。", 7.35, 2.5, 5.0, 1.5, 9.3, False, GREY, spacing=1.45)
line(s, 7.35, 4.25, 12.4, 4.25, LINE, 0.7)
text(s, "提示：图占 60%，文字占 40%；图中标注单位、样本量、显著性。", 7.35, 4.5, 5.0, 0.7, 8.5, False, GREY, spacing=1.3)
page_no(s, 9)

# 10 2.2 progress two
s = slide(); content_waves(s); header(s, "2.2", "研究内容二", "研究进展")
placeholder_image(s, 0.75, 1.2, 3.0, 2.0, "实验图一")
placeholder_image(s, 3.95, 1.2, 3.0, 2.0, "实验图二")
text(s, "XX 实验现象产生的主要原因", 7.3, 1.25, 5.1, 0.3, 10, True, RED)
for i, t in enumerate(["此处填写原因一，尽量对应图中现象。", "此处填写原因二，尽量对应图中现象。", "此处填写原因三，尽量对应图中现象。", "此处填写原因四，尽量对应图中现象。"]):
    text(s, "•  " + t, 7.35, 1.75 + i * 0.55, 5.0, 0.3, 8.8, False, GREY)
placeholder_image(s, 0.75, 3.55, 3.0, 1.9, "实验图三")
placeholder_image(s, 3.95, 3.55, 3.0, 1.9, "实验图四")
text(s, "提示：同一页的两组图要对齐同一变量；右侧原因不超过四条。", 7.35, 4.7, 5.0, 0.6, 8.5, False, GREY, spacing=1.3)
page_no(s, 10)

# 11 2.3 progress three
s = slide(); content_waves(s); header(s, "2.3", "研究内容三", "研究进展")
placeholder_image(s, 0.7, 1.2, 2.1, 1.6, "图 A")
placeholder_image(s, 2.95, 1.2, 2.1, 1.6, "图 B")
placeholder_image(s, 5.2, 1.2, 2.1, 1.6, "图 C")
placeholder_image(s, 0.7, 3.0, 6.6, 1.9, "此处插入统计图 / 对比图")
text(s, "XX 实验结果", 7.55, 1.25, 4.5, 0.28, 10, True, RED)
text(s, "此处输入实验结果，先结论后数据；与对照组/基线对比。", 7.55, 1.62, 4.7, 0.55, 8.8, False, GREY, spacing=1.3)
text(s, "XX 实验讨论", 7.55, 2.45, 4.5, 0.28, 10, True, RED)
text(s, "此处输入讨论，解释结果、局限和下一步。", 7.55, 2.82, 4.7, 0.55, 8.8, False, GREY, spacing=1.3)
rect(s, 0.7, 5.2, 11.9, 0.55, RGBColor(0xF5, 0xF5, 0xF5), None, True)
text(s, "结论：此处输入对应结论，产生某种现象的主要原因等；一页只留一个结论。", 0.92, 5.34, 11.4, 0.28, 8.5, True, BLACK)
page_no(s, 11)

# 12 part three
s = slide(); full_waves(s)
oval(s, 1.05, 2.05, 2.4, 2.4, None, RED, 0.9)
text(s, "03", 1.35, 2.65, 1.8, 0.6, 34, True, RED, PP_ALIGN.CENTER)
text(s, "PART THREE", 1.3, 3.35, 2.2, 0.25, 10, True, RED, PP_ALIGN.CENTER)
text(s, "存在的困难及问题", 5.55, 2.2, 6.3, 0.6, 32, True, BLACK)
text(s, "Problems & Difficulties", 5.6, 2.9, 5.0, 0.3, 13, False, GREY)
line(s, 5.6, 3.35, 8.7, 3.35, RED, 1.0)
for i, t in enumerate(["数据与样本", "方法与实现", "评价与验证", "下一步调整"]):
    text(s, "▸  " + t, 5.75, 3.7 + i * 0.58, 5.0, 0.3, 12, False, BLACK)
page_no(s, 12)

# 13 3.1 problems
s = slide(); content_waves(s); header(s, "3.1", "困难与问题", "困难与问题")
items = [("01", "数据层面", "此处填写数据获取、标注、清洗或样本量的问题。"), ("02", "方法层面", "此处填写模型/算法/实验设计上的困难。"), ("03", "评价层面", "此处填写指标、基线或用户验证的问题。"), ("04", "进度层面", "此处填写时间、资源或协作上的风险。")]
for i, (n, t, d) in enumerate(items):
    x = 0.8 + (i % 2) * 6.0
    y = 1.25 + (i // 2) * 2.2
    text(s, n, x, y, 0.5, 0.3, 12, True, RED)
    text(s, t, x + 0.55, y - 0.02, 4.8, 0.35, 15, True, BLACK)
    text(s, d, x + 0.55, y + 0.45, 4.9, 0.7, 9.5, False, GREY, spacing=1.4)
    line(s, x, y + 1.4, x + 5.5, y + 1.4, LINE, 0.6)
page_no(s, 13)

# 14 part four
s = slide(); full_waves(s)
oval(s, 1.05, 2.05, 2.4, 2.4, None, RED, 0.9)
text(s, "04", 1.35, 2.65, 1.8, 0.6, 34, True, RED, PP_ALIGN.CENTER)
text(s, "PART FOUR", 1.3, 3.35, 2.0, 0.25, 10, True, RED, PP_ALIGN.CENTER)
text(s, "下一步研究计划", 5.55, 2.2, 6.3, 0.6, 32, True, BLACK)
text(s, "Future Work", 5.6, 2.9, 5.0, 0.3, 13, False, GREY)
line(s, 5.6, 3.35, 8.7, 3.35, RED, 1.0)
for i, t in enumerate(["近期计划", "关键节点", "预期成果", "风险与备选"]):
    text(s, "▸  " + t, 5.75, 3.7 + i * 0.58, 5.0, 0.3, 12, False, BLACK)
page_no(s, 14)

# 15 4.1 plan
s = slide(); content_waves(s); header(s, "4.1", "下一步研究计划", "研究计划")
phases = [("第 1 阶段", "此处填写时间", "任务一", "交付物/验收标准"), ("第 2 阶段", "此处填写时间", "任务二", "交付物/验收标准"), ("第 3 阶段", "此处填写时间", "任务三", "交付物/验收标准")]
for i, (w, t, task, out) in enumerate(phases):
    x = 0.8 + i * 4.0
    rect(s, x, 1.4, 3.7, 3.0, WHITE, LINE, True)
    text(s, w, x + 0.22, 1.58, 1.5, 0.25, 9, True, RED)
    text(s, t, x + 1.55, 1.58, 1.9, 0.25, 8.5, False, GREY, PP_ALIGN.RIGHT)
    text(s, task, x + 0.22, 2.05, 3.2, 0.35, 15, True, BLACK)
    text(s, "具体工作：此处填写 2–3 项。", x + 0.22, 2.55, 3.2, 0.55, 8.8, False, GREY)
    text(s, "交付：" + out, x + 0.22, 3.5, 3.2, 0.4, 8.5, True, RED)
    if i < 2: line(s, x + 3.7, 2.9, x + 4.0, 2.9, RED, 1.0)
text(s, "里程碑：此处写一个可检查的节点，例如“完成 20 条评估 + 1 次用户测试”。", 0.8, 4.9, 11.6, 0.3, 9, False, GREY)
page_no(s, 15)

# 16 4.3 future
s = slide(); content_waves(s); header(s, "4.3", "未来展望", "研究计划")
oval(s, 0.75, 2.0, 2.5, 2.5, RED, None)
text(s, "未来\n展望", 0.75, 2.85, 2.5, 0.8, 16, True, WHITE, PP_ALIGN.CENTER, spacing=1.2)
items = [("小标题 1", "紧密结合研究主题和当前实际，提出前瞻性、可行的发展方向。"), ("小标题 2", "紧密结合研究主题和当前实际，提出前瞻性、可行的发展方向。"), ("小标题 3", "紧密结合研究主题和当前实际，提出前瞻性、可行的发展方向。"), ("小标题 4", "紧密结合研究主题和当前实际，提出前瞻性、可行的发展方向。")]
for i, (t, d) in enumerate(items):
    y = 1.25 + i * 1.15
    rect(s, 3.55, y, 1.65, 0.38, RED, None, True)
    text(s, t, 3.55, y + 0.07, 1.65, 0.22, 8, True, WHITE, PP_ALIGN.CENTER)
    text(s, d, 5.35, y + 0.02, 7.2, 0.6, 9, False, GREY, spacing=1.35)
page_no(s, 16)

# 17 honors
s = slide()
rect(s, 0, 0, 2.35, 7.5, RED, None)
picture(s, A / "cumtb-emblem-circle.png", 0.45, 0.55, 1.4)
text(s, "中国矿业大学\n（北京）", 0.35, 2.25, 1.65, 0.7, 11, True, WHITE, PP_ALIGN.CENTER, spacing=1.2)
text(s, "个人荣誉", 2.95, 0.7, 4.0, 0.5, 25, True, BLACK)
line(s, 2.95, 1.3, 5.7, 1.3, RED, 1.0)
text(s, "论文发表情况", 2.95, 1.65, 3.0, 0.3, 13, True, RED)
for i, t in enumerate(["此处填写论文题目、期刊/会议、时间。", "此处填写论文题目、期刊/会议、时间。"]):
    text(s, "•  " + t, 3.25, 2.05 + i * 0.45, 8.8, 0.3, 9, False, GREY)
text(s, "竞赛获奖情况", 2.95, 3.25, 3.0, 0.3, 13, True, RED)
for i, t in enumerate(["此处填写竞赛名称、奖项、时间。", "此处填写竞赛名称、奖项、时间。", "此处填写竞赛名称、奖项、时间。"]):
    text(s, "•  " + t, 3.25, 3.65 + i * 0.45, 8.8, 0.3, 9, False, GREY)
text(s, "模板提示：没有成果可改为“阶段性成果/参与项目/技能证书”。", 2.95, 6.55, 8.8, 0.3, 8.5, False, GREY)
page_no(s, 17)

# 18 closing
s = slide(); full_waves(s)
picture(s, A / "cumtb-banner.png", 4.2, 0.5, 4.9)
text(s, "敬请各位老师批评指正！", 0.8, 2.6, 11.7, 0.8, 34, True, RED, PP_ALIGN.CENTER)
text(s, "此处输入毕业论文题目", 0.8, 3.5, 11.7, 0.3, 12, False, GREY, PP_ALIGN.CENTER)
line(s, 4.3, 3.95, 9.0, 3.95, RGBColor(0xB9, 0x8E, 0x8E), 0.8)
fields = [("答辩人", "XXX"), ("导 师", "XXX"), ("班 级", "XXX"), ("日 期", "2026.11")]
for i, (label, value) in enumerate(fields):
    x = 2.7 + (i % 2) * 4.5
    y = 4.5 + (i // 2) * 0.65
    text(s, label, x, y, 0.8, 0.25, 10, False, GREY)
    text(s, value, x + 1.0, y, 1.5, 0.25, 10, True, BLACK)

# Notes: usage guidance
guide = [
    "封面：替换题目、答辩人、导师、班级、日期；校名横幅已换为中国矿业大学（北京），请勿再放其他学校标识。",
    "目录：四个部分与后面章节对应；如学校要求五部分，可复制一行并调整编号。",
    "章节页：用于研究内容、研究进展、困难与问题、下一步计划四个部分。",
    "1.1 研究背景：三张卡片分别写问题现状、现有不足、研究切入；底部红条写一句研究问题。",
    "1.2 研究意义：左侧理论意义，右侧现实意义；一页只讲为什么值得做，不展开方法。",
    "1.3 国内外研究现状：五个研究领域可增删；每个领域按“做法—局限—启示”写；底部总结共同缺口。",
    "1.4 课题研究内容：研究目标一句话；三块内容按理论—方法—验证或数据—模型—应用排列。",
    "2.1 研究内容一：左侧放实验图/系统截图，右侧写结果与讨论；图占 60%，文字 40%。",
    "2.2 研究内容二：两组图对齐同一变量；右侧原因不超过四条。",
    "2.3 研究内容三：三张小图 + 一张统计图；底部只留一个结论。",
    "3.1 困难与问题：按数据、方法、评价、进度四类写，每类写“问题—影响—应对”。",
    "4.1 下一步计划：三个阶段，每个阶段必须有可验收的交付物。",
    "4.3 未来展望：四个方向，和当前研究主题、实际情况对应。",
    "个人荣誉：如无论文/竞赛，可改成阶段性成果、参与项目、技能证书。",
    "封底：替换题目与个人信息；校名横幅保持中国矿业大学（北京）。",
]
for i, slide_obj in enumerate(prs.slides):
    if i < len(guide):
        slide_obj.notes_slide.notes_text_frame.text = guide[i]

prs.save(OUT)
print("saved", OUT, "slides", len(prs.slides))
