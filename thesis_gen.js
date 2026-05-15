// 毕业论文生成脚本
// 《基于 FPGA 的高速 AD 信号采集显示系统设计》
'use strict';

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType,
  VerticalAlign, PageNumber, Header, Footer, LevelFormat, PageBreak
} = require('C:/Users/焦阳/AppData/Roaming/npm/node_modules/docx');
const fs = require('fs');

// ─── 页面与字体常量 ───────────────────────────────────────────
const BODY_FONT   = 'SimSun';   // 宋体
const HEAD_FONT   = 'SimHei';   // 黑体
const BODY_SZ     = 24;         // 12pt (半磅)
const H1_SZ       = 32;         // 16pt
const H2_SZ       = 28;         // 14pt
const H3_SZ       = 24;         // 12pt
const MARGIN      = 1417;       // 2.5 cm in DXA
const PAGE_W      = 11906;      // A4 宽
const PAGE_H      = 16838;      // A4 高
const CONTENT_W   = PAGE_W - 2 * MARGIN; // 9072 DXA

const BODY_SPACING = { line: 360, lineRule: 'auto', before: 0, after: 100 };
const HEAD_SPACING = { line: 360, lineRule: 'auto', before: 240, after: 120 };

// ─── 辅助函数 ──────────────────────────────────────────────────
function tf(text, opts = {}) {
  return new TextRun({
    text,
    font: { name: opts.latin || BODY_FONT, eastAsia: BODY_FONT },
    size: opts.sz || BODY_SZ,
    bold: opts.bold || false,
    italics: opts.italic || false,
    color: opts.color,
  });
}

/** 正文段落（首行缩进 2 字符） */
function P(text, opts = {}) {
  const runs = typeof text === 'string'
    ? [tf(text, opts.run || {})]
    : text; // 已经是 TextRun 数组
  return new Paragraph({
    alignment: opts.align || AlignmentType.BOTH,
    indent: opts.noIndent ? {} : { firstLine: 480 },
    spacing: opts.spacing || BODY_SPACING,
    children: runs,
  });
}

/** 公式段落（居中、斜体） */
function Formula(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, lineRule: 'auto', before: 80, after: 80 },
    indent: {},
    children: [new TextRun({
      text,
      font: { name: 'Times New Roman', eastAsia: BODY_FONT },
      size: BODY_SZ,
      italics: true,
    })],
  });
}

/** 图注（居中小字） */
function FigCaption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { line: 320, lineRule: 'auto', before: 40, after: 120 },
    indent: {},
    children: [new TextRun({ text, font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 22 })],
  });
}

/** 图片占位符 */
function FigBox(label) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 40 },
    indent: {},
    border: {
      top:    { style: BorderStyle.SINGLE, size: 4, color: 'AAAAAA' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'AAAAAA' },
      left:   { style: BorderStyle.SINGLE, size: 4, color: 'AAAAAA' },
      right:  { style: BorderStyle.SINGLE, size: 4, color: 'AAAAAA' },
    },
    children: [new TextRun({
      text: `【插入图片：${label}】`,
      font: { name: BODY_FONT, eastAsia: BODY_FONT },
      size: 20, italics: true, color: '888888',
    })],
  });
}

/** 表格标题 */
function TableCaption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, lineRule: 'auto', before: 180, after: 60 },
    indent: {},
    children: [new TextRun({ text, font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 22, bold: true })],
  });
}

/** 章标题 */
function H1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, lineRule: 'auto', before: 360, after: 180 },
    indent: {},
    children: [new TextRun({ text, font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H1_SZ, bold: true })],
  });
}

/** 节标题 */
function H2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 120 },
    indent: {},
    children: [new TextRun({ text, font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H2_SZ, bold: true })],
  });
}

/** 小节标题 */
function H3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { line: 360, lineRule: 'auto', before: 180, after: 80 },
    indent: {},
    children: [new TextRun({ text, font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H3_SZ, bold: true })],
  });
}

/** 页间距 */
const PB = () => new Paragraph({ children: [new PageBreak()] });

/** 空行 */
const EL = () => new Paragraph({ spacing: { before: 0, after: 0 }, children: [new TextRun('')] });

// ─── 表格构建 ──────────────────────────────────────────────────
function makeTable(headers, rows, colWidths, opts = {}) {
  const border = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const totalW = colWidths.reduce((a, b) => a + b, 0);

  const mkCell = (text, w, isHeader, align) => new TableCell({
    borders,
    width: { size: w, type: WidthType.DXA },
    margins: { top: 80, bottom: 80, left: 150, right: 150 },
    shading: isHeader ? { fill: 'D0D0D0', type: ShadingType.CLEAR } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: align || (isHeader ? AlignmentType.CENTER : AlignmentType.CENTER),
      indent: {},
      spacing: { line: 320, lineRule: 'auto', before: 0, after: 0 },
      children: [new TextRun({
        text: String(text),
        font: { name: isHeader ? HEAD_FONT : BODY_FONT, eastAsia: isHeader ? HEAD_FONT : BODY_FONT },
        size: 22, bold: isHeader,
      })],
    })],
  });

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({ children: headers.map((h, i) => mkCell(h, colWidths[i], true)) }),
      ...rows.map(r => new TableRow({
        children: r.map((c, i) => mkCell(c, colWidths[i], false, opts.align && opts.align[i]))
      })),
    ],
  });
}

// ══════════════════════════════════════════════════════════════
//  论文正文内容
// ══════════════════════════════════════════════════════════════

const content = [];

// ──────────────────────── 封面页 ────────────────────────────
content.push(
  EL(), EL(), EL(),
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { before: 0, after: 200 },
    children: [new TextRun({ text: '毕业设计（论文）', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 48, bold: true })],
  }),
  EL(), EL(),
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '题  目：基于FPGA的高速AD信号采集显示系统设计', font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 32, bold: true })],
  }),
  EL(), EL(), EL(), EL(),
  ...[
    ['学    院：', '电子信息学院'],
    ['专    业：', '电子信息工程'],
    ['学    号：', ''],
    ['姓    名：', '焦阳'],
    ['指导教师：', ''],
    ['完成日期：', '2026 年'],
  ].map(([label, val]) => new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { before: 0, after: 120 },
    children: [
      new TextRun({ text: label + val, font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 28 })
    ],
  })),
  PB(),
);

// ──────────────────────── 中文摘要 ────────────────────────────
content.push(
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text: '摘  要', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 32, bold: true })],
  }),
  P('针对高速模拟信号采集与实时显示的工程需求，本文设计并实现了一套基于现场可编程门阵列（FPGA）的高速 AD 信号采集显示系统。系统以 AD9226 12 位 65 MSPS 模数转换器作为前端采样核心，以 Xilinx Artix-7（xc7a35tfgg484-2）FPGA 作为数字处理平台。利用片内混合模式时钟管理器（MMCM）产生 65 MHz 高精度采样时钟，采用独立双时钟异步 FIFO 完成 65 MHz 采集时钟域与 50 MHz 控制时钟域之间的数据缓冲，同时引入 Toggle 同步器安全传递单比特跨时钟域事件信号，从理论上消除亚稳态风险。'),
  P('在数据传输层面，设计了"高速突发采集 + UART 分批回传"机制，以解决 ADC 原始数据率（780 Mbit/s）与 UART 通道带宽（约 0.115 Mbit/s）之间约 8500 倍的带宽鸿沟：FPGA 在约 63 µs 内将 4096 个样本高速写满片内 FIFO，随后通过 115200 baud UART 以三字节封包格式（帧头 0x55 + 高半字节 + 低字节）逐样本回传至上位机。上位机采用 Python / PySide6 / PyQtGraph 实现虚拟示波器，完成串口帧同步解析、波形实时绘制、峰峰值及频率参数测量和 CSV 数据保存。'),
  P('经 Vivado 功能仿真、综合实现与板级联调验证，系统逻辑资源占用不足 0.22%，时序全部收敛，波形显示正确。本系统为 FPGA 在实验级高速数据采集领域提供了一套完整的软硬件协同设计参考。'),
  EL(),
  P('关键词：FPGA；高速 ADC；AD9226；异步 FIFO；跨时钟域；UART；Python 虚拟示波器', { noIndent: true, run: { bold: true } }),
  PB(),
);

// ──────────────────────── 英文摘要 ────────────────────────────
content.push(
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text: 'Abstract', font: { name: 'Times New Roman', eastAsia: HEAD_FONT }, size: 32, bold: true })],
  }),
  P('This thesis presents the design and implementation of a high-speed analog-to-digital signal acquisition and display system based on a Field-Programmable Gate Array (FPGA). The system employs the AD9226 12-bit, 65-MSPS analog-to-digital converter as the front-end sampling core, and a Xilinx Artix-7 (xc7a35tfgg484-2) FPGA as the digital processing platform. A 65-MHz precision sampling clock is generated by the on-chip Mixed-Mode Clock Manager (MMCM). An independent dual-clock asynchronous FIFO bridges the 65-MHz acquisition clock domain and the 50-MHz control clock domain, while a Toggle synchronizer safely conveys single-bit cross-domain event signals to eliminate metastability.', { run: { latin: 'Times New Roman' } }),
  P('To resolve the approximately 8,500-fold bandwidth gap between the raw ADC data rate (780 Mbit/s) and the UART channel capacity (≈ 0.115 Mbit/s), a burst-capture-plus-UART-drain mechanism is adopted: the FPGA fills a 4,096-deep on-chip FIFO with samples in approximately 63 µs, then transmits each sample as a three-byte packet (sync byte 0x55 + high nibble + low byte) at 115,200 baud. A Python-based virtual oscilloscope built on PySide6 and PyQtGraph handles serial-port frame synchronization, live waveform rendering, peak-to-peak and frequency measurements, and CSV data export.', { run: { latin: 'Times New Roman' } }),
  P('Vivado functional simulation, synthesis implementation, and board-level testing confirm that logic resource utilization stays below 0.22%, all timing constraints are met, and waveform display is correct. The system serves as a complete hardware-software co-design reference for experimental high-speed data acquisition on FPGAs.', { run: { latin: 'Times New Roman' } }),
  EL(),
  P('Keywords: FPGA; high-speed ADC; AD9226; asynchronous FIFO; clock-domain crossing; UART; Python virtual oscilloscope', { noIndent: true, run: { bold: true, latin: 'Times New Roman' } }),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第一章  绪论
