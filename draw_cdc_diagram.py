"""
图 3-1  双时钟域划分示意图
Black-and-white vector-style engineering diagram for thesis.
Output: cdc_diagram.png (600 dpi)
"""
import matplotlib
matplotlib.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'Arial Unicode MS']
matplotlib.rcParams['axes.unicode_minus'] = False

import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyArrowPatch

# ── canvas ────────────────────────────────────────────────────────────────
W, H = 18, 10
fig, ax = plt.subplots(figsize=(W, H))
ax.set_xlim(0, W)
ax.set_ylim(0, H)
ax.axis('off')
fig.patch.set_facecolor('white')
ax.set_facecolor('white')

BLW  = 1.8   # module box line-width
DLW  = 1.5   # domain border line-width
ALW  = 1.6   # arrow line-width
FS   = 13.5  # primary font size
SFS  = 11.5  # secondary font size
XFS  = 10.5  # annotation font size
GRAY = '#E8E8E8'   # light fill for domain backgrounds

# ─────────────────────────────────────────────────────────────────────────
def box(cx, cy, w, h, lines, fc='white', lw=BLW, ls='-', zorder=4):
    """Draw a rectangle with up to 3 text lines centred inside."""
    r = mpatches.Rectangle(
        (cx - w/2, cy - h/2), w, h,
        linewidth=lw, edgecolor='black', facecolor=fc,
        linestyle=ls, zorder=zorder)
    ax.add_patch(r)
    n = len(lines)
    step = 0.30
    for i, txt in enumerate(lines):
        dy = ((n - 1) / 2 - i) * step
        fw = 'bold' if i == 0 else 'normal'
        fs = FS   if i == 0 else SFS
        ax.text(cx, cy + dy, txt, ha='center', va='center',
                fontsize=fs, fontweight=fw, zorder=zorder + 1)

def domain_box(x1, y1, x2, y2, title, title_x_frac=0.05):
    """Dashed domain border with title tag at top-left."""
    r = mpatches.FancyBboxPatch(
        (x1, y1), x2 - x1, y2 - y1,
        boxstyle='round,pad=0.12',
        linewidth=DLW, edgecolor='black',
        facecolor=GRAY, linestyle='--', zorder=1)
    ax.add_patch(r)
    tx = x1 + (x2 - x1) * title_x_frac
    ax.text(tx, y2 - 0.25, title,
            ha='left', va='top', fontsize=13, fontweight='bold', zorder=5)

def arr(x1, y1, x2, y2, lbl=None, lbl_side='top', lw=ALW, style='->'):
    """Straight arrow with optional mid-point label."""
    ax.annotate('',
        xy=(x2, y2), xytext=(x1, y1),
        arrowprops=dict(arrowstyle=style, color='black',
                        lw=lw, mutation_scale=14),
        zorder=6)
    if lbl:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        dy =  0.22 if lbl_side == 'top'  else -0.22
        dx =  0.20 if lbl_side == 'right' else 0
        ax.text(mx + dx, my + dy, lbl, ha='center', va='center',
                fontsize=XFS, zorder=7)

def line_seg(x1, y1, x2, y2, lw=ALW):
    """Plain line segment (no arrow)."""
    ax.plot([x1, x2], [y1, y2], color='black', lw=lw, zorder=6)

# ─────────────────────────────────────────────────────────────────────────
#  Domain boxes
# ─────────────────────────────────────────────────────────────────────────
# Left: 65 MHz acquisition domain
domain_box(0.25, 1.2, 5.75, 9.2,
           '65 MHz 采集域（clk_65m）')

# Right: 50 MHz control domain
domain_box(12.25, 1.2, 17.75, 9.2,
           '50 MHz 控制域（sys_clk）')

# Centre: cross-domain interface label (no fill, just a label)
ax.text(9.0, 9.05, '跨时钟域接口', ha='center', va='top',
        fontsize=13, fontstyle='italic', color='#333333')

# ─────────────────────────────────────────────────────────────────────────
#  Module boxes
# ─────────────────────────────────────────────────────────────────────────
# ── Left domain ──
box(3.0, 7.6, 3.8, 1.35,
    ['AD9226 驱动模块', '（ADC 采样接口）'])

box(3.0, 4.7, 3.8, 1.55,
    ['写端突发状态机',
     'WR_FILL / WR_WAIT_DRAIN',
     '（65 MHz 时钟驱动）'])

# ── Cross-domain ──
box(9.0, 7.6, 3.6, 1.35,
    ['异步 FIFO',
     '（独立双时钟 Block RAM）',
     '深度 4096 × 12 bit'])

box(9.0, 4.5, 3.8, 1.95,
    ['Toggle 同步器 × 2',
     'fill_done_toggle',
     '（65 MHz → 50 MHz）',
     'drain_done_toggle',
     '（50 MHz → 65 MHz）'],
    zorder=4)

# ── Right domain ──
box(15.0, 7.6, 3.8, 1.35,
    ['FIFO 读端 / 排空逻辑',
     '（50 MHz 时钟驱动）'])

box(15.0, 5.4, 3.8, 1.2,
    ['uart_ctrl', '（12 状态封包控制器）'])

box(15.0, 3.2, 3.8, 1.2,
    ['uart_tx', '（8N1 串行发送器）'])

# ─────────────────────────────────────────────────────────────────────────
#  External nodes (plain text, no box)
# ─────────────────────────────────────────────────────────────────────────
ax.text(0.10, 7.6, 'AD9226\n（外部）', ha='center', va='center',
        fontsize=11, style='italic')
