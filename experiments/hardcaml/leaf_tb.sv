`timescale 1ns/1ps
module leaf_tb;
    parameter WIDTH = 32;
    reg [1:0] opcode;
    reg [WIDTH-1:0] lhs, rhs, literal;
    wire [WIDTH-1:0] value;
    arithmetic_leaf dut (.opcode(opcode), .lhs(lhs), .rhs(rhs),
                         .literal(literal), .value(value));
    reg [WIDTH-1:0] expected;
    integer fd, count, i;
    string vectors;
    initial begin
        if (!$value$plusargs("vectors=%s", vectors)) $fatal(1, "missing vectors");
        fd = $fopen(vectors, "r");
        if (fd == 0 || $fscanf(fd, "%d", count) != 1 || count < 1)
            $fatal(1, "invalid vector count");
        for (i = 0; i < count; i = i + 1) begin
            if ($fscanf(fd, "%d %h %h %h %h", opcode, lhs, rhs, literal, expected) != 5)
                $fatal(1, "invalid vector");
            #1;
            if (value !== expected) $fatal(1, "arithmetic mismatch at vector %0d", i);
        end
        $fclose(fd);
        $display("PASS width=%0d vectors=%0d", WIDTH, count);
        $finish;
    end
endmodule
