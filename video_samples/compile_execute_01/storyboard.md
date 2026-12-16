# 样片 01 · 从 C 源程序到机器执行

- 专题：`compile_execute`（从 C 源程序到机器执行）
- 片长：约 82 秒
- 画幅：1920×1080 / 30fps / 16:9
- 外观：C 夜曲（night）
- 目标观众：刚学完 C 语言、正在学编译原理／计算机组成原理／操作系统的本科生
- 一句话论点：**一行 C 语句之所以能在计算机上执行，是因为编译把意图逐层降级成机器指令，而硬件用取指—译码—执行—写回把指令重新变成结果。**
- 学习目标：
  1. 能按顺序说出预处理、前端、中间表示与代码生成、汇编与链接、装载、处理器执行六个阶段。
  2. 能指出每个阶段“输入什么、输出什么”，而不是只记名词。
  3. 能把 `add(3,4)` 这条高层语句与一条 32 位 `add` 指令、寄存器 `a0/a1` 和 ALU 的一次运算对应起来。
  4. 能理解“编译”和“执行”不是两件互不相干的事：ISA、ABI、目标文件、地址空间和 CPU 数据通路是接在一起的。

---

## 一、示例程序

以 RISC-V RV32I 为教学目标（数据源中的 `co.isa` 也以 RISC-V 为依据）；x86-64 的寄存器名和指令编码不同，但阶段与原理相同。

`main.c`

```c
#define A 3
int add(int, int);
int main(void) {
    return add(A, 4);
}
```

`add.c`

```c
int add(int x, int y) {
    return x + y;
}
```

为了把“加法本身”看清楚，片中聚焦 `add` 函数；真实编译器可能内联、优化或改变指令选择，片中采用**优化后的叶子函数**这一条合法路径作示意。

---

## 二、事实表（上屏事实与依据）

| # | 片中说法 | 依据 / 边界 |
|---|---|---|
| 1 | C 源程序先经过预处理，宏会展开；预处理后形成翻译单元 | WG14 N1570（C11 草案）5.1.1.1、5.1.1.2；GCC 编译阶段 |
| 2 | 多个 `.c` 文件可以分别编译成各自的目标文件，链接时再合并 | GCC `-c`；GNU ld；C 的分别翻译模型 |
| 3 | 前端把字符流切成词素（lexeme），再产生记号（token）；语法分析按文法构造语法树 / AST | Stanford CS143；LLVM 词法分析与 AST 文档 |
| 4 | 语义分析检查类型；`int + int` 的结果是 `int` | Stanford CS143；C11 类型规则 |
| 5 | 编译器可把 AST 降为中间表示；三地址代码是 IR 的一种形式 | Stanford CS143；LLVM Language Reference |
| 6 | 后端在目标 ISA 约束下做指令选择；RISC-V 的 `add` 是 R 型指令 | LLVM Target-Independent Code Generator；RISC-V RV32I |
| 7 | RISC-V 整数调用约定：参数优先放 `a0–a7`，返回值放 `a0` | RISC-V Calling Convention / ABI |
| 8 | `add a0,a0,a1` 的 32 位编码为 `0x00B50533`（opcode `0110011`、funct3 `000`、funct7 `0000000`、rd `01010`、rs1 `01010`、rs2 `01011`） | RISC-V RV32I 指令编码；按字段逐位计算 |
| 9 | 目标文件以节组织代码、数据和链接信息；链接器做符号解析与重定位 | GNU ld；ELF 目标文件格式；LLVM |
| 10 | 装载器把可执行映像映射进进程地址空间；MMU 依据页表把虚拟地址转换成物理地址 | MIT xv6；RISC-V Supervisor-Level ISA；操作系统分页 |
| 11 | CPU 的逻辑处理阶段是取指、译码、执行、写回；PC 保存/指向指令地址 | MIT 6.823；RISC-V RV32I |
| 12 | 程序最终以退出状态 `7` 结束 | C 的 `main` 返回值语义；POSIX 进程退出状态；`echo $?` 可观察 |

### 明确标注的示意

