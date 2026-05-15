'use strict';
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType,
  VerticalAlign, PageNumber, Header, Footer, PageBreak
} = require('C:/Users/焦阳/AppData/Roaming/npm/node_modules/docx');
const fs = require('fs');

const BF = 'SimSun', HF = 'SimHei';
const BSZ = 24, H1SZ = 32, H2SZ = 28, H3SZ = 24;
const MARGIN = 1417, PW = 11906, PH = 16838, CW = PW - 2*MARGIN;
const BSP = { line:360, lineRule:'auto', before:0, after:100 };

function tf(t, o={}) {
  return new TextRun({ text:t, font:{name:o.f||BF,eastAsia:BF}, size:o.sz||BSZ,
    bold:o.b||false, italics:o.i||false, color:o.c });
}
function P(t, o={}) {
  const runs = typeof t==='string' ? [tf(t, o.r||{})] : t;
  return new Paragraph({ alignment:o.a||AlignmentType.BOTH,
    indent: o.ni ? {} : {firstLine:480}, spacing:o.sp||BSP, children:runs });
}
function FM(t) {
  return new Paragraph({ alignment:AlignmentType.CENTER, indent:{},
    spacing:{line:360,lineRule:'auto',before:80,after:80},
    children:[new TextRun({text:t,font:{name:'Times New Roman',eastAsia:BF},size:BSZ,italics:true})] });
}
function FC(t) {
  return new Paragraph({ alignment:AlignmentType.CENTER, indent:{},
    spacing:{line:320,lineRule:'auto',before:40,after:120},
    children:[tf(t,{sz:22})] });
}
function FB(label) {
  return new Paragraph({ alignment:AlignmentType.CENTER, indent:{},
    spacing:{before:120,after:40},
    border:{top:{style:BorderStyle.SINGLE,size:4,color:'AAAAAA'},
            bottom:{style:BorderStyle.SINGLE,size:4,color:'AAAAAA'},
            left:{style:BorderStyle.SINGLE,size:4,color:'AAAAAA'},
            right:{style:BorderStyle.SINGLE,size:4,color:'AAAAAA'}},
    children:[new TextRun({text:`【插入图片：${label}】`,font:{name:BF,eastAsia:BF},size:20,italics:true,color:'888888'})] });
}
function TC(t) {
  return new Paragraph({ alignment:AlignmentType.CENTER, indent:{},
    spacing:{line:360,lineRule:'auto',before:180,after:60},
    children:[tf(t,{sz:22,b:true})] });
}
function H1(t) {
  return new Paragraph({ heading:HeadingLevel.HEADING_1, alignment:AlignmentType.CENTER, indent:{},
    spacing:{line:360,lineRule:'auto',before:360,after:180},
    children:[new TextRun({text:t,font:{name:HF,eastAsia:HF},size:H1SZ,bold:true})] });
}
function H2(t) {
  return new Paragraph({ heading:HeadingLevel.HEADING_2, indent:{},
    spacing:{line:360,lineRule:'auto',before:240,after:120},
    children:[new TextRun({text:t,font:{name:HF,eastAsia:HF},size:H2SZ,bold:true})] });
}
function H3(t) {
  return new Paragraph({ heading:HeadingLevel.HEADING_3, indent:{},
    spacing:{line:360,lineRule:'auto',before:180,after:80},
    children:[new TextRun({text:t,font:{name:HF,eastAsia:HF},size:H3SZ,bold:true})] });
}
const PB = () => new Paragraph({children:[new PageBreak()]});
const EL = () => new Paragraph({spacing:{before:0,after:0},children:[new TextRun('')]});

function mkTable(headers, rows, cw, opts={}) {
  const bd = {style:BorderStyle.SINGLE,size:6,color:'000000'};
  const bds = {top:bd,bottom:bd,left:bd,right:bd};
  const totalW = cw.reduce((a,b)=>a+b,0);
  const mkC = (text,w,hdr,align) => new TableCell({
    borders:bds, width:{size:w,type:WidthType.DXA},
    margins:{top:80,bottom:80,left:150,right:150},
    shading: hdr?{fill:'D0D0D0',type:ShadingType.CLEAR}:undefined,
    verticalAlign:VerticalAlign.CENTER,
    children:[new Paragraph({
      alignment:align||(hdr?AlignmentType.CENTER:AlignmentType.CENTER),
      indent:{}, spacing:{line:300,lineRule:'auto',before:0,after:0},
      children:[new TextRun({text:String(text),font:{name:hdr?HF:BF,eastAsia:hdr?HF:BF},size:22,bold:hdr})]
    })]
  });
  return new Table({
    width:{size:totalW,type:WidthType.DXA}, columnWidths:cw,
    rows:[
      new TableRow({children:headers.map((h,i)=>mkC(h,cw[i],true))}),
      ...rows.map(r=>new TableRow({children:r.map((c,i)=>mkC(c,cw[i],false,opts.al&&opts.al[i]))}))
    ]
  });
}

const C = []; // content array

// ═══════════════════════════════════════════
//  封面
// ═══════════════════════════════════════════
C.push(EL(),EL(),EL(),
  new Paragraph({alignment:AlignmentType.CENTER,indent:{},spacing:{before:0,after:200},
    children:[new TextRun({text:'毕业设计（论文）',font:{name:HF,eastAsia:HF},size:48,bold:true})]}),
  EL(),EL(),
  new Paragraph({alignment:AlignmentType.CENTER,indent:{},spacing:{before:0,after:120},
    children:[new TextRun({text:'题  目：基于FPGA的高速AD信号采集显示系统设计',font:{name:BF,eastAsia:BF},size:32,bold:true})]}),
  EL(),EL(),EL(),EL(),
  ...[['学    院：','电子信息学院'],['专    业：','电子信息工程'],
      ['学    号：',''],['姓    名：','焦阳'],
      ['指导教师：',''],['完成日期：','2026 年']
  ].map(([l,v])=>new Paragraph({alignment:AlignmentType.CENTER,indent:{},
    spacing:{before:0,after:120},
    children:[new TextRun({text:l+v,font:{name:BF,eastAsia:BF},size:28})]})),
  PB());

// ═══════════════════════════════════════════
//  中文摘要（按参考文档三段式重写）
// ═══════════════════════════════════════════
C.push(
  new Paragraph({alignment:AlignmentType.CENTER,indent:{},spacing:{before:240,after:120},
    children:[new TextRun({text:'摘  要',font:{name:HF,eastAsia:HF},size:32,bold:true})]}),

  P('高速数据采集系统广泛应用于通信测试、工业检测、数字示波、超声成像以及电力信号瞬态监测等领域。随着被测信号频率不断提高，传统以微控制器（MCU）为核心的采集方案在采样速率、并行数据接收、缓存吞吐和实时传输方面逐渐暴露出性能瓶颈：以 65 MSPS 为例，相邻采样间隔仅约 15.38 ns，MCU 中断响应延迟通常在数百纳秒量级，期间 ADC 已产生数十个新样本，数据严重丢失不可避免。针对 12 位、65 MSPS 高速 ADC 数据采集需求，本文设计并实现了一种基于 Xilinx Artix-7 FPGA 的高速 AD 信号采集显示系统，以 AD9226 作为模数转换器件，利用 FPGA 的硬件并行特性和片上存储资源，构建了从模拟信号采集到上位机波形显示的完整软硬件闭环。'),

  P('在技术实现层面，系统通过片内 MMCM 产生 65 MHz 高精度采样时钟，驱动 AD9226 并行 CMOS 接口完成数据锁存；以独立双时钟异步 FIFO 作为跨时钟域弹性缓冲，采用格雷码指针消除多比特跨域传输中的亚稳态风险，同时引入 Toggle 同步器安全传递"FIFO 写满"与"FIFO 读空"两个单比特事件信号；针对 ADC 原始数据率（780 Mbit/s）与 UART 通道带宽（约 0.092 Mbit/s）之间约 8500 倍的带宽鸿沟，设计了"高速突发采集 + UART 分批回传"机制，以约 63 µs 的极速快门将 4096 个样本写满 FIFO，再通过 0x55 帧头 + 高半字节 + 低字节的三字节封包协议以 115200 baud UART 分批上传；上位机基于 Python / PySide6 / PyQtGraph 实现虚拟示波器，完成串口帧同步解析、波形实时绘制、峰峰值与频率参数测量及 CSV 数据保存。'),

  P('Vivado 综合实现结果表明，系统满足双时钟域时序约束，布线后最差负时序裕量（WNS）为 11.187 ns，总负时序裕量（TNS）为 0，无时序违例；资源占用较低，其中 Slice LUT 使用 114 个（占 Artix-7 xc7a35tfgg484-2 总量的 0.55%），Slice Register 使用 255 个（0.61%），Block RAM Tile 使用 1.5 块（3.00%），片上功耗估计约 0.206 W。仿真验证正弦波数据注入、FIFO 满信号防溢出、UART 帧格式完整性和端到端波形还原均正确。本文设计为低成本、可扩展的实验级高速采集系统提供了一套完整的 FPGA 工程参考方案。'),

  EL(),
  P('关键词：高速数据采集；FPGA；AD9226；异步 FIFO；跨时钟域；UART；虚拟示波器',{ni:true,r:{b:true}}),
  PB()
);

