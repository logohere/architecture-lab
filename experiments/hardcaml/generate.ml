open Hardcaml

let () =
  let bits =
    match Sys.argv with
    | [| _; "4" |] -> 4
    | [| _; "32" |] -> 32
    | _ -> failwith "usage: generate.exe {4|32}"
  in
  let open Signal in
  let opcode = input "opcode" 2 in
  let lhs = input "lhs" bits in
  let rhs = input "rhs" bits in
  let literal = input "literal" bits in
  let result =
    mux opcode
      [ literal; lhs +: rhs; uresize (lhs *: rhs) bits; zero bits ]
  in
  let circuit =
    Circuit.create_exn ~name:"arithmetic_leaf" [ output "value" result ]
  in
  Rtl.print Verilog circuit
