`timescale 1ns / 1ps  // 1ns / 1ps 精度

module tb_top_sine();

    // 1. 定义给工厂输入的“虚拟信号”
    reg         sys_clk;
    reg         rst_n;
    reg  [11:0] ad_data;

    // 2. 定义从工厂输出的“观察信号”
    wire        ad_clk;
    wire        uart_tx_pin;

    // ============================================
    // 【魔法新增！】定义一个“虚拟内存”，用来存正弦波数据
    // N = 1024，每个点是 12位的。
    // 数组范围 [0:1023] 代表 1024个位置。
    // ============================================
    reg  [11:0] sine_mem [0:1023]; 
    integer   i; // 用来数节拍的整数计数器

    // 3. 把你的工厂搬进来连上线
    top u_top(
        .sys_clk      (sys_clk),
        .rst_n        (rst_n),
        .ad_data  (ad_data), // 这个就是我们待会儿喂正弦波数据的入口
        .ad_clk       (ad_clk),
        .uart_tx_pin  (uart_tx_pin)
    );

    // 4. 产生 50MHz 系统时钟 (周期 20ns)
    initial begin
        sys_clk = 1'b0;
        forever #10 sys_clk = ~sys_clk; 
    end

    // ============================================
    // 【魔法大招！】5. 虚拟操作：加载数据并开机
    // ============================================
    initial begin
        // 一、开机前，先把 TXT 文件里的数据全部加载到虚拟内存里
        $readmemh("D:/vivado/highspeed_adc/highspeed_adc.sim/sim_1/sine_wave.txt", sine_mem); // readmemh 代表读 HEX 数据

        // 二、按住复位
        rst_n = 1'b0;
        ad_data = 12'd0;
        i = 0; // 计数器清零
        
        // 三、等 100ns，松开复位
        #100;
        rst_n = 1'b1; 
    end

    // ============================================
    // 【魔法逻辑！】6. 模拟 AD9226 喂假数据
    // 每次 ad_clk 下降沿的时候，把 sine_mem 数组里的点，按顺序喂给 ad_data。
    // 数据就会像流水一样，形成一个正弦波！
    // ============================================
    always @(negedge ad_clk) begin
        if (rst_n) begin
            ad_data <= sine_mem[i]; // 把 sine_mem[0], sine_mem[1]...依次喂给 ad_data
            if (i < 1023) begin
                i <= i + 1'b1; // 喂完这一个，准备喂下一个
            end else begin
                i <= 0;        // 1024个全喂完了，从头再来（这就叫：完整的正弦波形图）！
            end
        end
    end

endmodule