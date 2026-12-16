# 样片 01 · 从 C 源程序到机器执行

专题 `compile_execute` 的 82 秒教学样片。目标不是把网站上的 79 个知识点念一遍，而是让本科生沿着**一条真实可追踪的 C 语句**，把预处理、编译、汇编、链接、装载和 CPU 执行串成一条因果链。

## 交付物

| 文件 | 说明 |
|---|---|
| `storyboard.md` | 分镜、字幕、画面动作、事实表与示意边界 |
| `film.js` | Skill 原生 Canvas/JavaScript 动画，纯函数 `draw(fr,t)` |
| `index.html` | Skill 的工程入口，由 `render.py` 挂载引擎 |
| `renders/final.mp4` | 1920×1080 / 30fps / H.264 + AAC |
| `review/` | 关键帧、拼图、确定性检查过程 |
| `audio/` | 事件表与合成音轨 |

## 主题与示例

```c
// main.c
#define A 3
int add(int, int);
int main(void) {
    return add(A, 4);
}
```

```c
// add.c
int add(int x, int y) {
    return x + y;
}
```

以 **RISC-V RV32I** 为教学目标；x86-64 的寄存器名和指令编码不同，但阶段与数据通路原理相同。片中聚焦优化后的叶子函数 `add`，真实编译器可能内联或改变指令选择。

## 关键事实

- 预处理展开宏，形成翻译单元；多个翻译单元分别编译。
- 前端：字符 → 词素 → 记号 → 语法树 → 语义检查。
- 中间表示：`t0 = x + y`；后端在 ISA 约束下选择 `add a0, a0, a1`。
- RISC-V ABI：参数在 `a0/a1`，返回值在 `a0`。
- `add a0,a0,a1` 的 32 位编码：`0x00B50533`（opcode `0110011`、funct3 `000`、funct7 `0000000`）。
- 目标文件按节组织；链接器做符号解析和重定位。
- 装载器建立进程地址空间；MMU 用页表把虚拟地址转换为物理地址。
- CPU 取指、译码、执行、写回；`ret` 用 `ra` 返回，`main` 返回 7，进程退出状态为 7。

依据与边界见 `storyboard.md` 的事实表。页表、物理地址、`ra` 等具体数值为教学示意，不声称对应某台真实机器。可执行文件入口通常是 `_start` 而非直接是 `main`；片中在“入口”处快速带过，随后聚焦 `add`。目标文件的节会随工具链和优化级别变化。

## 只改这个目录

工程位于 `video_samples/compile_execute_01`，没有修改 `六门课关系网_v1`、`知识导图svg`、`知识数据总表.xlsx` 或其他专题数据。

## 复现

```bash
python "C:\Users\30275\.dsh\skills\vibe-knowledge-film\scripts\new_film.py" <本目录> --world C
python "C:\Users\30275\.dsh\skills\vibe-knowledge-film\engine\render.py" <本目录> --stills 9 22 33 44 58 69
python "C:\Users\30275\.dsh\skills\vibe-knowledge-film\engine\render.py" <本目录> --jobs 2
python "C:\Users\30275\.dsh\skills\vibe-knowledge-film\engine\render.py" <本目录> --events
python "C:\Users\30275\.dsh\skills\vibe-knowledge-film\engine\audio.py" <本目录>
```

`new_film.py` 只用于首次建工程；本目录已经包含最终 `film.js`，不要重复覆盖。

> 渲染备注：本机用 `--jobs 4` 时 4 个 Chrome 实例争用截图超时；`--jobs 2` 稳定完成。单路/两路都遵循同样的逐帧 seek，不影响画面内容。

## 验收记录

- `--det`：通过（同一时刻多次乱序截图逐字节一致）。
- `--stills`：关键阶段逐帧检查，中文、英文、代码与字段无缺字。
- 画面：1920×1080，30fps，H.264，AAC 48kHz 双声道；82.000 秒，2460 帧，完整解码无错误。
- 音轨：28 个事件，整体 mean volume -19.9dB、max -1.0dB；片尾按 `hush` 收静。
- 全片 82 秒，包含 6 个主线阶段 + 1 个自动机支撑分支。
- 音效与转场/落点对齐：宏展开、词法、链接、重定位、装载、取指、ALU、写回、返回、退出。
- 片尾没有水印或署名，只有事实来源与“教学示意”标注。
- 阶段之间使用约 0.76 秒的章节过渡卡，避免两套版式重叠或留下空场。
- 最终文件 16,738,655 字节（约 16.0 MiB），路径 `renders/final.mp4`。