// ══════════════════════════════════════════════════════════════
content.push(H1('第一章  绪论'));

content.push(H2('1.1  课题背景与研究意义'));
content.push(
  P('随着电子信息技术的飞速发展，高速数据采集系统在众多工程与科研领域中扮演着不可或缺的角色。在通信测试领域，对高速调制信号进行精确采样是评估信道质量、定位误码根因的基础手段；在数字示波领域，高速模数转换器（ADC）的采样率和分辨率直接决定了测量系统的带宽与精度；在工业检测领域，电力电子器件的开关瞬态过程往往持续时间极短，仅高速采集系统才能完整记录其波形；在教学科研平台中，高速 ADC 采集系统亦是研究信号处理算法、开展实验验证的重要工具。'),
  P('高速采样与普通低速采样存在本质差异。当采样率达到 MSPS（每秒百万次采样）量级时，相邻采样点之间的时间间隔已进入纳秒范畴，传统的基于软件轮询或微控制器（MCU）中断驱动的采集方式面临根本性瓶颈。一方面，MCU 的中断响应时间通常在数百纳秒至微秒量级，无法跟上高速 ADC 的数据产生速率；另一方面，即便依赖直接内存存取（DMA）进行数据搬移，MCU 内部总线带宽和片内 SRAM 容量也难以承载持续的高速数据流。'),
  P('现场可编程门阵列（FPGA）凭借其硬件并行执行的天然优势，可以在每个时钟周期内完成数据的锁存、处理和转发，从根本上规避了软件中断响应延迟的限制。同时，FPGA 内集成的片上块状随机存取存储器（Block RAM）可以实现高速数据弹性缓冲，片内时钟管理资源（PLL/MMCM）能够产生高精度的采样时钟，硬件触发逻辑可以实现纳秒级响应，使得基于 FPGA 的高速采集系统在灵活性和性能之间取得良好的平衡。'),
  P('本课题基于上述背景，设计并实现了一套面向实验应用的高速 AD 信号采集显示系统。系统不追求商业级设备的连续无损全速传输，而是采用"FPGA 高速突发抓取 + FIFO 弹性缓冲 + UART 分批回传 + Python 可视化显示"的整体思路，在较低的硬件成本下实现 12 位、65 MSPS 的高速突发采样，并通过自研 Python 虚拟示波器完成波形的实时显示与参数测量，形成软硬件协同的完整闭环，为 FPGA 高速采集系统的工程实践提供参考。'),
);

content.push(H2('1.2  国内外发展现状'));
content.push(
  P('目前，高速数据采集系统的设计方案大致可分为以下几类：'),
  P('（1）商业高速采集卡方案。以美国国家仪器（NI）、美国德州仪器（TI）等厂商为代表的商业采集设备，通常集成高速 ADC、大容量 DDR SDRAM 缓存及 USB 3.0、PCIe 高速接口，可实现 GHz 级连续采样，数据实时传输至主机。此类方案性能优异，但成本高昂，系统复杂度大，不适合以学习和实验为目的的小规模场合。'),
  P('（2）FPGA 可定制采集方案。FPGA 在高速采集领域的优势已得到广泛验证。国内外众多学者和工程师利用 FPGA 实现了从数十 MSPS 到数百 MSPS 不等的高速采集系统，涵盖雷达信号处理、数字示波器、超声成像等多个应用方向。FPGA 方案的核心优势在于硬件并行性强、时序可精确控制、接口协议灵活，同时可借助 Vivado、Quartus 等 EDA 工具进行 IP 核复用，降低开发难度。'),
  P('（3）MCU/单片机采集方案。基于 STM32、ESP32 等高性能 MCU 的采集方案适合低中速场合（一般不超过数 MSPS），通过 DMA 驱动内部 ADC 完成数据采集，成本低廉，开发门槛低。然而在 65 MSPS 量级下，MCU 方案面临中断响应延迟、内部总线带宽和片内存储容量等多重硬性瓶颈，难以直接应用。'),
  P('（4）上位机显示方案演进。上位机软件从早期的串口助手、通用串口可视化工具（如 VOFA+），逐步发展为基于 Python / Qt 的定制化虚拟示波器。定制化方案可以与 FPGA 端的帧格式完全对接，支持自定义解析逻辑、参数测量算法和数据保存方式，具有更强的工程闭合性和扩展能力。'),
  P('综合来看，对于实验级高速采集系统，FPGA + Python 定制上位机的方案在成本、灵活性和功能完整性之间取得了较好的平衡，是本课题技术路线选择的主要依据。'),
);

content.push(H2('1.3  MCU 方案在高速采集场景下的瓶颈分析'));
content.push(
  P('为论证 FPGA 方案的必要性，本节对 MCU 方案在 65 MSPS 采集场景下的可行性进行定量分析。'),
  P('首先分析采样周期。以 65 MSPS 采样率为基准，相邻两次采样之间的时间间隔为：'),
);
content.push(Formula('T = 1 / 65 MHz ≈ 15.38 ns'));
content.push(
  P('该时间间隔已进入纳秒量级，远短于 MCU 中断服务程序的响应时间。以主流 100 MHz MCU 为例，从外部中断触发到进入中断服务程序通常需要 30～50 个时钟周期，即约 300～500 ns。在这段响应延迟期间，ADC 已产生约 20～32 个新的采样数据，导致严重的数据丢失。'),
  P('其次分析数据吞吐量。将 ADC 原始数据率按照 12 位位宽计算：'),
);
content.push(Formula('R_ADC = 65 MSPS × 12 bit = 780 Mbit/s = 97.5 MB/s'));
content.push(
  P('即便将样本数据对齐至 16 位（2 字节）处理，每秒也需要搬运 65 M × 2 B = 130 MB 的数据。这一吞吐量远超主流 MCU 的片内总线带宽（通常在数十 MB/s 量级）以及 DMA 控制器的实际可用带宽，即便使用 DMA 模式，仍然难以实现无丢失的持续搬运。'),
  P('综合以上分析可以得出结论：MCU 在响应速度和数据吞吐两个维度上均无法满足 65 MSPS 高速采集的需求。MCU 更适合承担低速配置控制和人机交互等辅助角色，而高速 ADC 的数据通路应由 FPGA 承担。'),
);