// ═══════════════════════════════════════════
//  英文摘要
// ═══════════════════════════════════════════
C.push(
  new Paragraph({alignment:AlignmentType.CENTER,indent:{},spacing:{before:240,after:120},
    children:[new TextRun({text:'Abstract',font:{name:'Times New Roman',eastAsia:HF},size:32,bold:true})]}),
  P('High-speed data acquisition systems are widely used in communication test, industrial inspection, digital oscilloscope, ultrasonic imaging and power signal monitoring. As the bandwidth of measured signals continues to increase, MCU-based acquisition schemes face fundamental bottlenecks in sampling rate, parallel data reception, buffer throughput and real-time transmission. At 65 MSPS, the sampling interval is only about 15.38 ns, far shorter than the typical MCU interrupt latency of several hundred nanoseconds, making data loss inevitable. This thesis designs and implements an FPGA-based high-speed AD signal acquisition and display system targeting 12-bit, 65-MSPS sampling, using AD9226 as the analog-to-digital converter and a Xilinx Artix-7 FPGA as the digital processing core.',{r:{f:'Times New Roman'}}),
  P('On the technical side, a 65-MHz precision sampling clock is generated by the on-chip MMCM and used to latch AD9226 parallel CMOS data. An independent dual-clock asynchronous FIFO with Gray-code pointers bridges the 65-MHz acquisition domain and the 50-MHz control domain, eliminating metastability risk. Toggle synchronizers safely convey the single-bit fill-done and drain-done events across clock domains. To resolve the approximately 8,500-fold bandwidth gap between the ADC raw data rate (780 Mbit/s) and the UART channel (≈0.092 Mbit/s), a burst-capture mechanism fills a 4,096-deep FIFO in about 63 µs, then transmits each sample as a three-byte UART frame (0x55 header + high nibble + low byte) at 115,200 baud. A Python virtual oscilloscope built on PySide6 and PyQtGraph handles frame synchronization, live waveform display, peak-to-peak/frequency measurements and CSV export.',{r:{f:'Times New Roman'}}),
  P('Vivado implementation results show that the design meets timing constraints on both clock domains. The post-route worst negative slack (WNS) is 11.187 ns and the total negative slack (TNS) is 0. Resource usage is moderate: 114 Slice LUTs (0.55%), 255 Slice Registers (0.61%), 1.5 Block RAM Tiles (3.00%), with an estimated on-chip power of 0.206 W. Simulation verifies correct sine-wave injection, FIFO overflow protection, UART frame integrity and end-to-end waveform reconstruction. The proposed design provides a complete, low-cost and extensible FPGA reference solution for experimental high-speed data acquisition.',{r:{f:'Times New Roman'}}),
  EL(),
  P('Keywords: high-speed data acquisition; FPGA; AD9226; asynchronous FIFO; clock-domain crossing; UART; virtual oscilloscope',{ni:true,r:{b:true,f:'Times New Roman'}}),
  PB()
);

// ═══════════════════════════════════════════
//  第一章  绪论
// ═══════════════════════════════════════════
C.push(H1('第一章  绪论'));
C.push(H2('1.1  课题研究背景与意义'));
C.push(
  P('数据采集是连接物理世界与数字处理系统的关键环节。传感器、模拟前端和模数转换器（ADC）将连续时间模拟信号转换为离散数字样本，供后级处理器或可编程逻辑进行存储、显示、分析和控制。随着电子信息系统对实时性和带宽要求持续提高，传统低速采集方案已难以满足通信、雷达、医疗、工业检测等领域的需求，高速数据采集系统逐渐成为嵌入式测量仪器和数字信号分析平台的核心组成部分。'),
  P('在通信测试领域，高速采集可用于中频信号观测、调制星座图分析和链路误码评估，采样率不足会导致信号频谱混叠，无法还原真实调制特征；在工业检测领域，高速转动设备的振动监测、冲击波检测和电机驱动波形捕获均要求采集系统具备微秒甚至纳秒级时间分辨率；在电力电子领域，开关电源的纹波分析、脉冲电流检测和瞬态过压捕获需要在极短时间内以高精度记录信号变化；在教学实验平台中，高速 ADC 与 FPGA 结合可构建低成本数字示波器，使学生直观体验数字信号处理的完整链路。这些应用的共同特点是：信号变化快、采样窗口短、数据量大，且对采样时钟的稳定性和采集链路的实时性要求较高。'),
  P('本文选用 Analog Devices 公司生产的 AD9226 作为高速 ADC。AD9226 是一款 12 位、最高 65 MSPS 的高速流水线型模数转换器，内部集成采样保持放大器和基准电压源，并行 CMOS 输出接口与 FPGA LVCMOS33 电平直接兼容，无需额外串行解码电路。65 MSPS 意味着每秒产生 6500 万个采样点，若以 12 位位宽计算，原始数据速率为：'),
  FM('R_ADC = 65 MSPS × 12 bit = 780 Mbit/s = 97.5 MB/s'),
  P('这一吞吐量远超普通串行接口和低速微控制器总线的承载能力，决定了系统核心必须采用具备高速并行处理能力的 FPGA 来承担数据接收与缓存任务。'),
  P('在数字处理侧，本文选用 Xilinx Artix-7 系列 FPGA（xc7a35tfgg484-2）作为核心控制平台。FPGA 的硬件并行执行特性使其能够在每个时钟周期内同时完成数据锁存、FIFO 写入、状态机跳转和控制信号生成，这些操作在软件中需要依次执行，而在 FPGA 硬件中可以并行展开，从根本上规避了软件中断和调度延迟的影响。片内集成的 MMCM（混合模式时钟管理器）可产生高精度、低抖动的 65 MHz 采样时钟，块状随机存取存储器（Block RAM）可充当高速弹性缓冲，硬件触发逻辑可实现纳秒级响应，使得 FPGA 成为高速采集系统最理想的数字核心器件之一。'),
  P('本文工作的意义体现在以下几个方面：第一，在硬件架构层面验证了低成本 FPGA 器件承接 65 MSPS 高速 ADC 数据通路的可行性，并通过突发采集机制将高速采集与低速传输在时间轴上解耦；第二，在工程实现层面完成了从 ADC 驱动、跨时钟域 FIFO、突发状态机、UART 封包到 Python 上位机显示的端到端闭环，提供了一套可直接参考的 FPGA 高速采集工程模板；第三，在教学层面，本系统将高速采样、亚稳态、格雷码指针、FIFO 缓冲、带宽失配分析和上位机波形重构等多个知识点融合到一个可运行工程中，具有较强的综合设计训练价值。'),
  P('需要特别指出的是，本系统采用 UART 作为上位机传输接口，并非追求高带宽的连续实时传输，而是以此为切入点，聚焦于 FPGA 端高速采集逻辑、跨时钟域设计和封包协议的实现与验证。UART 方案调试透明、工具链简单，适合在毕业设计阶段完整验证采集链路的正确性，后续可平滑升级至 USB、以太网或 PCIe 等高速接口而不影响采集逻辑。')
);