- 目标 ISA 选 RISC-V RV32I；不声称用户机器一定是 RISC-V。
- 页表项、物理页框和具体地址是示意，不对应某台机器的真实地址。
- CPU 场景里的 `PC=0x1000`、`ra=0x1044` 等数值是示意；用来表达“PC+4、ret 跳到返回地址”的关系，不是某份真实二进制。
- 片中的链接采用**静态链接**路径；真实程序还可能使用动态链接、PIE、启动代码和 libc。
- 可执行文件入口通常是 `_start` 等启动代码，而不是直接等于 `main`；片中在“入口”处快速带过，随后聚焦 `add`。
- 目标文件的节会因编译器、优化级别和文件格式而变化；片中以 `.text`、`.symtab`、`.rela.text` 为主。
- 指令周期是逻辑划分；真实处理器可以流水、乱序、融合，不要求每条指令独占四个阶段。

---

## 三、视觉语言

| 元素 | 含义 |
|---|---|
| 金色 `#F8D893` | C 语言 / 源程序 / 被搬运的数据值 |
| 冰蓝 `#64E3F6` | 编译器的结构、变换、机器指令 |
| 紫色 `#8477D0` | 虚拟地址 / 操作系统映射 |
| 玫红 `#E84B75` | 当前正在发生的执行、控制信号、结果 |
| 白色 `#F8F9F8` | 结构线、标题、阅读文字 |
| 顶部细轨 | 六个阶段的当前位置，不抢画面 |

避免大面积静态段落、PPT 卡片堆叠和无意义粒子。所有图形都为“正在发生什么”服务：宏替换、树生长、指令字段拼合、符号连线、页表映射、数据在数据通路中流动。

词法分析阶段左下角保留一张小的“RE → NFA → DFA → 扫描器”支撑卡，把离散数学中的自动机与编译前端的词法识别接上；它不是主线，但在 18–25 秒与记号流同时存在，给“为什么字符可以自动切成 token”一个可见的数学依据。

阶段之间用约 0.76 秒的章节过渡卡（编号 + 阶段名）承接：上一场的版式先淡出，卡片在暗底上给出下一页的定位，再淡入下一场。这样不会让两套不同的版式重叠成双重曝光，也不会在交接处留下空场；卡片只做定位，不承载新知识。

---

## 四、分镜表

