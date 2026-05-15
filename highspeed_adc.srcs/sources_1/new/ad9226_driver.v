`timescale 1ns / 1ps
//////////////////////////////////////////////////////////////////////////////////
// Company: 
// Engineer: 
// 
// Create Date: 2026/03/01 15:33:46
// Design Name: 
// Module Name: ad9226_driver
// Project Name: 
// Target Devices: 
// Tool Versions: 
// Description: 
// 
// Dependencies: 
// 
// Revision:
// Revision 0.01 - File Created
// Additional Comments:
// 
//////////////////////////////////////////////////////////////////////////////////


module ad9226_driver(
    input  wire        clk_65m,    // 【改了！】直接接收外部传进来的 65MHz 纯净时钟
    input  wire        rst_n,      // 复位信号
    input  wire [11:0] ad_data,    // 连接到 AD9226 的 12 位数据引脚
    output wire        ad_clk,     // 输出给 AD9226 的采样时钟
    output reg  [11:0] adc_raw     // 输出给后面模块的原始数据
);

    // 1. 直接把 65MHz 时钟送给外部的 ADC 芯片
    assign ad_clk = clk_65m; 

    // 2. 在 65MHz 时钟的上升沿，极速读取 12 位数据！
    always @(posedge clk_65m or negedge rst_n) begin
        if (!rst_n)
            adc_raw <= 12'd0;
        else
            adc_raw <= ad_data; 
    end

endmodule
