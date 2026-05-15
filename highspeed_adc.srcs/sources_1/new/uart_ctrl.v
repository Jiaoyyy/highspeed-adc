`timescale 1ns / 1ps

module uart_ctrl(
    input  wire        sys_clk,
    input  wire        rst_n,

    input  wire        fifo_empty,
    input  wire [11:0] fifo_read_data,
    output reg         fifo_rd_en,

    input  wire        tx_busy,
    output reg  [7:0]  tx_data,
    output reg         tx_en
);

    localparam ST_IDLE       = 4'd0;
    localparam ST_RD_PULSE   = 4'd1;
    localparam ST_RD_WAIT    = 4'd2;
    localparam ST_SEND_HEAD  = 4'd3;
    localparam ST_WAIT_HEAD1 = 4'd4;
    localparam ST_WAIT_HEAD0 = 4'd5;
    localparam ST_SEND_HIGH  = 4'd6;
    localparam ST_WAIT_HIGH1 = 4'd7;
    localparam ST_WAIT_HIGH0 = 4'd8;
    localparam ST_SEND_LOW   = 4'd9;
    localparam ST_WAIT_LOW1  = 4'd10;
    localparam ST_WAIT_LOW0  = 4'd11;

    reg [3:0]  state;
    reg [11:0] sample_data;

    always @(posedge sys_clk or negedge rst_n) begin
        if (!rst_n) begin
            state       <= ST_IDLE;
            sample_data <= 12'd0;
            fifo_rd_en  <= 1'b0;
            tx_data     <= 8'd0;
            tx_en       <= 1'b0;
        end else begin
            fifo_rd_en <= 1'b0;
            tx_en      <= 1'b0;

            case (state)
                ST_IDLE: begin
                    if (!fifo_empty && !tx_busy) begin
                        fifo_rd_en <= 1'b1;
                        state      <= ST_RD_PULSE;
                    end
                end

                ST_RD_PULSE: begin
                    state <= ST_RD_WAIT;
                end

                ST_RD_WAIT: begin
                    sample_data <= fifo_read_data;
                    state       <= ST_SEND_HEAD;
                end

                ST_SEND_HEAD: begin
                    tx_data <= 8'h55;
                    tx_en   <= 1'b1;
                    state   <= ST_WAIT_HEAD1;
                end

                ST_WAIT_HEAD1: begin
                    if (tx_busy)
                        state <= ST_WAIT_HEAD0;
                end

                ST_WAIT_HEAD0: begin
                    if (!tx_busy)
                        state <= ST_SEND_HIGH;
                end

                ST_SEND_HIGH: begin
                    tx_data <= {4'd0, sample_data[11:8]};
                    tx_en   <= 1'b1;
                    state   <= ST_WAIT_HIGH1;
                end

                ST_WAIT_HIGH1: begin
                    if (tx_busy)
                        state <= ST_WAIT_HIGH0;
                end

                ST_WAIT_HIGH0: begin
                    if (!tx_busy)
                        state <= ST_SEND_LOW;
                end

                ST_SEND_LOW: begin
                    tx_data <= sample_data[7:0];
                    tx_en   <= 1'b1;
                    state   <= ST_WAIT_LOW1;
                end

                ST_WAIT_LOW1: begin
                    if (tx_busy)
                        state <= ST_WAIT_LOW0;
                end

                ST_WAIT_LOW0: begin
                    if (!tx_busy)
                        state <= ST_IDLE;
                end

                default: begin
                    state <= ST_IDLE;
                end
            endcase
        end
    end

endmodule