C.push(H2('1.2  国内外发展现状'));
C.push(H3('1.2.1  高速数据采集系统发展概述'));
C.push(
  P('高速数据采集系统的研究和产业化进程大致可分为三个发展阶段。早期阶段以基于专用 ADC 芯片和 FIFO 缓存芯片的分立逻辑设计为主，器件间通过并行总线互联，系统体积大、功耗高、采样率受制于芯片速度。进入二十一世纪后，以 FPGA 为核心的可重构采集平台逐渐兴起，FPGA 集成了时钟管理、片上存储和高速 IO，能够直接对接 ADC 并行输出，显著简化了系统设计。近年来，随着高速串行接口（JESD204B/C）普及、DDR4 存储带宽提升和片上系统（SoC）与 FPGA 融合（如 Xilinx Zynq UltraScale+），高速采集系统在采样深度、实时计算和接口带宽方面均取得显著进步。'),
  P('在商业仪器领域，Tektronix、Keysight、Rohde & Schwarz 等厂商的数字示波器和高速采集卡通常采用高速 ADC 阵列、专用时钟芯片、大容量 DDR3/4 存储器和 PCIe 或 USB 3.0 高速接口，可实现 GSps 级连续采样和 GB 级深度存储，并配合复杂的触发电路、校准算法和频谱分析软件。这类方案性能卓越，但成本高昂、二次开发难度大，不适合作为教学或低成本定制化场合的参考设计。'),
  P('在科研和教学领域，基于 FPGA 的定制采集方案因其灵活性和相对低廉的成本而广受重视。国内外多所高校将 FPGA + ADC 的组合用于数字信号处理实验、数字示波器课程设计和嵌入式系统综合实验。从公开文献来看，基于 FPGA 的高速采集系统涵盖的应用包括：雷达中频信号采集与数字下变频、超声成像原始数据获取、功率电子开关波形监测、多通道同步数据记录等。这些工作验证了 FPGA 在高速采集领域的广泛适用性。'),
  P('在上位机软件层面，采集数据的可视化工具也在不断演进。早期的串口助手和自定义 LabVIEW 界面逐渐被功能更强大的 Python 可视化框架（如 PyQtGraph、Matplotlib、Dash）所补充。Python 生态丰富、免费开源、跨平台兼容，可以方便地集成 NumPy/SciPy 进行频域分析，或与机器学习框架结合实现智能诊断，成为当前教学和科研用上位机的主流选择之一。'),
);

C.push(H3('1.2.2  MCU 方案的性能瓶颈分析'));
C.push(
  P('MCU 方案在低中速数据采集场景中应用广泛，其优势在于系统简单、软件生态成熟、外设资源丰富、功耗较低。然而在 65 MSPS 高速采集场景下，MCU 方案面临多个层面的根本性限制，以下从采样时序、数据吞吐和存储容量三个维度进行定量分析。'),
  P('首先从采样时序角度分析。65 MSPS 对应的采样周期为：'),
  FM('T_sample = 1 / 65 MHz ≈ 15.38 ns'),
  P('若采用 MCU 中断方式响应 ADC 数据就绪信号，以主频 100 MHz 的 MCU 为例，从外部中断触发到进入中断服务程序（ISR）通常需要保存现场、跳转向量、执行前几条指令，整体耗时约 30～50 个时钟周期，即 300～500 ns。在此期间，ADC 已产生的新采样点数为：'),
  FM('N_lost = 500 ns / 15.38 ns ≈ 32.5 个'),
  P('这意味着 MCU 每完成一次中断响应，就有约 32 个有效样本无法被接收，数据丢失率极高。即便通过硬件优化将中断延迟压缩至 100 ns，期间 ADC 仍已产生约 6.5 个样本，丢失问题依然存在。'),
  P('其次从数据吞吐角度分析。ADC 以 12 位位宽、65 MSPS 速率输出，若按 16 位对齐存储，每秒需要搬运约 130 MB 数据：'),
  FM('R_16bit = 65 MSPS × 16 bit / 8 = 130 MB/s'),
  P('主流 MCU（如 STM32H7 系列）的 AHB 总线带宽约为 480 MB/s（理论峰值），但在实际应用中需要同时服务多个外设的 DMA 请求，可用于 ADC 数据搬运的有效带宽远低于峰值。更关键的是，即便 DMA 带宽够用，MCU 的 GPIO 口通常不支持 12 位并行同步采样——大多数 MCU 的 GPIO 口是通用多功能口，位宽不固定，无法直接将 AD9226 的 12 位并行输出一次性锁存为 12 位数据，需要额外的移位或多次采样才能重组，这本身就引入了时序错误的可能。'),
  P('最后从片内存储容量角度分析。以 256 KB 片上 SRAM 为例，在 130 MB/s 数据速率下，理论上不到 2 ms 即被写满，而 MCU 的操作系统调度粒度通常在毫秒量级，来不及在缓冲区写满之前将数据转移至外部存储。若转用外部 DDR SDRAM，则需要独立的存储控制器、更复杂的总线仲裁和严格的板级布线，系统复杂度大幅上升。'),
  P('综合以上分析，MCU 在响应速度、并行接口支持和存储吞吐三个维度均不满足 65 MSPS 高速采集需求。FPGA 的采样逻辑由触发器和连线组成，数据锁存在时钟边沿瞬间完成，不存在软件调度延迟；FIFO 写入与状态机判断可以在同一时钟周期内并行执行；片上 Block RAM 具备单周期读写能力，带宽充足。这些特性从根本上决定了 FPGA 是高速采集系统最合适的数字核心器件。'),
);

C.push(H3('1.2.3  FPGA 可定制采集方案的特点与优势'));
C.push(
  P('与 MCU 方案和商业采集卡相比，基于 FPGA 的可定制采集方案在以下几个方面具有明显优势，适合作为教学实验和低成本工程参考。'),
  P('第一，硬件并行性。FPGA 内部的逻辑资源由大量可配置的查找表（LUT）、触发器（FF）和连线组成，用户可以将采样逻辑、FIFO 写控制、状态机和 UART 编码器同时部署为并行运行的硬件电路，所有模块在每个时钟周期内独立执行，互不等待，从根本上避免了软件串行执行的延迟问题。'),
  P('第二，时钟精度与灵活性。FPGA 片内集成了专用的时钟管理资源（PLL/MMCM），可以从板载晶振输入频率精确合成任意目标频率，输出抖动极低，满足高速 ADC 对采样时钟稳定性的严格要求。同时，FPGA 支持多时钟域设计，可以在同一芯片内维护 65 MHz 采集域和 50 MHz 控制域，并通过异步 FIFO 实现两个域之间的安全数据交换。'),
  P('第三，接口兼容性强。Artix-7 系列 FPGA 的 IO 支持 LVCMOS、LVDS、SSTL 等多种电平标准，可直接驱动 AD9226 的并行 CMOS 接口而无需电平转换。后续若需要对接 LVDS 输出的更高速 ADC，只需修改约束文件和 IO 缓冲类型，无需更换主控芯片。'),
  P('第四，IP 核生态完善。Vivado 环境中提供了大量成熟的 IP 核，包括 Clocking Wizard（时钟向导）、FIFO Generator（FIFO 生成器）、MIG（存储接口生成器）等。这些 IP 核经过硅验证，功能可靠，接口清晰，大大缩短了开发周期。本文采用 Clocking Wizard 和 FIFO Generator 两个 IP 核完成时钟生成和异步 FIFO 设计，其余逻辑均为自行编写的 Verilog 代码，软硬件边界清晰。'),
  P('第五，可扩展性强。当前以 UART 为传输接口的设计已经完整验证了采集链路的正确性。若后续需要提升传输带宽，可以在不改变 FPGA 采集逻辑的前提下，将 UART 模块替换为 USB 2.0（利用 USBTMC 协议或 FT232H 桥接）、千兆以太网（使用 Tri-Mode Ethernet MAC IP）或 PCIe（使用 PCIe Gen2 IP），传输带宽可提升三个数量级。')
);

