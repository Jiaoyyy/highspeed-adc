module top(
    input  wire        sys_clk,      // 50 MHz input clock
    input  wire        rst_n,        // active-low reset
    input  wire [11:0] ad_data,      // ADC parallel data input
    output wire        ad_clk,       // ADC sample clock output
    output wire        uart_tx_pin   // UART TX output
);

    wire        clk_65m;
    wire        locked;

    wire [11:0] inner_adc_data;
    wire        fifo_full;
    wire        fifo_empty;
    wire [11:0] fifo_read_data;
    wire        fifo_rd_en;
    wire        fifo_wr_en;
    wire        uart_fifo_empty;
    wire        wr_rst_busy;
    wire        rd_rst_busy;

    wire [7:0]  inner_tx_data;
    wire        inner_tx_en;
    wire        inner_tx_busy;

    localparam WR_FILL       = 1'b0;
    localparam WR_WAIT_DRAIN = 1'b1;

    reg        wr_state;
    reg        fill_started;
    reg        fill_done_toggle;
    reg  [2:0] drain_done_sync;

    reg        rd_drain_active;
    reg        rd_seen_data;
    reg        drain_done_toggle;
    reg  [2:0] fill_done_sync;

    clk_wiz_0 u_pll (
        .clk_out1 (clk_65m),
        .resetn   (rst_n),
        .locked   (locked),
        .clk_in1  (sys_clk)
    );

    ad9226_driver u_ad_driver (
        .clk_65m (clk_65m),
        .rst_n   (locked),
        .ad_data (ad_data),
        .ad_clk  (ad_clk),
        .adc_raw (inner_adc_data)
    );

    always @(posedge clk_65m or negedge locked) begin
        if (!locked) begin
            wr_state          <= WR_FILL;
            fill_started      <= 1'b0;
            fill_done_toggle  <= 1'b0;
            drain_done_sync   <= 3'b000;
        end else begin
            drain_done_sync <= {drain_done_sync[1:0], drain_done_toggle};

            case (wr_state)
                WR_FILL: begin
                    if (!fifo_full)
                        fill_started <= 1'b1;

                    if (fill_started && fifo_full) begin
                        wr_state         <= WR_WAIT_DRAIN;
                        fill_started     <= 1'b0;
                        fill_done_toggle <= ~fill_done_toggle;
                    end
                end

                WR_WAIT_DRAIN: begin
                    fill_started <= 1'b0;

                    if (drain_done_sync[2] ^ drain_done_sync[1])
                        wr_state <= WR_FILL;
                end

                default: begin
                    wr_state     <= WR_FILL;
                    fill_started <= 1'b0;
                end
            endcase
        end
    end

    always @(posedge sys_clk or negedge locked) begin
        if (!locked) begin
            rd_drain_active  <= 1'b0;
            rd_seen_data     <= 1'b0;
            drain_done_toggle <= 1'b0;
            fill_done_sync   <= 3'b000;
        end else begin
            fill_done_sync <= {fill_done_sync[1:0], fill_done_toggle};

            if (fill_done_sync[2] ^ fill_done_sync[1]) begin
                rd_drain_active <= 1'b1;
                rd_seen_data    <= 1'b0;
            end else if (rd_drain_active) begin
                if (!fifo_empty)
                    rd_seen_data <= 1'b1;

                if (rd_seen_data && fifo_empty && !inner_tx_busy) begin
                    rd_drain_active   <= 1'b0;
                    rd_seen_data      <= 1'b0;
                    drain_done_toggle <= ~drain_done_toggle;
                end
            end
        end
    end

    assign fifo_wr_en      = locked && (wr_state == WR_FILL) && !fifo_full;
    assign uart_fifo_empty = fifo_empty || !rd_drain_active;

    fifo_generator_0 u_fifo (
        .rst         (~locked),

        .wr_clk      (clk_65m),
        .din         (inner_adc_data),
        .wr_en       (fifo_wr_en),

        .rd_clk      (sys_clk),
        .rd_en       (fifo_rd_en),
        .dout        (fifo_read_data),
        .full        (fifo_full),
        .empty       (fifo_empty),
        .wr_rst_busy (wr_rst_busy),
        .rd_rst_busy (rd_rst_busy)
    );

    uart_ctrl u_uart_ctrl (
        .sys_clk        (sys_clk),
        .rst_n          (locked),
        .fifo_empty     (uart_fifo_empty),
        .fifo_read_data (fifo_read_data),
        .fifo_rd_en     (fifo_rd_en),

        .tx_busy        (inner_tx_busy),
        .tx_data        (inner_tx_data),
        .tx_en          (inner_tx_en)
    );

    uart_tx u_uart_tx (
        .sys_clk (sys_clk),
        .rst_n   (locked),
        .tx_data (inner_tx_data),
        .tx_en   (inner_tx_en),
        .tx_pin  (uart_tx_pin),
        .tx_busy (inner_tx_busy)
    );

endmodule