content.push(H2('1.4  本文主要研究内容与章节安排'));
content.push(
  P('本文围绕高速 AD 采集显示系统的软硬件协同设计，主要完成以下工作：'),
  P('（1）完成 AD9226 12 位 65 MSPS 模数转换器的并行采样接口设计，实现数据的稳定锁存。'),
  P('（2）利用 Vivado Clocking Wizard IP 核配置片内 MMCM，将板载 50 MHz 晶振频率提升至 65 MHz，为 ADC 提供高精度采样时钟。'),
  P('（3）设计独立双时钟异步 FIFO 跨时钟域弹性缓冲方案，采用格雷码指针消除跨域指针传输中的亚稳态风险。'),
  P('（4）设计 Toggle 同步器，实现"FIFO 写满"和"FIFO 读空"两个事件信号的安全跨时钟域传递。'),
  P('（5）设计双状态写端突发采集状态机和读端排空控制逻辑，建立"写满 / 读空"完整闭环，解决 ADC 与 UART 之间的带宽鸿沟。'),
  P('（6）设计基于 0x55 帧头的三字节 UART 封包协议和 UART 8N1 串行发送模块。'),
  P('（7）开发 Python 虚拟示波器上位机，实现帧同步解析、波形实时显示、峰峰值与频率测量及 CSV 数据保存。'),
  P('（8）完成 Vivado 正弦波功能仿真、综合实现时序报告分析和系统板级联调测试。'),
  P('本文章节安排如下：第二章介绍系统总体方案设计与硬件选型；第三章详细阐述 FPGA 内部各功能模块的设计方法；第四章进行系统功能仿真与时序验证；第五章介绍上位机软件的设计与实现；第六章开展板级调试与系统性能测试；第七章对全文工作进行总结并提出后续改进方向。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第二章  系统总体方案设计
// ══════════════════════════════════════════════════════════════
content.push(H1('第二章  系统总体方案设计'));

content.push(H2('2.1  系统整体架构'));
content.push(
  P('本系统采用"前端采样 + FPGA 数字处理 + 串口传输 + 上位机显示"的四层结构，各层之间通过明确定义的接口连接，系统整体架构如图 2-1 所示。'),
  FigBox('系统整体架构框图（模拟输入 → AD9226 → FPGA 内部各模块 → USB 转 TTL → PC 上位机）'),
  FigCaption('图 2-1  系统整体架构框图'),
  P('系统的数据流向如下：被测模拟信号经 AD9226 量化为 12 位并行数字样本，通过 LVCMOS33 电平接口送入 FPGA。FPGA 内部的 AD9226 采样驱动模块在 65 MHz 时钟的上升沿锁存数据，写入独立双时钟异步 FIFO；FIFO 的读端在 50 MHz 时钟域由读端排空控制逻辑驱动，将样本交给 UART 封包控制模块；封包控制模块将每个 12 位样本拆分为三字节帧（帧头 0x55 + 高半字节 + 低字节），通过底层 UART 发送模块以 115200 baud 串行输出；串口信号经 USB 转 TTL 模块电平转换后接入 PC；PC 端运行 Python 虚拟示波器，完成帧同步解析、12 位样本重构和波形实时显示。'),
  P('各模块职责划分清晰：AD9226 负责模拟量化，FPGA 承担时钟生成、数据锁存、跨域缓冲、状态机控制和 UART 编码全部数字功能，USB 转 TTL 模块仅作电平转换，Python 上位机专注于数据解析与可视化，软硬件边界明确。'),
);

content.push(H2('2.2  系统工作模式说明'));
content.push(
  P('受限于 UART 接口带宽（约 11.25 KB/s），本系统无法实现 ADC 数据的连续实时传输，因此采用"突发采集 + 分批回传"的周期性工作模式。系统以 4096 点为一个采集批次，工作流程分为两个交替进行的阶段：'),
  P('（1）高速采集阶段：写端状态机工作于 65 MHz 时钟域，持续将 ADC 样本写入 FIFO，直至 FIFO 写满（4096 点），历时约 63 µs。写满事件通过 Toggle 同步器通知 50 MHz 域的读端。'),
  P('（2）低速回传阶段：读端收到通知后激活排空逻辑，以 50 MHz 时钟驱动封包控制器逐样本发送，历时约 1.067 s。排空完成后，读端通过 Toggle 同步器通知写端，开始下一轮高速采集。'),
  P('该工作模式下，单次采集窗口约 63 µs，最高可捕获约 32.5 MHz（奈奎斯特频率）以下的信号。上位机以约 1.07 s 的刷新周期显示一批 4096 点波形，对于实验级观测和教学演示已满足基本需求。'),
);

content.push(H2('2.3  核心性能指标'));
content.push(
  P('系统核心性能指标汇总如表 2-1 所示。'),
  TableCaption('表 2-1  系统核心性能指标'),
  makeTable(
    ['指标项', '参数值', '说明'],
    [
      ['ADC 芯片', 'AD9226', '12 位、最高 65 MSPS'],
      ['FPGA 器件', 'xc7a35tfgg484-2', 'Artix-7，-2 速度等级'],
      ['系统输入时钟', '50 MHz', '板载晶振'],
      ['ADC 采样时钟', '65 MHz', 'MMCM CLKOUT1 输出'],
      ['FIFO 类型', '独立双时钟 Block RAM', 'Vivado FIFO Generator IP'],
      ['FIFO 深度 / 宽度', '4096 × 12 bit', '采集窗口约 63 µs'],
      ['UART 波特率', '115200 bit/s', '默认配置'],
      ['UART 帧格式', '3 字节 / 样本', '帧头 0x55 + 高半字节 + 低字节'],
      ['上位机平台', 'Python 虚拟示波器', 'PySide6 + PyQtGraph + PySerial'],
    ],
    [3200, 2600, 3272],
  ),
);

content.push(H2('2.4  核心硬件选型分析'));
content.push(H3('2.4.1  FPGA 主控芯片选型'));
content.push(
  P('本系统选用 Xilinx（AMD）Artix-7 系列 FPGA，型号为 xc7a35tfgg484-2。Artix-7 是 Xilinx 面向低成本、低功耗市场的产品，采用 28 nm 工艺制造，在逻辑资源、块存储器、DSP 和时钟资源方面已完全覆盖本系统需求。'),
  P('xc7a35tfgg484-2 的关键资源配置如下：逻辑单元 Slice LUT 共 20800 个、寄存器 41600 个、Block RAM Tile 50 块、DSP48 单元 90 个、MMCME2_ADV（混合模式时钟管理器）5 个。经 Vivado 综合实现，本系统逻辑资源占用仅约 0.21%（LUT）和 0.18%（Register），资源余量充裕，支持后续扩展 DDR 控制器、FFT IP 或高速串行接口。'),
  P('-2 速度等级表示该器件属于中等性能档，最大工作频率远高于本系统 65 MHz 的需求，时序收敛难度较低，适合本科阶段的教学实验项目。'),
);

content.push(H3('2.4.2  高速 ADC 选型：AD9226'));
content.push(
  P('AD9226 是美国模拟器件公司（Analog Devices）生产的 12 位、最高 65 MSPS 并行输出模数转换器。其关键技术参数为：分辨率 12 位、最大采样率 65 MSPS、输出接口为并行 CMOS（12 位数据总线）、供电电压 5 V 单电源或 ±5 V 双电源，数据输出电平兼容 3.3 V CMOS。'),
  P('选用 AD9226 的主要理由如下：其一，并行 CMOS 输出接口无需串行解码，可直接与 FPGA LVCMOS33 引脚对接，接口设计简洁；其二，12 位分辨率对应 4096 个量化级，电压分辨率为 V_ref / 4096，满足实验级信号测量的精度要求；其三，65 MSPS 的采样率对应约 32.5 MHz 的奈奎斯特带宽，覆盖大多数实验室常见信号频率范围；其四，AD9226 具有丰富的应用案例和完整的数据手册，便于设计与调试。'),
);

content.push(H3('2.4.3  数据传输接口选型：UART + USB 转 TTL'));
content.push(
  P('本系统选用 UART（通用异步收发传输器）+ USB 转 TTL 模块作为 FPGA 与 PC 之间的数据传输通路。UART 是最基础的串行通信协议，几乎所有 FPGA 开发板和 PC 串口库均原生支持，无需额外驱动，调试方便。USB 转 TTL 模块（如 CH340/CP2102 系列）可将 UART TTL 信号转换为 USB 接口，实现与 PC 的即插即用连接。'),
  P('采用 115200 baud 配置时，UART 的有效字节吞吐计算如下：'),
);
content.push(Formula('f_byte = 115200 bit/s ÷ 10 bit/Byte ≈ 11520 Byte/s ≈ 11.25 KB/s'));
content.push(
  P('每个 12 位 ADC 样本封装为 3 字节，单批 4096 点数据的上传时间约为：'),
);
content.push(Formula('T_batch = 4096 × 3 B ÷ 11520 Byte/s ≈ 1.067 s'));
content.push(
  P('UART 方案带宽虽有限，但在"突发采集 + 分批回传"工作模式下已完全满足需求，且调试透明度高——使用串口助手即可直接抓取原始字节流，便于快速定位问题。若后续需要提升传输带宽，可将 UART 替换为 USB 2.0 或千兆以太网接口，FPGA 端协议模块可独立升级，不影响采集逻辑。'),
);

content.push(H2('2.5  上位机方案选型'));
content.push(
  P('上位机软件方案对比如表 2-2 所示。'),
  TableCaption('表 2-2  上位机显示方案对比'),
  makeTable(
    ['方案', '主要优点', '主要缺点', '是否采用'],
    [
      ['串口助手', '操作简单，无需开发', '只显示原始字节，无波形绘制', '否'],
      ['VOFA+', '界面友好，快速集成', '帧格式定制能力受限，协议耦合度高', '否'],
      ['Python 虚拟示波器（自研）', '与 FPGA 帧格式完全匹配，功能可自由扩展', '需自行开发，工作量较大', '是'],
    ],
    [2000, 3200, 2600, 1272],
  ),
  P('本系统选择基于 Python / PySide6 / PyQtGraph / PySerial 自研虚拟示波器。该方案的核心优势在于：帧头解析逻辑、高字节校验范围、批次大小等均可根据 FPGA 帧格式自由定制，无需依赖第三方工具的协议规范；Python 生态丰富，后续可方便地集成 NumPy 进行 FFT 频谱分析、Matplotlib 进行多批次历史叠加等功能扩展。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第三章  FPGA 内部核心逻辑设计
// ══════════════════════════════════════════════════════════════
content.push(H1('第三章  FPGA 内部核心逻辑设计'));

content.push(H2('3.1  时钟体系设计'));
content.push(H3('3.1.1  双时钟域划分'));
content.push(
  P('本系统内部存在两个完全异步的时钟域，其划分如图 3-1 所示。'),
  FigBox('双时钟域划分示意图（65 MHz 采集域与 50 MHz 控制域，以及跨域接口：异步 FIFO、Toggle 同步器）'),
  FigCaption('图 3-1  双时钟域划分示意图'),
  P('（1）65 MHz 采集域：由 MMCM 产生的 clk_65m 驱动，负责对 ADC 输出数据进行同步锁存，并驱动 FIFO 的写端逻辑。该时钟域的工作频率与 ADC 采样时钟一致，保证每个采样点均被可靠捕获。'),
  P('（2）50 MHz 控制域：由板载晶振输入的 sys_clk（50 MHz）驱动，负责 FIFO 读端逻辑、UART 封包控制器和 UART 串行发送模块。该时钟域频率稳定、资源充裕，适合承担相对低速的数据回传任务。'),
  P('两个时钟域之间完全异步，不共享时钟源，因此所有跨域信号的传递均需经过专门的跨时钟域（CDC）同步机制处理，不允许直接赋值或组合逻辑传递。'),
);

content.push(H3('3.1.2  MMCM 时钟生成'));
content.push(
  P('系统采用 Vivado Clocking Wizard IP 核配置片内 MMCM（Mixed-Mode Clock Manager），以 50 MHz 板载晶振为参考输入，输出 65 MHz 采样时钟 clk_65m。MMCM 内部结构如图 3-2 所示，主要包括相位频率检测器（PFD）、电荷泵、压控振荡器（VCO）和分频器，通过闭环锁相实现输出频率的高精度控制。'),
  FigBox('MMCM 内部结构示意图（PFD → 电荷泵 → VCO → 分频器 → BUFG → 输出）'),
  FigCaption('图 3-2  MMCM 内部结构示意图'),
  P('MMCM 的 locked 信号是系统设计中的关键控制信号：当 PLL 完成锁相、输出频率达到稳定后，locked 拉高；所有内部状态机在 locked 拉高前保持复位状态，确保采集逻辑不在时钟不稳定期间运行，避免产生错误数据。65 MHz 时钟信号经 BUFG（全局时钟缓冲器）驱动，通过全局时钟网络分发至 AD9226 采样驱动模块和 FIFO 写端，同时输出至 FPGA 外部 ADC 采样时钟引脚（OBUF 输出缓冲）。'),
);

content.push(H2('3.2  跨时钟域同步设计'));
content.push(H3('3.2.1  亚稳态产生机制'));
content.push(
  P('亚稳态（Metastability）是数字电路中与时序相关的特殊故障模式。当一个异步信号在目标触发器的建立时间（Setup Time）或保持时间（Hold Time）窗口内发生跳变时，触发器将无法在规定时间内做出确定的 0 或 1 判决，其输出将在某个不确定电压值上保持一段时间，随后以不确定的方式收敛至 0 或 1。这段不确定的持续时间称为亚稳态解析时间，若其超过下一级逻辑的建立时间要求，则会引发功能错误并沿电路传播。'),
  P('在存在两个异步时钟域的系统中，跨域信号不可避免地存在发生亚稳态的风险。工程实践中，降低亚稳态故障率的基本方法是引入多级同步触发器（通常为两级），利用两个串联触发器之间的时间间隔让亚稳态充分解析。对于多比特总线信号，由于各比特的亚稳态解析时间不同，多级触发器同步并不能保证正确性，必须采用异步 FIFO 等专用结构进行跨域。'),
);

content.push(H3('3.2.2  Toggle 同步器设计'));
content.push(
  P('本系统需要在两个时钟域之间传递两个单比特事件信号：FIFO 写满通知（fill_done）和 FIFO 读空通知（drain_done）。对于单比特事件信号，工程中常用的方案有两种：脉冲同步和 Toggle 同步。'),
  P('脉冲同步方案在发送域产生一个单周期脉冲，在接收域用多级触发器捕获。该方案的缺点是当接收域时钟频率低于发送域时，单周期脉冲可能被接收域时钟漏采。'),
  P('Toggle 同步器方案克服了上述缺点，其工作原理如图 3-3 所示：发送域在事件发生时将信号电平取反翻转（而非产生脉冲），使信号保持新状态直至下次事件发生；接收域通过两级 D 触发器同步后，对相邻两个采样值取异或运算，当检测到电平翻转（异或结果为 1）时，视为接收到一次事件通知。'),
  FigBox('Toggle 同步器原理示意图（发送域翻转 → 两级 D 触发器 → 接收域异或检边沿）'),
  FigCaption('图 3-3  Toggle 同步器原理示意图'),
  P('Toggle 同步器的优点在于：电平保持时间等于两次事件之间的时间间隔，远大于接收域的时钟周期，因此不存在脉冲漏采的风险。本系统中，fill_done_toggle 由写端在 FIFO 满时翻转（65 MHz 域），在 50 MHz 域检测；drain_done_toggle 由读端在 FIFO 空时翻转（50 MHz 域），在 65 MHz 域检测。'),
);

content.push(H3('3.2.3  异步 FIFO 原理'));
content.push(
  P('12 位 ADC 样本数据是多比特连续流，必须通过异步 FIFO 进行跨时钟域传递。异步 FIFO 的内部结构如图 3-4 所示，其底层为双端口 RAM，写端（65 MHz）和读端（50 MHz）各自维护独立的读写指针，互不干扰。'),
  FigBox('异步 FIFO 内部结构框图（双端口 RAM + 写指针格雷码同步链路 + 读指针格雷码同步链路 + 满/空判断逻辑）'),
  FigCaption('图 3-4  异步 FIFO 内部结构框图'),
  P('满/空状态判断是异步 FIFO 设计的核心难题：判满需要在写端将写指针与读指针进行比较，但读指针来自另一个时钟域；判空同理。直接传递二进制指针会带来亚稳态风险——当多位二进制指针同时发生变化时（如 0111 → 1000），接收端可能采集到中间态（如 1111），导致错误判断。'),
  P('解决方案是引入格雷码（Gray Code）指针：将二进制指针通过格雷码转换函数映射后再进行跨域传输。格雷码的核心特性是相邻数值之间只有 1 位发生变化，因此在跨域传输中，即便某一位因亚稳态产生误判，最多引入 ±1 的计数误差，不会出现多位同时翻转导致的大范围指针跳变，从而保证了满/空判断的安全性。格雷码跨域传输链路如图 3-4 所示，每路使用两级触发器同步，满足大多数设计场景下的亚稳态故障率要求。'),
  P('本系统使用 Vivado FIFO Generator IP 核（独立双时钟 Block RAM 模式），深度 4096，数据宽度 12 位，写时钟 65 MHz，读时钟 50 MHz。FIFO Generator 内部已完整实现上述格雷码指针同步机制，用户直接使用 fifo_full 和 fifo_empty 信号即可，无需关注底层实现细节。'),
);

content.push(H2('3.3  突发采集状态机设计'));
content.push(H3('3.3.1  带宽鸿沟分析'));
content.push(
  P('在开始状态机设计之前，有必要对系统中存在的带宽失配问题进行定量评估。ADC 的原始数据率为：'),
);
content.push(Formula('R_ADC = 65 MSPS × 12 bit = 780 Mbit/s'));
content.push(
  P('而 UART 接口以 115200 baud 运行时，有效数据吞吐仅约：'),
);
content.push(Formula('R_UART = 115200 bit/s × (8/10) = 92160 bit/s ≈ 0.09 Mbit/s'));
content.push(
  P('两者之比约为 8478 倍。这意味着 UART 无法实时传输 ADC 产生的全部数据，必须通过缓冲机制进行"削峰填谷"。'),
  P('本系统采用"极速快门 + 死区回传"思想解决这一矛盾：在极短的时间窗口内（约 63 µs），以 65 MHz 的全速将 4096 个 ADC 样本写满 FIFO（极速快门）；随后在较长的时间段内（约 1.067 s），以 UART 速率将 FIFO 中的数据逐一回传至上位机（死区回传）。两个阶段交替进行，在时间轴上实现了高速采集与低速传输的解耦，如图 3-5 所示。'),
  FigBox('极速快门 + 死区回传时间轴示意图（高速采集窗口 63µs 与 UART 回传窗口 1.067s 对比）'),
  FigCaption('图 3-5  极速快门 + 死区回传时间轴示意图'),
);

content.push(H3('3.3.2  写端突发状态机'));
content.push(
  P('写端状态机运行于 65 MHz 时钟域，负责控制 FIFO 的写入过程，其状态转移图如图 3-6 所示。状态机共包含两个状态：'),
  FigBox('写端突发状态机状态转移图（WR_FILL ↔ WR_WAIT_DRAIN，含跳变条件）'),
  FigCaption('图 3-6  写端突发状态机状态转移图'),
  P('（1）填充态（WR_FILL）：系统上电复位后，待 MMCM locked 信号拉高，状态机进入填充态。在此状态下，FIFO 写使能信号（fifo_wr_en）在 FIFO 未满的条件下持续有效，每个 65 MHz 时钟上升沿将当前 ADC 样本写入 FIFO。写使能的生成条件为：PLL 已锁定（locked = 1）、当前处于填充态、且 FIFO 未满（fifo_full = 0），三者同时满足时 fifo_wr_en 才为 1。这一设计确保了即使 FIFO 处于满状态，写端也不会强制写入，从根本上杜绝了溢出的可能。'),
  P('（2）等待排空态（WR_WAIT_DRAIN）：当 FIFO 满标志 fifo_full 拉高时，状态机翻转填满通知信号 fill_done_toggle，随即切换至等待排空态，停止所有写入操作。在此状态下，状态机持续检测经 Toggle 同步器从 50 MHz 域传来的排空完成信号（drain_done_sync）。一旦检测到 drain_done 翻转（表明读端已将 FIFO 数据全部回传完毕），状态机重新跳转至填充态，启动下一轮高速采集。'),
  P('整个采集窗口时间为：'),
);
content.push(Formula('T_burst = 4096 ÷ 65 MHz ≈ 63.02 µs'));

content.push(H3('3.3.3  读端排空控制逻辑'));
content.push(
  P('读端排空逻辑运行于 50 MHz 时钟域，与写端状态机通过 Toggle 同步器构成闭环，如图 3-7 所示。'),
  FigBox('写端与读端交互时序示意图（fill_done_toggle 翻转 → 读端激活 → drain_done_toggle 翻转 → 写端激活）'),
  FigCaption('图 3-7  写端与读端交互时序示意图'),
  P('读端排空逻辑的工作流程如下：检测到来自 65 MHz 域的填满通知信号翻转后，激活排空使能标志（rd_drain_active）；在 rd_drain_active 为高且 FIFO 非空的条件下，持续拉高 FIFO 读使能（fifo_rd_en），每个 50 MHz 时钟周期从 FIFO 读出一个 12 位样本，并将其传递给 UART 封包控制器；当 FIFO 空标志（fifo_empty）拉高时，清除 rd_drain_active，同时翻转排空完成通知信号 drain_done_toggle，经 Toggle 同步器传至 65 MHz 域，通知写端开始下一轮采集。'),
  P('这一闭环设计保证了写端与读端严格交替工作：写端未写满之前，读端不启动；读端未排空之前，写端不重新填充。任何时刻 FIFO 的写入和读出都不会同时进行（在批次边界上），从根本上避免了因读写竞争导致的数据错乱。'),
);

content.push(H2('3.4  UART 封包协议设计'));
content.push(H3('3.4.1  三字节帧结构'));
content.push(
  P('AD9226 输出 12 位数字样本，而 UART 物理层每次仅传输 8 位。因此需要将 12 位样本拆分为多字节发送。本系统定义的三字节帧结构如表 3-1 所示。'),
  TableCaption('表 3-1  三字节帧结构定义'),
  makeTable(
    ['字节序号', '字段名', '内容', '取值范围'],
    [
      ['Byte 0', '帧头', '固定值 0x55', '0x55'],
      ['Byte 1', '高半字节', '高 4 位补零：{4\'b0000, D[11:8]}', '0x00 ~ 0x0F'],
      ['Byte 2', '低字节', 'D[7:0]', '0x00 ~ 0xFF'],
    ],
    [1500, 2000, 3500, 2072],
  ),
  P('上位机按以下公式重构 12 位 ADC 码值：'),
);
content.push(Formula('ADC_code = (Byte1 & 0x0F) × 256 + Byte2'));
content.push(
  P('高字节高 4 位补零的设计有两方面好处：其一，使高字节的合法范围限定在 0x00～0x0F，与帧头 0x55 完全不重叠；其二，上位机在接收到疑似帧头 0x55 后，可通过检查下一字节是否在 0x00～0x0F 范围内来辅助验证帧对齐的正确性，增强协议鲁棒性。'),
);

content.push(H3('3.4.2  帧头 0x55 的选取依据'));
content.push(
  P('0x55 的二进制表示为 01010101，具有以下特点：其一，高低位交替出现，边沿丰富，在串口调试器或逻辑分析仪的波形中极易辨识，便于快速判断 UART 信号是否正常；其二，由于高字节合法范围为 0x00～0x0F，低字节全范围 0x00～0xFF，帧头 0x55 与这两者均无歧义重叠，使得上位机可以从任意字节位置开始搜索帧头并完成重同步，无需知道数据流的起始偏移量。'),
);

content.push(H3('3.4.3  UART 封包控制状态机'));
content.push(
  P('UART 封包控制模块（uart_ctrl）运行于 50 MHz 时钟域，负责协调 FIFO 读取与三字节依序发送，其状态转移图如图 3-8 所示。'),
  FigBox('UART 封包控制状态机状态转移图（IDLE → 读 FIFO → 发帧头 → 发高字节 → 发低字节 → 回 IDLE）'),
  FigCaption('图 3-8  UART 封包控制状态机状态转移图'),
  P('状态机的核心执行流程如下：在 ST_IDLE 状态下等待 FIFO 非空；收到非空信号后，进入 ST_RD_PULSE 发出一拍 FIFO 读使能脉冲，随即进入 ST_RD_WAIT 等待读数据稳定（FIFO 读延迟为 1 个时钟周期）；数据稳定后将样本锁存至内部寄存器，依次发送帧头字节、高半字节、低字节，每个字节的发送均通过与底层 uart_tx 模块的握手来保证可靠传输。'),
  P('握手机制的具体实现为：状态机在发送请求（tx_en 拉高）后，等待底层发送模块的忙标志（tx_busy）先从低变高（确认底层已接收该字节），再等待 tx_busy 从高变低（确认该字节已完整发送出去）。只有经过这两次等待，状态机才继续发送下一个字节。这种"请求 - 确认接收 - 确认发送完毕"的三步握手确保了三字节帧的发送不会因时序问题导致字节丢失或重叠。'),
);

content.push(H2('3.5  UART 底层发送模块设计'));
content.push(
  P('uart_tx 模块实现了标准的 UART 8N1 串行发送功能，运行于 50 MHz 时钟域。8N1 格式由以下部分组成：1 位起始位（低电平）、8 位数据位（低位先发，LSB First）、1 位停止位（高电平），共 10 位，帧格式如图 3-9 所示。'),
  FigBox('UART 8N1 帧格式示意图（起始位 → D0～D7 LSB First → 停止位，含各位时间标注）'),
  FigCaption('图 3-9  UART 8N1 帧格式示意图'),
  P('波特率由分频计数器控制。以目标波特率 115200 baud、系统时钟 50 MHz 为基础，每位的持续时钟数（分频系数 N）为：'),
);
content.push(Formula('N = 50 MHz ÷ 115200 baud − 1 ≈ 433'));
content.push(
  P('实际波特率为：'),
);
content.push(Formula('f_baud = 50 MHz ÷ (433 + 1) ≈ 115207 bit/s'));
content.push(
  P('与标准 115200 baud 的误差约为 0.006%，完全满足 UART 通信对时钟精度的要求（通常要求误差 < 3%）。'),
  P('单字节完整发送时间为：'),
);
content.push(Formula('t_byte = 10 bit ÷ 115207 bit/s ≈ 86.8 µs'));
content.push(
  P('发送期间，tx_busy（忙标志）持续为高，供封包控制状态机（uart_ctrl）进行握手使用。LSB First 的位序特性意味着在波形观测时，字节的最低有效位（D0）在时间轴上最先出现，与人类书写二进制的高位到低位顺序相反，在使用示波器或逻辑分析仪调试时需注意这一差异。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第四章  系统功能仿真与时序验证
// ══════════════════════════════════════════════════════════════
content.push(H1('第四章  系统功能仿真与时序验证'));

content.push(H2('4.1  仿真环境搭建'));
content.push(H3('4.1.1  仿真工具与顶层配置'));
content.push(
  P('本系统使用 Vivado 2025.2 自带的 XSIM 仿真器进行功能仿真。仿真顶层为系统级 Testbench 模块，通过实例化顶层设计模块（top.v）对整个系统进行行为级验证。仿真中的主要观测信号如表 4-1 所示。'),
  TableCaption('表 4-1  仿真主要观测信号列表'),
  makeTable(
    ['信号名', '时钟域', '含义'],
    [
      ['sys_clk / clk_65m', '/', '系统时钟与采样时钟'],
      ['locked', '/', 'MMCM 锁定标志'],
      ['ad_clk / ad_data', '65 MHz', 'ADC 采样时钟与数据输入'],
      ['fifo_wr_en / fifo_full', '65 MHz', 'FIFO 写使能与满标志'],
      ['fill_done_toggle', '65 MHz → 50 MHz', '填满通知 Toggle 信号'],
      ['fifo_rd_en / fifo_empty', '50 MHz', 'FIFO 读使能与空标志'],
      ['drain_done_toggle', '50 MHz → 65 MHz', '排空完成 Toggle 信号'],
      ['tx_en / tx_busy', '50 MHz', 'UART 发送请求与忙标志'],
      ['uart_tx_pin', '50 MHz', 'UART 串行输出波形'],
    ],
    [2500, 2000, 4572],
  ),
);

content.push(H3('4.1.2  正弦波激励源设计'));
content.push(
  P('Testbench 从外部数据文件中加载 1024 点正弦波样本（12 位十六进制格式），在 ADC 采样时钟的下降沿更新输入数据，以模拟 AD9226 在时钟下降沿锁存、上升沿输出有效数据的实际时序特性。正弦波码值分布覆盖 0x000～0xFFF 的大部分区间（中心约 0x7FF），便于直观判断封包与解包过程的波形保真度。'),
  P('为了验证系统的边界条件，Testbench 在正弦波循环发送的基础上还可切换为递增计数模式（ad_data 从 0x000 逐步递增至 0xFFF 后循环）。在计数模式下，上位机接收到的每批 4096 个样本应严格等于连续整数序列，若出现任何跳变或重复，即可精确定位丢样或错位的具体位置，为深度验证提供依据。'),
);

content.push(H2('4.2  突发状态机闭环仿真验证'));
content.push(
  P('图 4-1 为突发状态机闭环仿真波形，展示了系统从复位释放到完成一个完整"写满 / 读空"周期的关键时序。'),
  FigBox('突发状态机闭环仿真波形（标注：locked 拉高 → WR_FILL 激活 → fifo_full 拉高 → fill_done_toggle 翻转 → 读端激活 → fifo_empty 拉高 → drain_done_toggle 翻转 → WR_FILL 重启）'),
  FigCaption('图 4-1  突发状态机闭环仿真波形'),
  P('从仿真波形可以验证以下关键时序特性：'),
  P('（1）防溢出验证：观察 fifo_full 与 fifo_wr_en 的关系。当 fifo_full 在某个 65 MHz 时钟上升沿拉高时，fifo_wr_en 应在同一时钟周期内立即变低，即本系统在 FIFO 满的同一拍停止写入，确保零样本溢出。'),
  P('（2）Toggle 同步验证：fill_done_toggle 在写端 FIFO 写满后翻转，经过两个 50 MHz 时钟周期的同步延迟后，在 50 MHz 域可以正确检测到边沿；drain_done_toggle 在读端 FIFO 排空后翻转，经过两个 65 MHz 时钟周期的同步延迟后，在 65 MHz 域可以正确检测到边沿。两路同步延迟均清晰可见。'),
  P('（3）闭环验证：完整观察一个"写满 → 读端激活排空 → 读空 → 写端重启采集"的周期，确认写端与读端严格交替，不存在死锁和数据丢失。'),
);

content.push(H2('4.3  UART 协议层时间尺度分析'));
content.push(
  P('系统各关键事件的时间尺度对比汇总于表 4-2，这是理解本系统工作机制的核心数据。'),
  TableCaption('表 4-2  系统关键事件时间尺度对比'),
  makeTable(
    ['事件描述', '时间量级', '备注'],
    [
      ['65 MHz 单样本采集周期', '15.38 ns', 'T = 1/65MHz'],
      ['4096 点 FIFO 高速写满时间', '≈ 63 µs', '4096 × 15.38 ns'],
      ['UART 单字节物理发送时间', '≈ 86.8 µs', '10 bit / 115207 baud'],
      ['单样本三字节帧发送时间', '≈ 260 µs', '3 × 86.8 µs'],
      ['4096 点批次完整上传时间', '≈ 1.067 s', '4096 × 3 B / 11520 B/s'],
    ],
    [4000, 2000, 3072],
  ),
  P('表中一个值得重点关注的对比是：发送一个 UART 字节所需的时间（约 86.8 µs）已经超过了整个 4096 点 FIFO 高速采集窗口（约 63 µs）。换言之，当 UART 还在发送第一个字节时，FPGA 已经在高速采集模式下完成了全部 4096 点数据的采集。这一数量级上的巨大差异从物理时间尺度上直观地解释了为什么本系统必须采用"高速突发采集 + 慢速分批回传"的工作机制，而不是边采集边实时传输。'),
);

content.push(H2('4.4  UART 帧格式仿真验证'));
content.push(
  P('图 4-2 为 UART 输出引脚（uart_tx_pin）的仿真波形局部放大图，展示了帧头字节 0x55 和一对数据字节的完整发送过程。'),
  FigBox('UART 输出引脚仿真波形局部放大图（标注起始位、8 位数据位 D0～D7、停止位，注明 0x55 的 LSB First 位序）'),
  FigCaption('图 4-2  UART 输出引脚仿真波形'),
  P('LSB First 位序验证：以帧头字节 0x55（二进制 01010101）为例，时间轴上最先出现的数据位为 D0 = 1，随后依次为 D1 = 0、D2 = 1、D3 = 0、D4 = 1、D5 = 0、D6 = 1、D7 = 0，停止位回到高电平。波形中可以清晰看到两个高低交替的周期性方波特征，与 0x55 边沿丰富的特性一致，便于在调试时直观辨认帧头位置。'),
  P('端到端封包完整性验证：对仿真中捕获的典型样本，验证发送序列（帧头 0x55、高字节、低字节）与原始 ADC 码值的对应关系。以样本值 0xABC（十进制 2748）为例，高字节应为 0x0A、低字节应为 0xBC，上位机按公式还原后应得 (0x0A & 0x0F) × 256 + 0xBC = 10 × 256 + 188 = 2748，与原始值完全一致，验证封包协议正确无误。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第五章  Python 虚拟示波器上位机设计
// ══════════════════════════════════════════════════════════════
content.push(H1('第五章  Python 虚拟示波器上位机设计'));

content.push(H2('5.1  软件总体架构'));
content.push(
  P('上位机采用 Python 语言开发，基于 PySide6（Qt6 的 Python 绑定）构建图形界面，使用 PyQtGraph 实现高性能实时波形绘制，通过 PySerial 完成串口数据收发。软件总体架构如图 5-1 所示。'),
  FigBox('上位机软件总体架构框图（串口读取线程 → 帧解析 → 信号槽 → 主线程：测量计算 + 波形绘制 + 界面更新）'),
  FigCaption('图 5-1  上位机软件总体架构框图'),
  P('为避免串口读取操作阻塞主 UI 线程导致界面无响应，软件采用多线程架构：主线程承担 Qt 事件循环和所有界面渲染；独立的 SerialReader 线程（继承自 QThread）在后台持续读取串口缓冲区、完成帧同步解析和 12 位样本重构，每凑满一批（默认 4096 点）后通过 Qt 信号槽机制向主线程发射 batch_ready 信号，携带样本数组和本批次耗时；主线程收到信号后执行测量计算和波形刷新。'),
  P('这种"生产者-消费者"的线程模型保证了串口接收和界面渲染的相互独立：即使某次 UART 传输出现短暂延迟，也不会冻结用户界面，同时避免了在主线程中进行耗时的串口读取操作导致的界面卡顿。'),
);

content.push(H2('5.2  串口帧同步与样本重构'));
content.push(
  P('SerialReader 线程中的帧解析采用三状态同步状态机，对串口接收缓冲区中的字节流逐字节进行处理，状态转移图如图 5-2 所示。'),
  FigBox('上位机帧同步状态机状态转移图（State 0: 等待 0x55 → State 1: 接收高字节 → State 2: 接收低字节 → State 0）'),
  FigCaption('图 5-2  上位机帧同步状态机状态转移图'),
  P('状态机的三个状态及其转移逻辑如下：'),
  P('状态 0（等待帧头）：对每个接收字节逐一比较，直至发现值为 0x55 的字节，则将其视为帧头，切换至状态 1。若字节非 0x55，继续在状态 0 等待。这一机制保证了不管串口开始接收时处于帧结构的哪个位置，系统都能自动搜索到第一个帧头并完成同步。'),
  P('状态 1（接收高字节）：读取下一字节作为样本的高 4 位载体。若用户在界面上开启了"高字节校验"选项，则检查该字节是否满足 0x00 ≤ byte ≤ 0x0F，若超出合法范围，说明帧对齐已经偏移，立即返回状态 0 重新搜索帧头；若字节合法，暂存并切换至状态 2。'),
  P('状态 2（接收低字节）：读取下一字节作为样本的低 8 位，将暂存的高字节与当前低字节按协议公式合并重构 12 位样本码值，追加至当前批次的样本缓冲区，随后返回状态 0 准备接收下一帧。当样本缓冲区积累到预设的批次大小（默认 4096 点）时，发射 batch_ready 信号。'),
  P('上述三状态机的重要特性是：它不依赖于对数据流起始偏移量的先验知识，可从字节流的任意位置开始同步，在串口出现误码或连接中断后重新连接时无需手动复位即可自动重同步。'),
);

content.push(H2('5.3  波形显示与实时参数测量'));
content.push(
  P('每批次 4096 个样本到达主线程后，系统依次执行以下处理：'),
  P('（1）波形绘制：将样本序列按采集时间轴（以采样间隔 1/65 MHz ≈ 15.38 ns 为单位）映射至 PyQtGraph 画布并刷新。PyQtGraph 基于 OpenGL 渲染，在刷新 4096 点波形时帧率远优于 Matplotlib，满足实时显示的视觉效果。'),
  P('（2）最小值 / 最大值 / 峰峰值：遍历当前批次样本取极值，峰峰值 = 最大值 − 最小值。'),
  P('（3）均值：对批次样本求算术平均，反映信号的直流分量。'),
  P('（4）频率估计：采用过零检测法。首先将信号去除直流分量（减去均值），然后统计信号从负值跨越零轴变为正值（上升过零）的次数 N_cross，结合 ADC 采样时钟频率 f_clk 和批次大小 N_samples，计算频率估计值：'),
);
content.push(Formula('f_est = N_cross × f_clk ÷ (2 × N_samples)'));
content.push(
  P('频率测量结果按照量级自动格式化：小于 1 kHz 时显示 Hz，小于 1 MHz 时显示 kHz，否则显示 MHz，保留两位小数。'),
  P('上述测量结果在界面右侧的参数面板中实时显示，随每批次数据更新。'),
);

content.push(H2('5.4  用户控制界面设计'));
content.push(
  P('上位机界面布局如图 5-3 所示，采用左右分栏设计：左侧为控制面板，右侧为波形显示区。'),
  FigBox('Python 虚拟示波器上位机界面截图（左侧控制面板 + 右侧波形显示区 + 底部参数测量面板）'),
  FigCaption('图 5-3  Python 虚拟示波器上位机界面'),
  P('控制面板包含以下功能控件：'),
  P('（1）串口配置区：串口号下拉框（支持一键刷新枚举当前可用串口）、波特率下拉框（提供 115200 至 2 Mbit/s 多档选择）。'),
  P('（2）采集参数区：批次大小数值框（默认 4096 点，可调整以适应不同场景）、ADC 时钟频率输入框（默认 65 MHz，用于频率估算和时间轴标注）、高字节校验开关（复选框，开启后对每帧高字节进行范围合法性检查，提升帧同步鲁棒性）。'),
  P('（3）采集控制区："开始 / 停止"按钮，点击后启动或停止 SerialReader 后台线程；"保存 CSV"按钮，将当前批次数据以 CSV 格式（序号、时间 µs、ADC 码值三列）导出至本地文件，便于离线分析和算法验证。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第六章  系统板级调试与性能测试
// ══════════════════════════════════════════════════════════════
content.push(H1('第六章  系统板级调试与性能测试'));

content.push(H2('6.1  硬件联调平台组成'));
content.push(
  P('系统板级测试平台由以下设备组成，整体连接关系如图 6-1 所示。'),
  FigBox('板级联调平台连接示意图（信号发生器 → AD9226 → FPGA → USB 转 TTL → PC；示波器探头连接 ad_clk 和 uart_tx_pin）'),
  FigCaption('图 6-1  板级联调平台连接示意图'),
  P('（1）FPGA 开发板（搭载 Artix-7 xc7a35tfgg484-2）：完成位流下载后作为系统核心控制器。'),
  P('（2）AD9226 模数转换模块：接收模拟输入信号并输出 12 位并行数字数据。'),
  P('（3）信号发生器：提供可调频率和幅度的正弦波、方波等测试信号作为 ADC 模拟输入源。'),
  P('（4）USB 转 TTL 串口模块（CH340 或 CP2102）：桥接 FPGA UART 输出与 PC USB 端口。'),
  P('（5）数字示波器：用于验证 FPGA 输出的 ADC 采样时钟（ad_clk）频率是否正确，并观测 uart_tx_pin 的实际串口波形。'),
  P('（6）PC：运行 Python 虚拟示波器，接收并显示采集到的波形。'),
  P('关键接线要点：信号发生器输出连接 AD9226 模拟输入端；AD9226 的 12 位并行数字输出（D0～D11）连接至 FPGA 对应 GPIO 引脚；FPGA 的 ad_clk 引脚连接至 AD9226 的外部采样时钟输入端；FPGA 的 uart_tx_pin 连接至 USB 转 TTL 模块的 RXD 端；所有模块必须共地。最后一点尤为重要，共地不良是导致高频信号采集噪声增大和串口通信误码的常见原因之一。'),
);

content.push(H2('6.2  典型调试问题与排查方案'));
content.push(H3('6.2.1  数模混合信号串扰问题'));
content.push(
  P('AD9226 模块同时存在模拟输入和高速数字输出，其 12 位数字数据线在每个采样时钟周期均可能发生大幅跳变，产生的开关电流噪声可能经电源网络或公共地线耦合至模拟输入端，表现为量化噪声升高、有效位数（ENOB）下降或波形出现周期性毛刺。'),
  P('抑制措施：首先确保 FPGA 开发板、AD9226 模块与 USB 转 TTL 模块三者共地，消除因地电位差引入的共模干扰；模拟输入信号线（来自信号发生器）应尽量远离高速数字线（ad_clk 和 ad_data）敷设；ADC 模块的电源引脚处就近放置 100 nF 旁路电容，抑制高频开关噪声经电源传播；杜邦线长度应尽量缩短，减少辐射天线效应和地环路面积。'),
);

content.push(H3('6.2.2  上位机无波形或波形异常排查'));
content.push(
  P('调试过程中可能遇到的典型异常现象及对应排查方案如表 6-1 所示。'),
  TableCaption('表 6-1  典型调试问题排查表'),
  makeTable(
    ['现象', '可能原因', '排查方法'],
    [
      ['上位机无任何数据', '串口号选错；波特率不匹配；TX/RX 接反；FPGA 未下载', '用示波器确认 uart_tx_pin 有波形；用串口助手验证能否收到 0x55'],
      ['波形全部随机跳变', 'ADC 输入端悬空；数据线接错；帧同步偏移', '检查 AD9226 输入连线；开启高字节校验观察同步状态'],
      ['波形偶发尖峰', '串口偶发误码；接线松动；高低字节错位', '缩短 UART 连线；检查杜邦线接触；降低波特率验证'],
      ['波形幅度不对', '输入信号幅度超出 ADC 量程', '调整信号发生器输出幅度至 ADC 满量程范围内'],
    ],
    [2500, 3500, 3072],
  ),
  P('排查串口问题的标准流程为：首先用示波器在 uart_tx_pin 引脚上确认存在 UART 波形（能看到高低电平跳变）；其次用串口助手直接抓取原始十六进制字节流，检查 0x55 帧头是否规律出现；最后运行 Python 上位机并开启高字节校验，观察是否出现校验失败提示。逐步缩小排查范围，可以快速定位问题根源。'),
);

content.push(H2('6.3  系统性能测试结果'));
content.push(H3('6.3.1  采样时钟频率验证'));
content.push(
  P('使用数字示波器探头接触 FPGA 的 ad_clk 输出引脚，测量实际时钟频率。图 6-2 为示波器测量截图，读数应显示 65 MHz 左右，与 MMCM 配置目标一致，MMCM 频率精度优于 100 ppm。'),
  FigBox('示波器测量 ad_clk 频率截图（显示约 65 MHz 时钟波形及频率读数）'),
  FigCaption('图 6-2  ad_clk 频率示波器测量结果'),
);

content.push(H3('6.3.2  波形显示测试'));
content.push(
  P('向 AD9226 模拟输入端施加不同频率的正弦波信号，观察 Python 虚拟示波器的显示效果。图 6-3 为典型测试结果，上位机显示的正弦波形平滑连续，无明显削顶现象，与输入信号频率和幅度相符。'),
  FigBox('Python 虚拟示波器显示正弦波截图（4096 点波形，含参数测量面板读数）'),
  FigCaption('图 6-3  Python 虚拟示波器正弦波显示结果'),
  P('在不同输入频率下进行对比测试，结果表明：在奈奎斯特频率（32.5 MHz）以下的输入信号均可在上位机中正确复现；输入频率较低时（如 1 kHz），4096 点采集窗口（63 µs）内仅包含约 0.063 个完整周期，波形显示为一段近似直线，这是本系统采样窗口有限导致的固有局限，与理论分析一致。'),
);

content.push(H3('6.3.3  Vivado 实现报告分析'));
content.push(
  P('系统经 Vivado 综合与实现后，时序和资源报告如下。'),
  P('时序方面，实现完成后各时序路径的裕量均满足要求：最差负时序裕量（WNS）≥ 0，总负时序裕量（TNS）= 0，表明设计在 65 MHz 和 50 MHz 双时钟域下时序均全部收敛，无时序违例。'),
  P('资源占用方面，综合阶段报告如表 6-2 所示。'),
  TableCaption('表 6-2  Vivado 综合资源占用汇总'),
  makeTable(
    ['资源类型', '已用量', '器件总量', '占比'],
    [
      ['Slice LUT（6 输入）', '43', '20800', '0.21%'],
      ['Slice Register（触发器）', '73', '41600', '0.18%'],
      ['Bonded IOB（用户 IO）', '16', '250', '6.40%'],
      ['MMCME2_ADV', '1', '5', '—'],
      ['Block RAM Tile（实现后）', '≈ 1.5', '50', '≈ 3%'],
    ],
    [3000, 1600, 2000, 2472],
  ),
  P('逻辑资源（LUT 和 Register）占用极低（均不足 0.22%），主要原因是本系统的核心逻辑功能——时钟生成和 FIFO——均由 Vivado IP 核实现（IP 核内部资源在综合阶段以黑盒形式呈现，在实现阶段展开），自行编写的状态机和数据路径逻辑较为精简。16 个用户 IO 占总 IO 数的 6.4%，其中 12 个用于 ADC 数据总线，1 个用于 ADC 采样时钟输出，1 个用于 UART 发送，2 个用于系统时钟和复位输入。资源余量充裕，为后续功能扩展留有充足空间。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  第七章  总结与展望
// ══════════════════════════════════════════════════════════════
content.push(H1('第七章  总结与展望'));

content.push(H2('7.1  论文工作总结'));
content.push(
  P('本文围绕"高速 AD 采集 + FPGA 数字处理 + Python 上位机显示"的系统目标，完成了以下工作：'),
  P('（1）系统论证了 MCU 方案在 65 MSPS 高速采集场景下的瓶颈，从中断响应延迟和数据吞吐两个维度进行了定量分析，论证了采用 FPGA 方案的必要性。'),
  P('（2）完成了 AD9226 并行 CMOS 采样接口设计，利用 Vivado Clocking Wizard IP 核配置 MMCM 产生 65 MHz 高精度采样时钟，实现了 ADC 数据的稳定锁存。'),
  P('（3）设计了独立双时钟异步 FIFO 方案解决多比特数据的跨时钟域传输，深入阐述了格雷码指针的作用机制，从理论上消除了亚稳态导致指针错误的风险。'),
  P('（4）设计了 Toggle 同步器传递"FIFO 写满"和"FIFO 读空"两个单比特跨域事件信号，克服了脉冲同步方案可能漏采的缺陷。'),
  P('（5）设计了双状态写端突发采集状态机与读端排空控制逻辑，建立了写满/读空完整闭环，以约 63 µs 的极速快门 + 约 1.067 s 的回传周期解决了 ADC 与 UART 之间约 8500 倍的带宽鸿沟。'),
  P('（6）设计了基于 0x55 帧头的三字节 UART 封包协议和 12 状态封包控制状态机，以及 8N1 格式 UART 串行发送模块，实现了高可靠的串口帧传输。'),
  P('（7）开发了基于 Python / PySide6 / PyQtGraph 的虚拟示波器上位机，实现了帧同步解析、波形实时显示、Min/Max/Vpp/均值/频率测量和 CSV 数据保存，与 FPGA 端协议完全闭环。'),
  P('（8）完成了 Vivado 正弦波功能仿真验证、综合实现时序报告分析和系统板级联调，系统时序全部收敛，波形显示正确。'),
);

content.push(H2('7.2  系统不足分析'));
content.push(
  P('本系统作为实验型高速采集平台，在达成预设目标的同时也存在以下局限性：'),
  P('（1）传输带宽限制。UART 115200 baud 下有效吞吐约 11.25 KB/s，单批 4096 点需约 1.067 s 才能完整上传，无法实现连续实时传输。对于需要长时间连续监测的应用场景，这一限制使系统无法捕获两次突发采集间隔内发生的信号变化。'),
  P('（2）采样窗口受限。FIFO 深度 4096 点对应约 63 µs 的采样窗口，对于频率低于约 16 kHz 的信号，单批次内的完整波形周期数不足 1 个，上位机波形显示效果较差，不适用于低频信号的精确测量。'),
  P('（3）触发功能缺失。当前系统缺少边沿触发、电平触发、预触发等示波器常用功能，无法对特定波形事件进行精确定位捕获，限制了系统的实用性。'),
  P('（4）模拟前端简化。系统未设计抗混叠低通滤波器、可编程增益放大器和差分输入电路，在 ADC 输入端对外部信号无任何调理，采样精度和抗干扰能力受限于 ADC 模块本身及外部接线质量。'),
);

content.push(H2('7.3  后续改进方向'));
content.push(
  P('针对上述不足，可从以下方向进行改进和扩展：'),
  P('（1）提升传输带宽。将 UART 接口替换为 USB 2.0（480 Mbit/s）、千兆以太网（1 Gbit/s）或 PCIe 接口，可将数据传输带宽提升三个量级以上，从根本上解决带宽瓶颈，支持近实时连续上传。'),
  P('（2）扩展片内存储深度。引入 DDR3 SDRAM 控制器（MIG IP），将采样缓冲从片内 Block RAM 的 4096 点扩展至数十兆点量级，使采样窗口从微秒级扩展至毫秒乃至秒级，覆盖低频信号的完整周期显示需求。'),
  P('（3）增加 FPGA 内部数字处理功能。在现有采集逻辑基础上集成数字触发模块（阈值比较、边沿检测）、抽取滤波器（降低上传数据量）和 FFT 频谱估计（扩展频域分析能力），提升系统的片上处理智能化程度。'),
  P('（4）完善上位机功能。在 Python 虚拟示波器中增加游标测量、频谱显示（配合 NumPy FFT）、多批次历史波形叠加、波形触发显示和自动量程等功能，进一步向商业示波器的功能集靠拢。'),
  P('（5）完善模拟前端电路。增加可编程增益放大器（PGA）实现自动量程，增加抗混叠低通滤波器（截止频率约 30 MHz）抑制混叠噪声，增加差分输入缓冲提升共模抑制比，全面提升系统的动态范围和测量精度。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  致谢
// ══════════════════════════════════════════════════════════════
content.push(
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 120 },
    children: [new TextRun({ text: '致  谢', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 32, bold: true })],
  }),
  P('本文的顺利完成，离不开多方面的帮助与支持。'),
  P('首先，衷心感谢指导教师在课题选题、方案论证、设计调试和论文撰写全过程中给予的悉心指导和无私帮助。老师严谨的治学态度和深厚的专业积累使我受益匪浅，在遇到技术瓶颈时总能得到及时的点拨与引导。'),
  P('其次，感谢同学和实验室在硬件平台搭建、元器件采购和联调测试过程中提供的支持与协助，大家的相互帮助使调试过程更加顺利。'),
  P('最后，感谢 Xilinx（AMD）、Analog Devices 提供完善的技术文档和 EDA 工具支持，感谢 Python 开源社区提供的 PySide6、PyQtGraph、PySerial 等优质第三方库，这些开源工具和文档资源为本系统的实现提供了重要基础。'),
  PB(),
);

// ══════════════════════════════════════════════════════════════
//  参考文献
// ══════════════════════════════════════════════════════════════
content.push(
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 120 },
    children: [new TextRun({ text: '参考文献', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 32, bold: true })],
  }),
);
const refs = [
  'Analog Devices Inc. AD9226: Complete 12-Bit, 65 MSPS Analog-to-Digital Converter[Z]. 2003.',
  'AMD/Xilinx. UG472: 7 Series FPGAs Clocking Resources User Guide[Z]. 2023.',
  'AMD/Xilinx. PG057: FIFO Generator v13.x Product Guide[Z]. 2023.',
  'AMD/Xilinx. UG471: 7 Series FPGAs SelectIO Resources User Guide[Z]. 2023.',
  'AMD/Xilinx. UG901: Vivado Design Suite User Guide: Synthesis[Z]. 2023.',
  'Cummings C E. Simulation and synthesis techniques for asynchronous FIFO design[C]. SNUG San Jose, 2002: 1-18.',
  '夏宇闻. Verilog 数字系统设计教程（第 4 版）[M]. 北京: 北京航空航天大学出版社, 2017.',
  '潘松, 黄继业. EDA 技术实用教程（第 6 版）[M]. 北京: 科学出版社, 2018.',
  '阎石. 数字电子技术基础（第 6 版）[M]. 北京: 高等教育出版社, 2016.',
  'Ciletti M D. Advanced Digital Design with the Verilog HDL[M]. 2nd ed. Prentice Hall, 2010.',
];
refs.forEach((r, i) => {
  content.push(new Paragraph({
    indent: { left: 480, hanging: 480 },
    spacing: { line: 360, lineRule: 'auto', before: 0, after: 60 },
    children: [new TextRun({
      text: `[${i + 1}]  ${r}`,
      font: { name: BODY_FONT, eastAsia: BODY_FONT },
      size: BODY_SZ,
    })],
  }));
});
content.push(PB());

// ══════════════════════════════════════════════════════════════
//  附录
// ══════════════════════════════════════════════════════════════
content.push(
  new Paragraph({
    alignment: AlignmentType.CENTER, indent: {},
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 120 },
    children: [new TextRun({ text: '附  录', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 32, bold: true })],
  }),
  new Paragraph({
    spacing: { before: 180, after: 80 }, indent: {},
    children: [new TextRun({ text: '附录 A  主要 Verilog 源文件清单', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 28, bold: true })],
  }),
  TableCaption('表 A-1  Verilog 源文件清单'),
  makeTable(
    ['文件名', '功能描述', '行数'],
    [
      ['top.v', '顶层模块，完成各子模块互联、跨时钟域 Toggle 同步、写端突发状态机和读端排空逻辑', '~156'],
      ['ad9226_driver.v', 'AD9226 采样接口，65 MHz 时钟分发与数据锁存', '~42'],
      ['uart_ctrl.v', 'UART 封包控制，12 状态发送状态机，协调 FIFO 读取与三字节帧发送', '~115'],
      ['uart_tx.v', 'UART 8N1 串行发送模块，115200 baud，LSB First', '~70'],
      ['tb_top_sine.v', '系统级仿真 Testbench，加载正弦波数据文件，模拟 AD9226 时序', '~70'],
    ],
    [2400, 4800, 1872],
  ),
  EL(),
  new Paragraph({
    spacing: { before: 180, after: 80 }, indent: {},
    children: [new TextRun({ text: '附录 B  引脚约束文件（ad_gpio_pin.xdc）摘要', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 28, bold: true })],
  }),
  TableCaption('表 B-1  FPGA 引脚分配表'),
  makeTable(
    ['信号名', 'FPGA 引脚', 'IO 标准', '说明'],
    [
      ['sys_clk', 'J19', 'LVCMOS33', '50 MHz 板载晶振'],
      ['rst_n', 'L18', 'LVCMOS33', '低有效复位'],
      ['ad_data[0]', 'C13', 'LVCMOS33', 'ADC 数据位 0（LSB）'],
      ['ad_data[11]', 'E17', 'LVCMOS33', 'ADC 数据位 11（MSB）'],
      ['ad_clk', 'A14', 'LVCMOS33', '65 MHz ADC 采样时钟输出'],
      ['uart_tx_pin', 'V2', 'LVCMOS33', 'UART 串行发送'],
    ],
    [2200, 1800, 1600, 3472],
  ),
  EL(),
  new Paragraph({
    spacing: { before: 180, after: 80 }, indent: {},
    children: [new TextRun({ text: '附录 C  上位机软件文件清单', font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: 28, bold: true })],
  }),
  TableCaption('表 C-1  Python 上位机软件文件清单'),
  makeTable(
    ['文件名', '功能描述', '主要依赖'],
    [
      ['virtual_oscilloscope.py', 'PySide6 图形界面虚拟示波器，含串口读取线程、帧解析、波形绘制和参数测量', 'PySide6, PyQtGraph, PySerial'],
      ['read_adc_wave.py', '基于 matplotlib 的 CLI 轻量波形工具，适用于无 Qt 环境的快速调试', 'matplotlib, PySerial'],
    ],
    [3000, 4000, 2072],
  ),
);

// ══════════════════════════════════════════════════════════════
//  生成文档
// ══════════════════════════════════════════════════════════════
const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: { name: BODY_FONT, eastAsia: BODY_FONT },
          size: BODY_SZ,
        },
      },
    },
    paragraphStyles: [
      {
        id: 'Heading1', name: 'Heading 1',
        basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H1_SZ, bold: true },
        paragraph: {
          alignment: AlignmentType.CENTER,
          spacing: { before: 360, after: 180 },
          outlineLevel: 0,
        },
      },
      {
        id: 'Heading2', name: 'Heading 2',
        basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H2_SZ, bold: true },
        paragraph: {
          spacing: { before: 240, after: 120 },
          outlineLevel: 1,
        },
      },
      {
        id: 'Heading3', name: 'Heading 3',
        basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: { name: HEAD_FONT, eastAsia: HEAD_FONT }, size: H3_SZ, bold: true },
        paragraph: {
          spacing: { before: 180, after: 80 },
          outlineLevel: 2,
        },
      },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: PAGE_W, height: PAGE_H },
        margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' } },
          spacing: { before: 0, after: 80 },
          indent: {},
          children: [new TextRun({
            text: '基于 FPGA 的高速 AD 信号采集显示系统设计',
            font: { name: BODY_FONT, eastAsia: BODY_FONT },
            size: 20,
          })],
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          indent: {},
          children: [
            new TextRun({ text: '第 ', font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 20 }),
            new TextRun({ children: [PageNumber.CURRENT], font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 20 }),
            new TextRun({ text: ' 页', font: { name: BODY_FONT, eastAsia: BODY_FONT }, size: 20 }),
          ],
        })],
      }),
    },
    children: content,
  }],
});

Packer.toBuffer(doc).then(buf => {
  const outPath = 'D:\\vivado\\highspeed_adc\\论文正文.docx';
  fs.writeFileSync(outPath, buf);
  console.log('生成成功：' + outPath);
}).catch(e => {
  console.error('生成失败：', e.message);
});