C.push(H2('1.3  本文主要研究内容与章节安排'));
C.push(
  P('本文围绕 12 位、65 MSPS 高速 AD 信号采集显示系统的设计目标，完成了以下主要研究工作：'),
  P('（1）系统方案设计：确定以 AD9226 为 ADC、Artix-7 FPGA 为核心、UART 为传输接口、Python 虚拟示波器为上位机的总体架构，分析带宽失配问题并提出突发采集解决方案。'),
  P('（2）时钟系统设计：利用 Vivado Clocking Wizard 配置片内 MMCM，将 50 MHz 板载晶振提升至 65 MHz，通过全局时钟网络分发，确保采样时钟低抖动稳定输出。'),
  P('（3）ADC 采样接口设计：实现 AD9226 并行 CMOS 接口驱动，在 65 MHz 时钟上升沿稳定锁存 12 位 ADC 数据。'),
  P('（4）跨时钟域（CDC）设计：基于 Vivado FIFO Generator IP 核实现独立双时钟异步 FIFO，深入分析格雷码指针消除亚稳态的机制；设计 Toggle 同步器传递单比特跨域事件信号，避免脉冲漏采风险。'),
  P('（5）突发采集状态机设计：实现写端双状态状态机（WR_FILL / WR_WAIT_DRAIN）和读端排空控制逻辑，建立写满/读空完整闭环，解决 ADC 与 UART 之间的带宽鸿沟。'),
  P('（6）UART 封包协议设计：设计基于 0x55 帧头的三字节封包格式，实现 12 状态 UART 封包控制状态机和 8N1 UART 串行发送模块，保证帧传输可靠性。'),
  P('（7）Python 虚拟示波器开发：基于 PySide6 / PyQtGraph / PySerial 实现多线程串口接收、三状态帧同步解析、波形实时绘制、峰峰值与频率测量及 CSV 数据保存。'),
  P('（8）仿真与板级验证：完成正弦波功能仿真，分析关键时序节点；进行综合实现，分析时序报告与资源报告；开展板级联调，验证系统端到端正确性。'),
  P('全文章节安排如下：第二章介绍系统总体方案与硬件选型；第三章详细阐述 FPGA 内部各功能模块设计；第四章进行功能仿真与时序验证；第五章介绍 Python 虚拟示波器上位机设计；第六章开展板级调试与性能测试；第七章总结全文工作并展望后续改进方向。'),
  PB()
);

// ═══════════════════════════════════════════
//  第二章  系统总体方案设计
// ═══════════════════════════════════════════
C.push(H1('第二章  系统总体方案设计'));
C.push(H2('2.1  系统整体架构'));
C.push(
  P('本系统采用"前端采样 + FPGA 数字处理 + 串口传输 + 上位机显示"四层结构，各层之间通过明确定义的接口连接，系统整体框架如图 2-1 所示。'),
  FB('系统整体架构框图（模拟输入 → AD9226 → FPGA 内各模块 → USB-TTL → PC 虚拟示波器）'),
  FC('图 2-1  系统整体架构框图'),
  P('系统数据流向如下：被测模拟信号经 AD9226 量化为 12 位并行数字样本，通过 LVCMOS33 电平接口送入 FPGA。FPGA 内部的 ADC 采样驱动模块在 65 MHz 时钟上升沿锁存数据，写入独立双时钟异步 FIFO；FIFO 读端在 50 MHz 时钟域由排空控制逻辑驱动，将样本交给 UART 封包控制模块；封包模块将每个 12 位样本拆分为三字节帧（帧头 0x55、高半字节、低字节），通过底层 UART 发送模块以 115200 baud 串行输出；信号经 USB 转 TTL 模块电平转换后进入 PC USB 端口；PC 端 Python 虚拟示波器完成帧同步解析、样本重构和波形实时显示。'),
  P('各模块职责划分清晰：AD9226 负责模拟量化，FPGA 承担时钟生成、数据锁存、跨域缓冲、状态机控制和 UART 编码全部数字功能，USB 转 TTL 仅作电平桥接，Python 上位机专注于数据解析与可视化。软硬件边界明确，各模块均可独立调试和替换升级。')
);

C.push(H2('2.2  系统工作模式分析'));
C.push(
  P('受限于 UART 接口带宽，本系统无法实现 ADC 数据的连续实时传输，因此采用"突发采集 + 分批回传"的周期性工作模式，以 4096 点为一个采集批次，工作流程分为两个交替阶段。'),
  P('高速采集阶段：写端突发状态机工作于 65 MHz 时钟域，持续将 ADC 样本写入 FIFO，直至 FIFO 写满（4096 点）。该阶段历时约 63 µs，完成后通过 Toggle 同步器向 50 MHz 域发送填满通知。4096 点对应的奈奎斯特采样频率上限为 32.5 MHz，即系统能够正确还原最高 32.5 MHz 以下的输入信号。'),
  P('低速回传阶段：读端排空逻辑收到填满通知后激活，以 50 MHz 时钟驱动封包控制器逐样本发送。每个样本封装为 3 字节，以 115200 baud 串行发送，完整回传一批 4096 点数据约需 1.067 s。回传完成后，读端发送排空完成通知，写端重启下一轮高速采集。'),
  P('这种工作模式的本质与示波器的单次触发采集类似：以极短时间窗口内的高速采样保存关键波形信息，随后在较长时间段内慢速读取这段记录。该模式牺牲了连续性，但保留了采样时间分辨率（15.38 ns），适合实验室观测周期性信号、捕获短暂瞬态事件等场景。')
);

C.push(H2('2.3  核心性能指标'));
C.push(
  TC('表 2-1  系统核心性能指标汇总'),
  mkTable(['指标项','参数值','备注'],
    [['ADC 芯片','AD9226','12 bit、最高 65 MSPS'],
     ['FPGA 器件','xc7a35tfgg484-2','Artix-7，-2 速度等级'],
     ['系统输入时钟','50 MHz','板载晶振'],
     ['ADC 采样时钟','65 MHz','MMCM CLKOUT1'],
     ['FIFO 类型','独立双时钟 Block RAM','FIFO Generator IP'],
     ['FIFO 深度/宽度','4096 × 12 bit','采集窗口约 63 µs'],
     ['UART 波特率','115200 bit/s','默认配置'],
     ['封包格式','3 字节/样本','0x55 + 高半字节 + 低字节'],
     ['上位机平台','Python 虚拟示波器','PySide6 + PyQtGraph'],
     ['实现后 WNS','11.187 ns','时序全部收敛'],
     ['片上功耗','约 0.206 W','Vivado 功耗估算']],
    [3200,2600,3272])
);

C.push(H2('2.4  核心硬件选型分析'));
C.push(H3('2.4.1  FPGA 主控芯片选型'));
C.push(
  P('本系统选用 Xilinx（AMD）Artix-7 系列 FPGA，型号为 xc7a35tfgg484-2。Artix-7 系列采用 28 nm 工艺制造，是 Xilinx 针对低成本、低功耗市场推出的产品线，在逻辑规模、存储资源、时钟管理和高速 IO 方面已完全覆盖本系统需求，且在学术和教学领域有大量成熟的参考设计。'),
  P('xc7a35tfgg484-2 的关键资源参数：Slice LUT 共 20800 个，Slice Register（触发器）共 41600 个，Block RAM Tile 共 50 块（每块 36 Kb），DSP48E1 单元 90 个，MMCME2_ADV 混合模式时钟管理器 5 个，BUFGCTRL 全局时钟缓冲器 32 个，用户 IO（Bank 共 250 个，LVCMOS/LVDS 均支持）。经 Vivado 实现，本系统共使用 Slice LUT 114 个（0.55%）、Slice Register 255 个（0.61%）、Block RAM Tile 1.5 块（3%），资源占用极低，后续仍可集成 DDR 控制器（MIG）、高速串行 IP 或 FFT 核等复杂功能。'),
  P('-2 速度等级代表中等性能档，片内触发器的建立时间约为 0.053 ns，最大工作频率远高于本系统 65 MHz 的需求，时序收敛相对容易，适合教学和科研项目使用。fgg484 封装提供 484 个球脚，用户 IO 数量充足，适合扩展多通道 ADC 输入。')
);

