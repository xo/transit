`timescale 1ns/1ps
// <- keyword.directive
//         ^ number
`define WIDTH 8
// <- keyword.directive
//      ^ constant.macro

// A counter with a reset.
// <- comment
module counter #(parameter int W = `WIDTH) (
// <- keyword
//     ^ module
//               ^ keyword.modifier
//                         ^ type.builtin
//                             ^ variable
//                                 ^ constant.macro
  input  logic         clk,
  // <- keyword.modifier
  //     ^ type.builtin
  input  wire          rst_n,
  output reg [W-1:0]   q
  //            ^ number
);
  typedef logic [7:0] byte_t;
  // <- keyword.type
  //                  ^ type

  always_ff @(posedge clk or negedge rst_n) begin : count
  // <- keyword
  //        ^ operator
  //          ^ keyword.modifier
  //                                                ^ label
    if (!rst_n)
    // <- keyword.conditional
      q <= '0;
      //   ^ number
    else
      q <= q + 4'b0001;
      //       ^ number
  end : count
  //    ^ label

  initial begin
    #10 $display("q = %d\n", q);
    // <- operator
    //  ^ function.builtin
    //           ^ string
    //                  ^ string.escape
  end
endmodule : counter
// <- keyword
//          ^ label

module top;
  counter #(.W(4)) u0 (.clk(clk), .rst_n(rst_n), .q());
  // <- module
  //         ^ property
  //                    ^ property
  counter u1(.*);
  // <- module
  //      ^ function.call
endmodule

class Packet extends Base;
// <- keyword.type
//    ^ type
//                   ^ type
  rand bit [7:0] data;
  // <- keyword.modifier
  //   ^ type.builtin
  function automatic byte_t sum(input int n);
  // <- keyword.function
  //                 ^ type
  //                        ^ function
    for (int i = 0; i < n; i++) sum += data;
    // <- keyword.repeat
    return this.data;
    // <- keyword.return
    //     ^ variable.builtin
    //          ^ property
  endfunction
  task run();
  //   ^ function
    fork
    // <- keyword.coroutine
    join_none
  endtask
endclass
