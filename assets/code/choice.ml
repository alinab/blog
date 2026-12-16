open Effect
open Effect.Deep

(*
type _ Effect.t += Fail: int list -> int list Effect.t
type _ Effect.t += Succeed: int list -> int list Effect.t

let run_first comp =
  match comp () with
  | acc -> Some acc
  | effect (Succeed l), _ -> Some l
  | effect (Fail _), _ -> None

let rec meet_sum n sum acc l =
  match l with
  | [] -> if sum = n then perform (Succeed (List.rev acc))
          else perform (Fail [])
  | x :: xs ->
      let taken =
        if sum + x <= n
        then run_first (fun () -> meet_sum n (sum + x) (x :: acc) xs)
        else None
      in
      (match taken with
       | Some solution -> solution
       | None -> meet_sum n sum acc xs)

let () =
  let input_list = [5; 20 ; 35 ; 1 ; 0; 22; 8; 15; 45; 73; 90; 64] in
  match (run_first (fun () -> meet_sum 100 0 [] input_list)) with
  | None -> print_endline "No solution found"
  | Some answer -> List.iter (Printf.printf "%d ") answer
*)

type _ Effect.t += Succeed : int list -> unit Effect.t
let rec meet_sum n sum acc l : unit =
  match l with
  | [] -> if sum = n then perform (Succeed (List.rev acc))
  | x :: xs ->
      if sum + x <= n then meet_sum n (sum + x) (x :: acc) xs;
      meet_sum n sum acc xs

let run_first (comp : unit -> unit) : int list option =
  match comp () with
  | () -> None
  | effect (Succeed s), _ -> Some s

let run_all comp : int list list =
  let acc = ref [] in
  match comp () with
  | () -> List.rev !acc
  | effect (Succeed s), k -> acc := s :: !acc; continue k ()

let () =
  let input_list = [5; 20; 35; 1; 0; 22; 8; 15; 45; 73; 90; 64] in
  match run_first (fun () -> meet_sum 100 0 [] input_list) with
  | None -> print_endline "No solution found"
  | Some answer -> List.iter (Printf.printf "%d ") answer;
  print_endline "";
  let all_solns = run_all (fun () -> meet_sum 100 0 [] input_list) in
  List.iter (fun x -> print_endline ""; List.iter (Printf.printf "%d ") x)
  all_solns 