C.push(H3('2.4.2  高速 ADC 选型：AD9226'));
C.push(
  P('AD9226 是 Analog Devices 公司推出的一款 12 位、最高 65 MSPS 流水线型高速模数转换器。其主要技术参数为：分辨率 12 位，最大采样率 65 MSPS，单 5 V 电源供电，模拟输入范围约 1 Vpp（差分输入），采用内部基准电压源，并行 CMOS 12 位输出（与 3.3 V LVCMOS 兼容）。'),
  P('AD9226 采用流水线（Pipeline）ADC 架构，在高速场景下相比逐次逼近（SAR）架构具有更低的转换延迟和更高的采样率。12 位分辨率对应 4096 个量化级，若参考电压为 2 V（差分），则每个码值对应的电压步长约为 2V / 4096 ≈ 0.488 mV，满足大多数实验级精度要求。并行 12 位输出接口无需 SPI / I²C 等串行解码，可直接与 FPGA IO 一一对应连接，时序设计简洁，调试方便，是教学实验平台的理想选择。'),
  P('选用 AD9226 而非更高速 ADC 的考虑在于：一方面，65 MSPS 对应约 32.5 MHz 的奈奎斯特带宽，已覆盖大多数实验室中常见的信号频率范围；另一方面，AD9226 的并行 CMOS 接口无需高速差分对（如 LVDS）走线，板级设计难度相对较低，适合毕业设计阶段的开发验证。'),
  P('AD9226 采用 28 引脚 SOIC 封装，各主要引脚的功能及本系统连接方式如表 2-2 所示。'),
  TC('表 2-2  AD9226 主要引脚功能说明'),
  mkTable(
    ['引脚名称', '类型', '电气规格', '功能说明 / 本系统连接方式'],
    [
      ['VIN+ / VIN−', '模拟输入', '差分，1 Vpp 满量程', '外部被测信号差分输入；本系统使用单端转差分偏置电路，VIN− 接固定直流偏置（约 0.5 V）'],
      ['CLK', '时钟输入', 'LVCMOS 3.3 V，最高 65 MHz', 'ADC 外部采样时钟，连接 FPGA 的 ad_clk 输出引脚（MMCM 产生 65 MHz）'],
      ['D11～D0', '数字输出', '并行 LVCMOS 3.3 V，D11=MSB', '12 位 ADC 转换结果并行输出，逐位直连 FPGA IO Bank（3.3 V LVCMOS 约束）'],
      ['OTR', '数字输出', 'LVCMOS 3.3 V，高有效', '超量程标志：输入超出模拟量程时拉高；本系统接 FPGA 备用 IO，软件可选读取'],
      ['VREF', '参考电压 I/O', '内部约 2.5 V（SENSE 接地时）', '内部基准电压输出端；引出后接 100 nF 去耦电容至 AGND，不作为外部基准驱动源'],
      ['SENSE', '控制输入', '接地 → 内部 VREF；接 VREF → 外部基准', '本系统直接接地，选用内部 2.5 V 基准，模拟满量程约 2 V（差分 1 Vpp 单端）'],
      ['AVDD', '模拟电源', '5 V，≤ 250 mA', '模拟前端及参考电路电源；由模块板载 LDO 稳压后供给，去耦电容 10 µF + 100 nF'],
      ['DVDD', '数字电源', '3.3 V，≤ 80 mA', '数字输出驱动及内部数字逻辑电源；与 FPGA IO Bank 电源共用 3.3 V 轨'],
      ['AGND', '模拟地', '—', '模拟电路参考地；PCB 上设独立模拟地平面，与数字地在 ADC 封装下方单点汇合'],
      ['DGND', '数字地', '—', '数字电路参考地；与 FPGA 的 IO GND 相连，单点共地以抑制数字噪声串扰'],
    ],
    [1300, 1100, 2100, 4526]
  )
);

C.push(H3('2.4.3  数据传输接口选型：UART + USB 转 TTL'));
C.push(
  P('在 FPGA 与 PC 之间的数据传输接口选择上，本系统以 UART + USB 转 TTL 模块为主要方案。UART 是最基础的串行通信协议，几乎所有 FPGA 开发板和 PC 操作系统均原生支持，调试工具链成熟，串口助手、Python PySerial 等工具均可直接读取原始字节，调试透明度高。'),
  P('以 115200 baud 配置为基准，UART 的有效字节级吞吐为：'),
  FM('f_byte = 115200 bit/s ÷ 10 bit/Byte ≈ 11520 Byte/s ≈ 11.25 KB/s'),
  P('每个 ADC 样本封装为 3 字节，单批 4096 点完整上传时间约为：'),
  FM('T_batch = 4096 × 3 B ÷ 11520 B/s ≈ 1.067 s'),
  P('与 ADC 原始数据率（97.5 MB/s）相比，UART 有效吞吐约低 8500 倍，必须依靠突发采集机制解耦两者。尽管如此，在"突发采集 + 分批回传"模式下，UART 的带宽限制并不影响采集质量——每批次 4096 点均以 65 MHz 完整采集，UART 仅影响刷新率（约每 1.07 s 刷新一帧），对实验观测完全可接受。'),
  P('USB 转 TTL 模块（常见芯片为 CH340G 或 CP2102）负责将 FPGA 的 3.3 V TTL 串口信号转换为 USB 接口，实现 PC 无驱或免驱识别，接线简单可靠。该模块支持 115200 至 1 Mbit/s 不等的波特率，为后续提速留有余量。')
);

C.push(H2('2.5  上位机方案选型'));
C.push(
  P('在上位机软件方案的选择上，本文对常见方案进行了对比，如表 2-3 所示。'),
  TC('表 2-3  上位机显示方案对比'),
  mkTable(['方案','主要优点','局限性','是否采用'],
    [['串口助手','操作简单，无需开发','只能显示原始字节，无波形绘制能力','否'],
     ['VOFA+','界面友好，内置多种协议模板','自定义帧格式能力受限，与 FPGA 协议耦合度低','否'],
     ['LabVIEW','图形化编程，仪器控制丰富','商业授权成本高，学习曲线陡峭','否'],
     ['Python 虚拟示波器（自研）','与 FPGA 帧格式完全匹配，可自由扩展','需自行开发，工作量相对较大','是']],
    [1800,2800,2600,1872]),
  P('本系统选择基于 Python 自研虚拟示波器方案，核心理由如下：其一，串口解析逻辑、帧头验证规则和批次大小均可与 FPGA 端帧格式精确对齐，无需受限于第三方工具的协议规范；其二，Python 生态丰富，PyQtGraph 提供高性能实时绘图，NumPy 可快速实现 FFT 频谱分析，后续扩展成本极低；其三，自研软件具有完整的源码可读性，便于在教学场景中讲解串口通信原理、帧同步机制和实时数据可视化技术。'),
  PB()
);