ax.text(17.95, 3.2, 'uart_tx\n输出引脚', ha='left', va='center',
        fontsize=11, style='italic')

# ─────────────────────────────────────────────────────────────────────────
#  Arrows
# ─────────────────────────────────────────────────────────────────────────
# AD9226 chip → AD9226驱动
arr(0.55, 7.6, 1.1, 7.6, 'ad_data\n[11:0]', lbl_side='top')

# AD9226驱动 → 写端状态机 (vertical)
arr(3.0, 6.92, 3.0, 5.47, 'ADC 数据', lbl_side='right')

# 写端状态机 → 异步FIFO  (horizontal, data write)
arr(4.9, 7.6, 7.2, 7.6, '写端数据\n（12 bit）', lbl_side='top')

# 写端状态机右侧 → 异步FIFO  需要先从状态机出来再往上到FIFO
# Let's route: from right edge of write FSM (4.9, 4.7) → right then up to FIFO write port
# Actually simpler: direct arrow from state machine to FIFO with a bent path
# We'll draw it as two segments + a vertical then horizontal
line_seg(4.9, 4.7, 6.5, 4.7)
line_seg(6.5, 4.7, 6.5, 7.6)
arr(6.5, 7.6, 7.2, 7.6)
ax.text(5.6, 4.95, 'fifo_wr_en\nfifo_wr_data', ha='center', va='bottom', fontsize=XFS)

# 异步FIFO → FIFO读端 (horizontal)
arr(10.8, 7.6, 13.1, 7.6, '读端数据\n（12 bit）', lbl_side='top')

# FIFO读端 → uart_ctrl (vertical)
arr(15.0, 6.92, 15.0, 6.0, 'sample_data', lbl_side='right')

# uart_ctrl → uart_tx (vertical)
arr(15.0, 4.8, 15.0, 3.8, 'tx_en / tx_data', lbl_side='right')

# uart_tx → output pin (horizontal)
arr(16.9, 3.2, 17.9, 3.2)

# ── Toggle synchronizer connections ───────────────────────────────────────
# fill_done_toggle: 写端状态机 → Toggle同步器 (right)
arr(4.9, 4.7, 5.7, 4.7)          # stub right from FSM
line_seg(5.7, 4.7, 5.7, 4.5)
arr(5.7, 4.5, 7.1, 4.5, 'fill_done_toggle', lbl_side='top')

# Toggle同步器 → FIFO读端/排空 (fill_done同步后)
arr(10.9, 4.9, 12.5, 4.9)        # exits right side of toggle box
line_seg(12.5, 4.9, 12.5, 7.6)
arr(12.5, 7.6, 13.1, 7.6)
ax.text(11.65, 5.1, 'fill_done\n（同步后）', ha='center', va='bottom', fontsize=XFS)

# drain_done_toggle: FIFO读端/排空 → Toggle同步器 (left, lower)
arr(13.1, 7.2, 12.2, 7.2)        # left from drain logic
line_seg(12.2, 7.2, 12.2, 4.1)
arr(12.2, 4.1, 10.9, 4.1, 'drain_done_toggle', lbl_side='top')

# Toggle同步器 → 写端状态机 (drain_done同步后)
arr(7.1, 4.1, 6.2, 4.1)          # exits left side of toggle box
line_seg(6.2, 4.1, 6.2, 4.7)
arr(6.2, 4.7, 4.9, 4.7)
ax.text(6.6, 4.25, 'drain_done\n（同步后）', ha='center', va='top', fontsize=XFS)

# ─────────────────────────────────────────────────────────────────────────
#  Clock domain divider line (visual only)
# ─────────────────────────────────────────────────────────────────────────
ax.plot([6.0, 6.0], [1.0, 9.3], color='#AAAAAA', lw=0.8,
        linestyle=':', zorder=0)
ax.plot([12.0, 12.0], [1.0, 9.3], color='#AAAAAA', lw=0.8,
        linestyle=':', zorder=0)
ax.text(6.05, 1.5, '时钟域边界', color='#888888',
        fontsize=10, rotation=90, va='bottom')
ax.text(12.05, 1.5, '时钟域边界', color='#888888',
        fontsize=10, rotation=90, va='bottom')

# ─────────────────────────────────────────────────────────────────────────
#  Clock signal labels inside each domain
# ─────────────────────────────────────────────────────────────────────────
for cx, cy, txt in [
    (3.0,  2.0, 'clk_65m（MMCM CLKOUT1）'),
    (15.0, 2.0, 'sys_clk（50 MHz 板载晶振）'),
]:
    ax.text(cx, cy, txt, ha='center', va='center',
            fontsize=10.5, style='italic', color='#444444',
            bbox=dict(boxstyle='round,pad=0.3', fc='white',
                      ec='#AAAAAA', lw=0.8))

# ─────────────────────────────────────────────────────────────────────────
#  Legend: data path vs control path
# ─────────────────────────────────────────────────────────────────────────
lx, ly = 0.35, 1.8
ax.annotate('', xy=(lx+0.9, ly), xytext=(lx, ly),
            arrowprops=dict(arrowstyle='->', color='black', lw=1.2))
ax.text(lx+1.0, ly, '数据 / 控制信号路径', va='center', fontsize=10.5)

# ─────────────────────────────────────────────────────────────────────────
#  Save
# ─────────────────────────────────────────────────────────────────────────
out = 'D:/vivado/highspeed_adc/cdc_diagram.png'
plt.tight_layout(pad=0.3)
plt.savefig(out, dpi=600, bbox_inches='tight',
            facecolor='white', edgecolor='none')
print(f'Saved → {out}')
plt.show()