| 时间 | 阶段 | 字幕（中文 / English） | 屏上是什么、在做什么 | 声音 |
|---|---|---|---|---|
| 0.0–7.2 | 钩子 | 两行 C，怎样变成 CPU 里的{一次加法}？ / How does C become an addition inside the CPU? | 两张代码卡悬浮在夜空；`main.c` 的 `add(A,4)` 与 `add.c` 的 `x+y` 发光。背景 CPU 轮廓缓慢呼吸，镜头轻推，最后两束光汇向一个“?” | 0.4 bloom；6.9 rise |
| 7.2–15.4 | 预处理 | 先预处理：宏 A 展开成 3，得到{翻译单元}。 / Preprocess: macro A expands to 3, forming a translation unit. | `#define A 3` 中的 A 被抬起，3 落回源代码；代码卡向左右分开成两个独立翻译单元，标注“分别编译” | 7.4 tick；12.0 soft |
| 15.4–26.2 | 前端 | 前端把字符切成{词素}，再组成{记号}。 / The front end cuts characters into lexemes, then tokens. | 从 `return x + y;` 抽出一条字符带，字符逐个飞入“词法分析”光圈；出来的是 `return`、`x`、`+`、`y`、`;` 五枚记号片 | 15.6 rise；16.4/17.1/17.8 tick |
|  |  | 语法分析建出语法树；语义分析确认 {int + int}。 / Parsing builds the tree; semantics confirms int + int. | 记号片向上生长成语法树：return → + → x/y；类型标签 `int` 从叶子向上合并，语义检查亮起 | 20.5 tock；23.0 soft |
| 26.2–35.4 | 表示与代码生成 | 中间表示只留下加法：t0 = x + y。 / The IR keeps the addition: t0 = x + y. | 语法树折叠成一条三地址代码；临时变量 `t0` 像一条被拉直的线 | 26.2 bloom |
|  |  | 后端按 ISA 选指令：{add a0,a0,a1}。 / The backend selects add a0,a0,a1. | `t0 = x + y` 被压入指令选择器；输出一条 `add`；x/y 分别吸附到 `a0`/`a1`，结果落回 `a0`；随后 32 位字段拼成 `0x00B50533` | 31.4 stamp |
| 35.4–46.2 | 目标文件与链接 | 汇编器把指令装进目标文件的{节}。 / The assembler packs instructions into sections. | `add.o` 与 `main.o` 两张目标文件卡出现；`.text`、`.symtab`、`.rela.text` 像抽屉一样打开；`add.o` 的符号表亮出全局 `add` | 35.5 chord；40.7 tick |
|  |  | 链接器做{符号解析}，再用{重定位}补上地址。 / The linker resolves symbols, then relocates addresses. | 中央链接器菱形旋转；`main.o` 的未定义 `add` 与 `add.o` 的定义连成一条光桥；`jal` 的地址槽从 `????` 变成具体偏移；输出可执行文件的节区合并 | 41.4 stamp |
| 46.2–55.4 | 装载与地址空间 | 装载器建立{进程地址空间}，把代码和数据放进去。 / The loader builds the process address space. | 可执行文件被拆成代码段/数据段，飞入纵向地址空间；底部出现栈；左侧标“低地址”，右侧标“高地址” | 46.2 rise；50.9 tick |
|  |  | MMU 查页表，把{虚拟地址}翻译成物理地址。 / The MMU walks the page table to translate addresses. | 地址空间中的一页被高亮，紫色虚线进入 MMU；MMU 展开页表网格，虚拟页号映射到物理页框，页内偏移保持不变；PC 指向入口 | 51.2 soft |
| 55.4–73.6 | 处理器执行 | CPU 取指、译码：这条 32 位指令就是 add。 / The CPU fetches and decodes the 32-bit add instruction. | 画面切成数据通路：PC → 指令存储器 → 32 位指令字段；字段分成 funct7/rs2/rs1/funct3/rd/opcode，译码器点亮 `ADD`；控制单元发出读寄存器信号 | 55.4 bloom；58.0 tick |
|  |  | 寄存器 a0=3，a1=4；ALU 相加，写回 {7}。 / a0=3, a1=4; the ALU adds and writes back 7. | 3 和 4 从寄存器堆流进 ALU；ALU 发光，输出 7 沿写回线回到 a0；PC 同时 +4 | 60.2 tock；65.2 tick |
|  |  | PC 移到下一条；ret 用返回地址跳回 main。 / PC advances; ret jumps back to main. | 下一条指令是 `ret`；返回地址 `ra` 高亮，PC 被拉回 `main`；路径从 add 的出口回溯到调用点 | 68.0 tock |
|  |  | main 返回 7，进程以状态 {7} 结束。 / main returns 7; the process exits with status 7. | 7 从 `a0` 流到进程退出状态；终端出现 `$ echo $?`，输出 `7`；整个数据通路短暂停住 | 70.1 thud |
| 73.6–82.0 | 收束 | 编译把意图层层降级，硬件把语义重新执行。 / Compilation lowers intent; hardware executes meaning. | 六个阶段在顶部细轨上依次点亮，随后压缩成一条从 C 代码到 ALU 的光路；背景星点收束 | 73.8 shimmer |
|  |  | 一条 C 语句的旅程，到此闭环。 / The journey of one C statement closes. | 片名卡：从 C 源程序到机器执行；下方一行小字：样片 01 / RISC-V RV32I 示例；最后 2 秒静音 | 80.0 hush |

---

## 五、制作与验收

- 工程目录：`video_samples/compile_execute_01`
- 只使用 Skill 原生 Canvas 能力；不引入外部视频、图片或图表库。
- 先以 `--stills` 检查关键帧，再以 `--sheet` 检查节奏，最后渲染全片。
- 验收门槛：
  - 事实表中的数字、指令编码、ABI 寄存器和阶段名称无错误；
  - 每个阶段都能看见“输入 → 变换 → 输出”，不是六张静态卡片；
  - 字幕单行、不压主体，中文无缺字；
  - 任一时刻只有一个主动体；
  - 音效与转场/落点同步，片尾不戛然而止；
  - 输出 1920×1080、30fps、H.264 + AAC。
- 本片是教学样片，不声称覆盖专题全部 79 个节点；支撑分支只选取能直接服务主线的部分（自动机、语法树、IR、页表、ALU/数据通路）。