// ═══════════════════════════════════════════
//  第三章  FPGA 内部核心逻辑设计
// ═══════════════════════════════════════════
C.push(H1('第三章  FPGA 内部核心逻辑设计'));
C.push(H2('3.1  时钟体系设计'));
C.push(H3('3.1.1  双时钟域划分原则'));
C.push(
  P('在 FPGA 数字系统设计中，时钟体系的合理规划是保证功能正确性和时序收敛的基础。本系统内部存在两个完全异步的时钟域，划分如图 3-1 所示。'),
  FB('双时钟域划分示意图（65 MHz 采集域：ad9226_driver + FIFO 写端；50 MHz 控制域：FIFO 读端 + uart_ctrl + uart_tx；跨域接口：异步 FIFO + Toggle 同步器）'),
  FC('图 3-1  双时钟域划分示意图'),
  P('65 MHz 采集域由 MMCM 输出的 clk_65m 驱动，负责 ADC 采样驱动模块和 FIFO 写端逻辑。该时钟域的工作频率与 ADC 采样时钟完全一致，保证每个采样点在时钟上升沿稳定锁存，不存在建立时间或保持时间违例。'),
  P('50 MHz 控制域由板载晶振输入的 sys_clk（50 MHz）驱动，负责 FIFO 读端排空逻辑、UART 封包控制器（uart_ctrl）和 UART 串行发送器（uart_tx）。50 MHz 时钟频率稳定，布线资源充裕，适合承担相对低速的数据回传和协议控制任务。'),
  P('两个时钟域之间完全异步，不共享时钟源，因此所有跨时钟域信号均需经过专用的同步机制处理。在 FPGA 设计中，直接将一个时钟域的信号赋值给另一个时钟域的逻辑，会被 Vivado 识别为跨时钟域路径并报告关键警告（CDC violation），在实际电路中可能引发亚稳态故障。本系统针对不同类型的跨域信号分别采用了异步 FIFO（多比特数据）和 Toggle 同步器（单比特事件），完整覆盖了系统中所有的跨时钟域路径。')
);

C.push(H3('3.1.2  MMCM 配置与时钟分发'));
C.push(
  P('系统采用 Vivado Clocking Wizard IP 核配置片内 MMCM（Mixed-Mode Clock Manager），以 50 MHz 板载晶振为参考输入，合成 65 MHz 采样时钟。MMCM 的基本工作原理如图 3-2 所示，由相位频率检测器（PFD）、电荷泵（CP）、压控振荡器（VCO）和多路分频器（DIVCLK）组成闭环相锁系统，通过不断调整 VCO 频率使输出与参考时钟保持相位锁定。'),
  FB('MMCM 内部结构示意图（参考输入 → PFD → 电荷泵 → 环路滤波器 → VCO → 分频器 → BUFG → clk_65m 输出）'),
  FC('图 3-2  MMCM 内部结构示意图'),
  P('MMCM 配置参数中，输入频率设置为 50.000 MHz，CLKOUT1 请求输出频率设置为 65.000 MHz。MMCM 内部通过调整 VCO 分频比（M/D 参数）自动计算最优配置，实际输出频率误差通常在 0.1 ppm 量级，远优于一般串口通信对时钟精度 3% 的要求。'),
  P('MMCM 输出的 locked 信号是系统复位管理的关键控制信号。当 PLL 完成锁相、输出时钟达到稳定状态（通常需要数微秒至数十微秒）后，locked 信号拉高。系统设计中，所有内部状态机的异步复位均以 !locked 为条件——在 locked 为低（PLL 尚未锁定或正在锁定）时，所有状态机保持复位状态，不执行任何有效操作，从而避免在时钟不稳定期间产生错误数据或错误状态跳转。'),
  P('65 MHz 时钟输出经片内 BUFG（全局时钟缓冲器）分发，通过全局时钟网络送达 ADC 采样驱动模块和 FIFO 写端。全局时钟网络的时钟偏斜（Skew）在整个芯片内部通常小于 200 ps，保证了所有接收 65 MHz 时钟的触发器具有一致的有效采样窗口。与此同时，FPGA 的 ad_clk 输出引脚经 OBUF（输出缓冲器）驱动外部 AD9226 芯片的采样时钟输入端，其频率与片内采样逻辑所用时钟完全一致，保证了外部 ADC 输出数据与 FPGA 锁存时序的严格对齐。')
);

C.push(H2('3.2  跨时钟域同步设计'));
C.push(H3('3.2.1  亚稳态产生机制与影响'));
C.push(
  P('亚稳态（Metastability）是数字时序电路中与时钟相关的特殊故障模式，是跨时钟域设计必须重点防范的核心问题。理解亚稳态的产生机制，是正确选择 CDC 同步方案的前提。'),
  P('标准 D 型触发器的基本工作条件是：在时钟上升沿到来之前的一段时间内（建立时间 T_su），输入 D 端数据必须保持稳定；在时钟上升沿之后的一段时间内（保持时间 T_h），D 端数据同样不得改变。满足这两个条件时，触发器可在规定的延迟（传播延迟 T_co）内将 D 端数据稳定地输出至 Q 端。'),
  P('当一个来自异步时钟域的信号恰好在目标触发器的建立时间或保持时间窗口内发生跳变时，触发器内部的反馈双稳态电路无法在规定时间内做出确定的 0 或 1 判决，其输出端 Q 将进入电压不确定的中间状态，并在某个统计意义上的时间后随机收敛至 0 或 1。这段不确定的持续时间称为亚稳态解析时间（Resolution Time）。若解析时间超过了下一级逻辑所要求的建立时间窗口，亚稳态将沿逻辑电路传播，可能导致系统功能错误，表现为数据乱码、状态机跳转异常甚至系统崩溃。'),
  P('工程实践中降低亚稳态故障率的基本方法是引入多级同步触发器（通常为两级）。每经过一级同步触发器，亚稳态被后续触发器采样到的概率按指数规律下降。对于典型 Artix-7 器件，经过两级同步后，在 50 MHz 频率下每秒发生亚稳态故障的概率可以降至远低于系统其他故障率的水平，满足工程可靠性要求。然而，两级触发器同步仅适用于单比特信号；对于多比特总线，各比特的亚稳态解析时间不同，简单的两级同步无法保证多比特数据在接收端被同时采样到正确值，必须使用异步 FIFO 等专用结构。')
);

C.push(H3('3.2.2  Toggle 同步器设计与工作原理'));
C.push(
  P('本系统需要在两个时钟域之间传递两个单比特事件信号：FIFO 填满通知（fill_done）由 65 MHz 域发往 50 MHz 域，FIFO 排空完成通知（drain_done）由 50 MHz 域发往 65 MHz 域。对于单比特事件信号，常见的跨域方案有脉冲同步（Pulse Synchronizer）和 Toggle 同步器两种，本系统选择后者。'),
  P('脉冲同步方案的工作方式是：发送域在事件发生时产生一个单时钟周期的高脉冲，接收域通过两级触发器捕获该脉冲。脉冲同步的缺点在于：若发送域时钟频率远高于接收域（如 65 MHz 发送、50 MHz 接收），单周期脉冲持续时间约 15.38 ns，而 50 MHz 接收域的采样间隔为 20 ns，接收端可能在脉冲结束后才采样，导致脉冲漏采。'),
  P('Toggle 同步器克服了脉冲漏采的缺点，其工作原理如图 3-3 所示。发送域在每次事件发生时将一个"Toggle"寄存器的电平翻转（从 0 变 1 或从 1 变 0），而不是产生脉冲。由于电平翻转后会持续保持新状态，直至下次事件发生，接收域有足够的时间通过多个时钟周期来采样这个稳定电平，彻底消除了漏采风险。接收域通过两级 D 触发器同步后，对相邻两个采样值取异或运算，检测到电平翻转（异或结果为 1）时视为接收到一次事件通知。'),
  FB('Toggle 同步器工作原理示意图（发送域翻转寄存器 → 两级 D 触发器同步 → 接收域异或检边沿 → 事件脉冲输出）'),
  FC('图 3-3  Toggle 同步器工作原理示意图'),
  P('在本系统中，fill_done_toggle 寄存器由写端状态机在 FIFO 写满时在 65 MHz 域翻转，经过两级 50 MHz 触发器同步后，在 50 MHz 域产生一个单周期事件脉冲，激活读端排空逻辑。drain_done_toggle 由读端逻辑在 FIFO 读空时在 50 MHz 域翻转，经过两级 65 MHz 触发器同步后，在 65 MHz 域产生事件脉冲，通知写端可以重启下一轮突发采集。两路 Toggle 同步器构成了写端与读端之间协调工作的"握手"机制。')
);

