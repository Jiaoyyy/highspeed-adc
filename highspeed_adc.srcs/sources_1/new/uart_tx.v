`timescale 1ns / 1ps

module uart_tx(
    input  wire       sys_clk,
    input  wire       rst_n,
    input  wire [7:0] tx_data,
    input  wire       tx_en,

    output reg        tx_pin,
    output wire       tx_busy
);

    parameter BAUD_CNT_MAX = 16'd433;

    reg [15:0] baud_cnt;
    reg [3:0]  bit_cnt;
    reg [7:0]  tx_data_reg;
    reg        busy_flag;

    assign tx_busy = busy_flag;

    always @(posedge sys_clk or negedge rst_n) begin
        if (!rst_n) begin
            tx_pin      <= 1'b1;
            baud_cnt    <= 16'd0;
            bit_cnt     <= 4'd0;
            tx_data_reg <= 8'd0;
            busy_flag   <= 1'b0;
        end else if (!busy_flag) begin
            tx_pin <= 1'b1;

            if (tx_en) begin
                busy_flag   <= 1'b1;
                tx_data_reg <= tx_data;
                baud_cnt    <= 16'd0;
                bit_cnt     <= 4'd0;
                tx_pin      <= 1'b0;
            end
        end else begin
            if (baud_cnt < BAUD_CNT_MAX) begin
                baud_cnt <= baud_cnt + 1'b1;
            end else begin
                baud_cnt <= 16'd0;

                case (bit_cnt)
                    4'd0: tx_pin <= tx_data_reg[0];
                    4'd1: tx_pin <= tx_data_reg[1];
                    4'd2: tx_pin <= tx_data_reg[2];
                    4'd3: tx_pin <= tx_data_reg[3];
                    4'd4: tx_pin <= tx_data_reg[4];
                    4'd5: tx_pin <= tx_data_reg[5];
                    4'd6: tx_pin <= tx_data_reg[6];
                    4'd7: tx_pin <= tx_data_reg[7];
                    4'd8: tx_pin <= 1'b1;
                    4'd9: begin
                        tx_pin    <= 1'b1;
                        busy_flag <= 1'b0;
                    end
                    default: begin
                        tx_pin    <= 1'b1;
                        busy_flag <= 1'b0;
                    end
                endcase

                bit_cnt <= bit_cnt + 1'b1;
            end
        end
    end

endmodule