C.push(H3('3.2.3  异步 FIFO 原理与 IP 核配置'));
C.push(
  P('12 位 ADC 样本数据是多比特连续流，必须通过异步 FIFO 进行跨时钟域传递。异步 FIFO 的内部结构如图 3-4 所示，底层为双端口 SRAM（在 FPGA 中由 Block RAM 实现），写端（65 MHz）和读端（50 MHz）各自维护独立的指针，互不干扰。'),
  FB('异步 FIFO 内部结构框图（双端口 Block RAM + 写指针二进制→格雷码转换→两级触发器同步→满判断；读指针同理→空判断）'),
  FC('图 3-4  异步 FIFO 内部结构框图'),
  P('异步 FIFO 设计的核心挑战在于满/空状态的安全判断。判满需要在写端将写指针与读指针进行比较，但读指针来自 50 MHz 域，必须先同步到 65 MHz 域；判空同理。若直接传递二进制指针，当指针发生多比特同时跳变时（如 0111→1000，4 个比特同时翻转），接收端在亚稳态解析过程中可能采集到中间值（如 1010），导致满/空误判，进而引发上溢（overflow）或下溢（underflow）故障。'),
  P('解决方案是使用格雷码（Gray Code）指针。格雷码是一种特殊编码，相邻码字之间仅有 1 位发生变化（例如 0011→0010 只有最低位翻转）。将二进制指针通过格雷码转换函数映射后跨域传输，即使在亚稳态解析过程中某一位产生错误，最多引入 ±1 的计数误差，不会出现多位同时翻转造成的大范围指针跳变。格雷码指针在接收域经两级触发器同步后，用于满/空状态的比较判断，可以安全可靠地完成异步 FIFO 的流控。'),
  P('本系统使用 Vivado FIFO Generator IP 核，配置为独立双时钟（Independent Clocks）Block RAM 模式，写时钟 65 MHz，读时钟 50 MHz，深度 4096，数据宽度 12 位。FIFO Generator 内部已完整实现格雷码指针生成、跨域同步和满/空判断逻辑，用户仅需关注 fifo_full（写侧防溢出）和 fifo_empty（读侧空判断）两个状态信号，无需手动实现指针同步细节，大幅降低了设计复杂度并提高了可靠性。'),
  P('FIFO 深度 4096 的选取依据如下：4096 点在 65 MHz 时钟下对应约 63 µs 的采集窗口，足以覆盖多种实验信号的若干完整周期（如 10 MHz 信号可捕获约 630 个完整周期），同时 4096 × 12 bit ÷ 8 = 6144 Byte，在 Artix-7 器件上需占用约 1.5 个 36 Kb Block RAM Tile，存储开销合理。')
);

C.push(H2('3.3  突发采集状态机设计'));
C.push(H3('3.3.1  带宽失配分析与解决思路'));
C.push(
  P('在开始状态机设计之前，首先对系统中存在的带宽失配问题进行详细的定量分析。ADC 的原始数据率为：'),
  FM('R_ADC = 65 MSPS × 12 bit = 780 Mbit/s = 97.5 MB/s'),
  P('UART 接口以 115200 baud 运行，采用 8N1 格式（10 bit/Byte），有效数据吞吐为：'),
  FM('R_UART = 115200 ÷ 10 × 8 bit/s = 92160 bit/s ≈ 0.092 Mbit/s'),
  P('两者之比约为：'),
  FM('R_ADC / R_UART = 780 / 0.092 ≈ 8478 倍'),
  P('这意味着 UART 的传输能力仅为 ADC 数据产生速率的万分之一，不可能实现实时连续传输。必须设计一种缓冲机制，将高速数据与低速传输在时间轴上解耦。'),
  P('本系统采用"极速快门 + 死区回传"的设计思想：在极短的时间窗口（约 63 µs）内，以 65 MHz 全速将 4096 个样本写入 FIFO（极速快门阶段），完全不受 UART 速率约束；随后在约 1.067 s 的较长时间段内，以 UART 速率将 FIFO 中的全部数据逐一回传（死区回传阶段）。两个阶段严格交替，写端不在回传期间写入新数据，读端不在采集期间读取数据，通过 Toggle 同步器协调两端的工作节拍。这种方式的优点是实现简单、状态清晰，缺点是存在约 1.07 s 的回传死区，期间无法采集新数据。')
);

C.push(H3('3.3.2  写端突发状态机'));
C.push(
  P('写端状态机运行于 65 MHz 时钟域，负责控制 FIFO 写入过程，其状态转移图如图 3-5 所示。'),
  FB('写端突发状态机状态转移图（WR_FILL：fifo_wr_en=1，fifo_full时→翻转fill_done_toggle→转WR_WAIT_DRAIN；WR_WAIT_DRAIN：fifo_wr_en=0，drain_done检测到翻转→转WR_FILL）'),
  FC('图 3-5  写端突发状态机状态转移图'),
  P('状态机包含两个状态，系统上电复位后，待 MMCM locked 信号拉高，状态机进入 WR_FILL（填充态）。'),
  P('在 WR_FILL 状态下，FIFO 写使能信号（fifo_wr_en）在三个条件同时满足时保持有效：PLL 已锁定（locked = 1）、当前处于填充状态、且 FIFO 未满（fifo_full = 0）。三个条件的"与"逻辑由组合逻辑直接实现（assign fifo_wr_en = locked && wr_state_fill && !fifo_full），这意味着一旦 FIFO 满标志拉高，写使能在同一时钟周期内立即被撤销，没有任何延迟，从根本上杜绝了写溢出的可能。当 fifo_full 拉高时，写端翻转 fill_done_toggle 寄存器，并将状态切换至 WR_WAIT_DRAIN（等待排空态）。'),
  P('在 WR_WAIT_DRAIN 状态下，fifo_wr_en 保持低电平，写端不进行任何写入操作，仅等待来自 50 MHz 域的排空完成信号。经 Toggle 同步器同步到 65 MHz 域的 drain_done 边沿检测信号一旦出现，状态机立即跳回 WR_FILL 状态，开始下一轮突发采集。'),
  P('单轮填充时间为：'),
  FM('T_burst = 4096 ÷ 65 MHz ≈ 63.02 µs'),
  P('在这 63.02 µs 内，FPGA 以 65 MHz 时钟逐周期写入 ADC 数据，不存在任何暂停或等待。整个过程由硬件状态机控制，时序确定性强，无软件调度抖动。')
);

C.push(H3('3.3.3  读端排空控制逻辑'));
C.push(
  P('读端排空逻辑运行于 50 MHz 时钟域，与写端状态机通过 Toggle 同步器构成完整的写满/读空闭环，交互时序如图 3-6 所示。'),
  FB('写端与读端交互时序图（fill_done_toggle 翻转 → 两级同步延迟 → 读端激活 rd_drain_active → FIFO 逐点读出 → fifo_empty 拉高 → drain_done_toggle 翻转 → 两级同步延迟 → 写端激活 WR_FILL）'),
  FC('图 3-6  写端与读端交互时序图'),
  P('读端排空逻辑的工作流程如下：通过两级触发器同步检测 fill_done_toggle 的边沿，一旦检测到翻转（表明写端已将 FIFO 填满），激活排空使能标志 rd_drain_active。在 rd_drain_active 有效且 FIFO 非空（!fifo_empty）的条件下，FIFO 读使能 fifo_rd_en 保持有效，每个 50 MHz 时钟周期从 FIFO 读出一个 12 位样本，送至 UART 封包控制器进行封包发送。当 FIFO 空标志 fifo_empty 拉高时，清除 rd_drain_active，同时翻转 drain_done_toggle 寄存器，经过两级 65 MHz 触发器同步后，通知写端可以重启新一轮突发采集。'),
  P('该闭环的关键设计点在于：FIFO 的读出速率受 50 MHz 时钟驱动，但受限于 UART 发送速率。封包控制器在发送每个字节时需要通过握手等待 uart_tx 完成发送，实际 FIFO 读出间隔约为 3 × 86.8 µs ≈ 260 µs，远大于 FIFO 读时序要求的最小读周期，因此不存在读端超速导致的读空风险。整个闭环在设计上天然具备自调节特性：FIFO 永远在"写满后读空"一个完整批次，不会出现部分数据未读就被覆盖的情况。')
);

C.push(H2('3.4  UART 封包协议设计'));
C.push(H3('3.4.1  三字节帧结构定义'));
C.push(
  P('AD9226 输出 12 位数字样本，UART 物理层每次传输 8 位数据。因此，每个 ADC 样本需要拆分为至少 2 字节才能传输，加上同步所需的帧头字节，共设计为 3 字节帧格式，如表 3-1 所示。'),
  TC('表 3-1  三字节帧结构定义'),
  mkTable(['字节位置','字段名称','内容定义','合法范围'],
    [['Byte 0','帧头','固定常量 0x55','0x55'],
     ['Byte 1','高半字节','高 4 位补零：{4\'b0000, D[11:8]}','0x00 ~ 0x0F'],
     ['Byte 2','低字节','样本低 8 位：D[7:0]','0x00 ~ 0xFF']],
    [1500,2000,3500,2072]),
  P('上位机按以下公式从接收到的两个有效字节重构 12 位 ADC 码值：'),
  FM('ADC_code = (Byte1 & 0x0F) × 256 + Byte2'),
  P('高字节将 D[11:8] 的高 4 位补零的设计有两个工程价值：第一，使高字节的合法范围限定在 0x00 至 0x0F，与帧头 0x55 完全不重叠，便于上位机通过范围检查辅助判断帧对齐是否正确；第二，若高字节接收到的值超出 0x0F（如因误码接收到 0x55），上位机可立即判断帧偏移，回到帧头搜索状态重新同步，而不会误认为是一个正常的高半字节。')
);

C.push(H3('3.4.2  0x55 帧头选取的工程依据'));
C.push(
  P('帧头字节 0x55 的选取基于以下考量：其二进制表示为 01010101，是高低位交替排列的特殊值，在 UART LSB First 串行输出时，线上波形呈现为等间距交替的高低脉冲序列，边沿丰富且规律性强，在串口调试器或示波器中极易辨识，便于快速判断 UART 信号链路是否正常工作。'),
  P('从帧同步鲁棒性角度看，0x55 与高字节合法范围（0x00～0x0F）之间没有重叠，与低字节全范围（0x00～0xFF）虽有交集，但在完整三字节帧结构中，0x55 仅出现在 Byte 0 位置，Byte 1 通过范围约束（0x00～0x0F）可以区分是否真正的帧头位置，从而实现任意位置的帧重同步（Self-synchronizing）。上位机只要从任意字节开始扫描，找到 0x55 后验证下一字节是否在合法范围内，即可确认帧边界，无需额外的位同步或帧计数器。')
);

C.push(H3('3.4.3  UART 封包控制状态机'));
C.push(
  P('UART 封包控制模块（uart_ctrl）运行于 50 MHz 时钟域，负责从 FIFO 中读出样本并依序发送三字节帧。状态机共设计 12 个状态（包含操作状态和等待状态），其工作流程如图 3-7 所示。'),
  FB('UART 封包控制状态机流程图（ST_IDLE → ST_RD_PULSE → ST_RD_WAIT → 锁存样本 → ST_SEND_HEAD → ST_WAIT_HEAD1 → ST_WAIT_HEAD0 → ST_SEND_HIGH → ST_WAIT_HIGH1 → ST_WAIT_HIGH0 → ST_SEND_LOW → ST_WAIT_LOW1 → ST_WAIT_LOW0 → 回 ST_IDLE）'),
  FC('图 3-7  UART 封包控制状态机流程图'),
  P('状态机的执行流程如下：在 ST_IDLE 状态等待排空逻辑激活（rd_drain_active = 1）且 FIFO 非空；进入 ST_RD_PULSE 状态拉高 FIFO 读使能一个时钟周期；进入 ST_RD_WAIT 状态等待一个时钟周期，让 FIFO 输出数据稳定（FIFO Block RAM 读延迟 1 拍）；读出数据稳定后将 12 位样本锁存至内部寄存器 sample_data，随即进入帧头发送序列。'),
  P('每个字节的发送采用双步握手机制：状态机先拉高 tx_en 并送出待发字节（SEND 状态），等待底层 uart_tx 的 tx_busy 信号从低变高（表明字节已被 uart_tx 接收），进入 WAIT1 状态；再等待 tx_busy 从高变低（表明字节物理发送完毕，串行线路空闲），进入 WAIT0 状态；最终跳转至下一字节的 SEND 状态。三个字节依次经历上述握手流程，确保帧头、高字节、低字节按顺序可靠发送，不存在字节丢失或覆盖。'),
  P('发送完低字节并完成握手后，状态机返回 ST_IDLE，等待下一个样本。整个 12 状态的设计逻辑清晰，每个状态的职责单一，便于仿真验证和后续维护。')
);

C.push(H2('3.5  UART 底层发送模块设计'));
C.push(
  P('uart_tx 模块实现标准的 UART 8N1 串行发送功能，运行于 50 MHz 时钟域。8N1 帧格式由 1 位起始位（低电平）、8 位数据位（LSB First，低位先发）、1 位停止位（高电平）共 10 位组成，帧格式如图 3-8 所示。'),
  FB('UART 8N1 帧时序图（空闲高电平 → 起始位低 → D0→D1→...→D7 → 停止位高 → 空闲；各位宽度标注为 T_bit = 1/f_baud）'),
  FC('图 3-8  UART 8N1 帧时序图'),
  P('波特率由分频计数器控制，计数器从 0 计至 BAUD_CNT_MAX 后清零并移位输出一位。分频参数计算如下：'),
  FM('BAUD_CNT_MAX = 50 MHz ÷ 115200 baud − 1 = 433.03 ≈ 433'),
  P('实际波特率为：'),
  FM('f_baud = 50 MHz ÷ (433 + 1) = 115207 bit/s'),
  P('误差约为 0.006%，满足 UART 通信对时钟精度的要求（UART 协议允许误差通常 < 2%）。单字节完整发送时间为：'),
  FM('t_byte = 10 bit ÷ 115207 bit/s ≈ 86.8 µs'),
  P('模块内部使用 bit_cnt（0～9）记录当前发送的位序号：bit_cnt = 0 时输出起始位，bit_cnt = 1～8 时依次输出 D0～D7（移位寄存器逐位输出），bit_cnt = 9 时输出停止位，随后拉低 tx_busy（忙标志），表示发送完成。uart_ctrl 通过检测 tx_busy 的高→低跳变来判断字节发送完毕，进入下一字节的发送流程。'),
  P('LSB First 的位序意味着在波形中最先出现的数据位是字节的最低有效位（D0），与人类书写二进制的习惯（高位在左）相反。以帧头 0x55 = 01010101 为例，时间轴上的波形依次为：起始位（0）、D0=1、D1=0、D2=1、D3=0、D4=1、D5=0、D6=1、D7=0、停止位（1），形成等间距高低交替的方波特征，在示波器或逻辑分析仪中极易辨识。'),
  PB()
);

// ─── 写入文件（前半部分）─────────────────────
module.exports = { C, Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, BorderStyle, WidthType, ShadingType,
  VerticalAlign, PageNumber, Header, Footer, PageBreak,
  BF, HF, BSZ, H1SZ, H2SZ, H3SZ, MARGIN, PW, PH, CW, BSP,
  tf, P, FM, FC, FB, TC, H1, H2, H3, PB, EL, mkTable };
