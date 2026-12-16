---
title: "Effects are as effects do"
date: 2026-12-17
tags: [note, effects, fpl]
katex: true
live: true
sidenotes: true
---

I have been reading up programming language literature on effects for about a
year now and still have some way to go in figuring out the details of how different languages
implement them. Programming languages with systems for managing effects have
been around for years and incorporate, in many cases, quite expressive effect
systems for improving program correctness and efficiency.  

Last week at FP Launchpad, we hosted a week-long [Winter School](https://fplaunchpad.org/winter-school-2026/) (I need to
type out my notes for it too). A blog post by the team brought the term
"effects" to the
attention of a few attendees and they ended up asking me questions on effects
and in particular, the OCaml 5 effects system. Fortunately, I had this
three-fourths-written post sitting around since October and the questions
prompted me to
finally finish it. The intent here is to start with explanations likely
familiar to most programmers and then help build a sense of what effects can do in
general along with a quick survey of the range of effect systems in real-world languages.

## What is (computational) state?

```{.python .numberLines}
def fib(n):
    if n == 0:
        return 0
    elif n == 1:
        return 1
    else:
        return fib(n - 1) + fib(n - 2)

print(fib(20))
```

The above Python program is a definition of the Fibonacci function, which
computes the `n`th number in the Fibonacci sequence, a fairly simple and
familiar mathematical sequence for most programmers. Programs in languages like
Python are sequences of commands; such programs are forms of the imperative
paradigm in programming where sequences of statements tell a computing
system to do something and, as a consequence, act on its state. A likely question
from this definition can be: for any computing system, what is state? Is the state of the entire system
referred to all the time? And when does the use of the term "effect" remain
general enough and when does it narrow down to specific instances?

The `fib` function runs on a computer which is, at its heart, a CPU (central
processing unit) connected to a set of locations that it can read from and write
to (storage or memory, with faster variants such as registers and caches closer
to the CPU). The `n` in the `fib` function lives in one such location.

When the program runs or executes, `fib(20)` is called and the value of `n`
is set to `20`. Since `fib` calls itself, the recursive calls look up the same
function definition. Each call gets its own frame on
the call stack (a region of memory that keeps track of the function calls in a
running program, one frame per call; it is a stack). Each frame has a different
(decreasing) value for `n` until the values of `fib(0)` and `fib(1)` are used to
add up the chain of values in each of the calls. So in
this case, what *is* the state? It is ***everything***: the
state of the memory (the values stored in it), the state of the CPU (the current
process it is running or is scheduled to run next), and the execution of the
program in the parts of the machine closest to the CPU (registers e.g., the
one that holds the address of the next instruction to run).

But if we were to ***consider only this program in isolation***, the state **before** it ran was:

- the program text (stored in a file on disk, which is loaded into memory when
  the program runs, or typed directly into an interpreter).
- as `def` executes, the name `fib` is bound to a function and the
last statement (on line 9) is a call that runs `fib`.
- after `fib` has completed running
(the frames on `fib`'s call stack have all been popped), the resulting value of
`fib(20)` is printed on the terminal or within the IDE that the program is running in.

To try and keep the explanation simple, let's assume that this is the only
program running on your or my computer, in which case, only one externally
visible thing changes: the terminal now shows a value that is the result of
having run `fib`. (Internally, in the course of the CPU executing the program,
memory has been allocated, call stack frames are pushed and popped, and `fib`
was bound to a name, but ***none of that is observable to us from outside***.

If `fib` were to be described using types:

```{.python .numberLines}
def fib(n: int) -> int:
    if n == 0:
        return 0
    elif n == 1:
        return 1
    else:
        return fib(n - 1) + fib(n - 2)

print(fib(20))
```

the same (typed) program tells us the type of the values that are computed:
`fib` has type `int -> int`. But the change of state caused by `print` cannot be
explained by just looking at that type (an integer goes in and an integer comes out).

For more complex programs that perform input/output, update values stored in memory
(`a = [1]; b = a`) or run with multiple threads at the same time (concurrency),
every change to the computer's state has to be accounted for. Such reasoning and
checking are done by both logic systems and tools. Program
logics[^program-logics] are formal systems that can be used to check the
correctness of entire programs. Examples such as Hoare logic[^hoare-logic] and
separation logic[^separation-logic] specify which properties of program state
(in this case, memory) should hold at various points in a running program (or
multiple programs interacting with each other). Writing tests and building a
model of a program that another piece of software can check for anomalies (model
checking)[^model-checking] are some of the tools used to reduce the chance that some state
reached when running programs causes something unexpected or untoward.

[^program-logics]: Xavier Leroy, [Program Logics lecture notes](https://xavierleroy.org/CdF/2020-2021/) (Collège de France, 2020–2021).
[^hoare-logic]: [Hoare Logic notes](https://www.cl.cam.ac.uk/archive/mjcg/HL/Notes/Notes.pdf), Michael Gordon (Cambridge).
[^separation-logic]: [Separation
    Logic](https://dl.acm.org/doi/epdf/10.1145/3211968) — a logic for reasoning
    about shared mutable data structures.
[^model-checking]: Jhala, R., & Majumdar, R. (2009). [Software Model Checking](https://dl.acm.org/doi/pdf/10.1145/1592434.1592438). *ACM Computing Surveys*, 41(4), 1–54.

Functional languages such as Haskell differ. One difference is that values
are bound to variables within a specific scope (e.g., let-bindings), and
changing a value means a new binding has to be created with this newer value.
For example, in the `let` expression below, `x` and `y` exist only in the body
of `let` and `y` contains a modified value of the one in `x`; `x` itself does
not change:

```{.haskell .numberLines}
example :: Int
example =
  let x = 5
      y = x + 1
  in y
```

Now if `fib` were to be written in Haskell:

```{.haskell .numberLines}
fib :: Int -> Int
fib 0 = 0
fib 1 = 1
fib n = fib (n - 1) + fib (n - 2)

main :: IO ()
main = print (fib 20)
```

Here the lines with `::` above each function are type signatures that capture
the types of input and output for each function. The ***types make it easier to
reason about the state***: `fib` is a function that takes in an integer and
returns another integer, and its type says it performs no input/output while it
does compute `n` recursively. `main` is a function that performs an action: it
prints the output, and its type `IO ()` implies that running it changes the
state by writing output (to the terminal or a file). Rich types in languages
such as Haskell and Idris help describe the ways in which both the values and
the state in a system can be changed via program execution.

<!--For those interested in examples of types that describe stateful resources and operations:
`IO`[^haskell-io] (Haskell), `Event`[^ocaml-event] (OCaml),
`Atomic`[^ocaml-atomic] (OCaml) and `Network.Socket`[^idris-socket] (Idris).
Constructs such as monads help manage and encapsulate changes to the state.

[^haskell-io]: [`IO`](https://hackage.haskell.org/package/base/docs/System-IO.html) — Haskell's base I/O type; any computation in `IO` can perform I/O actions.
[^ocaml-event]: [`Event`](https://ocaml.org/manual/5.5/api/Event.html) — OCaml's synchronous communication events for concurrent programming.
[^ocaml-atomic]: [`Atomic`](https://ocaml.org/manual/5.5/api/Atomic.html) — OCaml's atomic references for safe concurrent reads and writes.
[^idris-socket]: [`Network.Socket`](https://www.idris-lang.org/Idris2/network/) — Idris 2's socket interface, tracking network resources in the type.-->

## So now, what ***is*** an effect and what is an effect system?

So far, we have talked about changes that affect the state of the computer.
These changes are ***computational effects***: programs run and make
changes to the state of the computer that are quantifiable or visible. A
computational effect is described by what it does; for example, when a program:

- encounters a value outside of a specific range and then raises an exception
- reads lines from a file
- prints a set of numbers to a file it had previously read
- generates a random integer from a given seed value
- creates an atomic reference that can be safely read and updated by multiple
  threads at once
- updates a value in a reference binding

In both imperative and functional languages, type systems ensure that the
values a program produces match the output types declared (of course assuming that the
input values conform to the types the program accepts). But omitting the changes
to the state gives an incomplete picture of what a program actually can do when it
runs. To fully capture all computational effects from executing
a program, an effect system reifies what the program does to the existing state
of the system it runs on and makes it visible somewhere in the
program; for languages with type systems, effects can be added onto the type
system (a type-and-effect system) rather than leaving it to be separately
reasoned about or only hinted at.

A comparison of the `fib` program in OCaml and Haskell will help make the
following point clearer. If `fib` were to be slightly modified to bind a value
and print it, the Haskell and OCaml versions can be written as:

```{.haskell .numberLines}
fib :: Int -> IO Int
fib 0 = pure 0
fib 1 = pure 1
fib n = do 
        let a = 10 
        putStrLn (show a) 
        (+) <$> fib (n - 1) <*> fib (n - 2)

main :: IO ()
main = (fib 20) >>= print
```

```{.ocaml .numberLines}
(* The type inferred is int -> int *)
let rec fib n = 
  match n with 
  | 0 -> 0
  | 1 -> 1
  | n -> let a = 10 in 
  print_endline (string_of_int a);
  fib (n - 1) + fib (n - 2)

let () = Printf.printf "Fib of %d is:" 20 (fib 20)
```

In the OCaml code snippet, the effect of printing the value of `a` is invisible
to the type checker (the type remains `int -> int`). In Haskell, the type system
does capture that some `IO` action is being carried out within `fib` but has no
more specificity (whether a value is being read or printed or something else).
Languages with well-defined, static type systems ensure that values conform to intended types
but cannot always capture computational effects using only these same systems.

## Lineages of effect systems

Research into coming up with and building effect systems into programming
languages is a decades-old effort. Currently existing effect
systems can be, broadly, categorised into two groups, namely:

- those which track effects as part of types in a language's type system
  (Gifford & Lucassen, Talpin & Jouvelot).
- those with algebraic effect handlers (Plotkin & Pretnar, Bauer), where a
  special function called a handler intercepts effect calls (functions that ask
  for an effect to be carried out) and is responsible for (re)interpreting how they run.

The original idea in Gifford and Lucassen's effect
systems[^gifford-lucassen], and Talpin and
Jouvelot's polymorphic extension[^talpin-jouvelot] of
the same, was to extend a language's type system so that function types name
***both the value and the effect carried out during its execution***. This means
when reading a memory reference or raising an exception or performing I/O, the
effect is an extra annotation in the type signature itself and this extended
checker is called a type-and-effect system. Such a system verifies that for
every function call, the effects carried out match, or are contained within, the
effects declared in the type signature of the function.

The second lineage has its origin in Gordon Plotkin and John Power's
paper[^plotkin-power], which treats effects as algebraic operations, each
described by an effect declaration (an abstract signature). Plotkin and Matija
Pretnar later added the effect handler[^plotkin-pretnar] (a function that
actually implements what the signature specifies). An operation like `read` or
`print` is declared abstractly i.e., without
a definition of how it has to be carried out. It is the handler, a first-class
function that intercepts an effect call. After the handler function has run,
it can either resume the program that had been suspended when the effect handler
was running (or in other words, the one that would have run had the effect
call not been made) or abort it or do something else entirely.
If the same effect is run via two different handlers, the difference in their
implementations can produce two entirely different programs with the effect type
remaining the same (the basis for Bauer and Pretnar's Eff
language[^bauer-pretnar] among others).

[^gifford-lucassen]: Gifford, D. K., & Lucassen, J. M. (1986). [Integrating Functional and Imperative Programming](https://doi.org/10.1145/319838.319848). *Proceedings of the 1986 ACM Conference on LISP and Functional Programming*.
[^talpin-jouvelot]: Talpin, J.-P., & Jouvelot, P. (1992). [Polymorphic Type, Region and Effect Inference](https://doi.org/10.1017/S0956796800000393). *Journal of Functional Programming*.
[^plotkin-power]: Plotkin, G., & Power, J. (2003). [Algebraic Operations and Generic Effects](https://doi.org/10.1023/A:1023064908962). *Applied Categorical Structures*.
[^plotkin-pretnar]: Plotkin, G., & Pretnar, M. (2009). [Handlers of Algebraic Effects](https://doi.org/10.1007/978-3-642-00590-9_7). *ESOP*.
[^bauer-pretnar]: Bauer, A., & Pretnar, M. (2015). [Programming with Algebraic Effects and Handlers](https://doi.org/10.1016/j.jlamp.2014.02.001). *Journal of Logical and Algebraic Methods in Programming*.

### The flow of control within a program

Handling an effect may require execution control to jump around to the point
where the (closest) applicable handler for it is present. For this, a mechanism
is needed, so that the jump can occur while ensuring that if so programmed,
control can return to the point from which the jump occurred and the rest of the
program may run as usual.

One of the oldest control mechanisms for managing this is Scheme's `call/cc`
(call-with-current-continuation, from the Scheme reports of the 1970s and
80s), which captures **everything a program has left to do from the current
point onward** as an ordinary, callable function. Invoking that captured
continuation later can jump back into the program from literally anywhere in the
same program; that captured continuation, which is just a function, now runs
from that point. This makes continuations a very powerful feature used in
languages to implement backtracking, concurrency and coroutines etc. but the same
freedom also makes it hard to reason about locally, as any piece of code can
be resumed from or jumped to unexpectedly.

Let's look at an example to make sense of this.

<div class="center-image">
<img src="/assets/images/call-cc-example.svg" alt="(+ 1 (call/cc (lambda (k) (+ 2 (k 3))))) evaluates to 4. Three boxes stacked top to bottom: (+ 1 _), marked as captured as k; call/cc(lambda k. _); and (+ 2 (k 3)). A dashed red arrow runs from the bottom box back up to the top box, labelled: (k 3) jumps straight out, discarding (+ 2 _).">
</div>

In the code snippet above, `(+ 2 (k 3))` gets abandoned, with control jumping
straight back to `(+ 1 _)`. A trace through the code helps us understand why:

`call/cc` captures everything that has still to be executed right after it: here
`(+ 1 _)`. The `call/cc` construct passes that captured snapshot to the lambda as its
one argument (`k`). Calling `k` does **not**
return control to where it was called; it jumps back to the `call/cc` site itself and replaces that whole expression with the value given. So `(k 3)` becomes `(+ 1 3)` directly as the pending `(+ 2 _)` around it never gets a turn to run.

Danvy and Filinski's `shift`/`reset`[^danvy-filinski] (1990) added a delimiter to fix this:
`reset` marks an explicit boundary in the code with `shift` only capturing
the continuation up to that boundary, never beyond it; this makes the captured
continuation a **delimited continuation** i.e., bounded by where `reset` was
written, unlike `call/cc`.

[^danvy-filinski]: Danvy, O., & Filinski, A. (1990). [Abstracting Control](https://doi.org/10.1145/91556.91622). *Proceedings of the 1990 ACM Conference on LISP and Functional Programming*.

<div class="center-image">
<img src="/assets/images/shift-reset-example.svg" alt="(+ 1 (reset (shift k (+ 2 (k 3))))) evaluates to 6 -- the exact same code as the call/cc example, with call/cc and lambda replaced by reset and shift. Four boxes stacked top to bottom: (+ 1 _); reset(_); shift(lambda k. _); and (+ 2 (k 3)). Two notes to the side: k is just the identity here, since reset wraps nothing but shift itself; and (k 3) returns 3, same as an ordinary call -- (+ 2 3) = 5 still applies, nothing is discarded here.">
</div>

This is the *exact same code* as the call/cc example, with `call/cc` and
its lambda replaced by `reset` and `shift`, yet it evaluates to `6`, not
`4`. The difference from `call/cc` is what happens when `k` is *called*: it
returns `3` right back to its call site, exactly like an ordinary function
would, so `(+ 2 3) = 5` results. `call/cc`'s `k`, by contrast, never
returns to where it was called; invoking it jumps to a different point discarding
whatever was waiting around it (the pending `+ 2` in the previous example). That's the
distinction: `shift`/`reset` continuations are ordinary, ***composable***
functions; `call/cc`'s is a one-way escape. Looking at the `reset` box, it is
visually clear that the `shift` never jumps beyond the boundary set by `reset`.
`(+ 2 (k 3))` is computed as an ordinary function and after the entire
continuation is computed the `(+ 1)` ups the answer to `6`.

Other languages have constructs called monads which encapsulate an effect by
packaging a value as well as the effect applied to it. Monads provide fixed rules
for chaining such effectful values, so the combined outcome of chaining effects
is controlled via these rules. But rather than monads or any of these
(older) operators based on continuations, the use of algebraic effect handlers
is easier because:

- handlers admit plain Hindley-Milner typing[^hindley-milner] whereas `shift`/`reset`
need extended "answer-type"[^asai-kameyama] machinery since a `shift` operator's
type depends on the type demanded by the `reset` surrounding it.

- an effect handler's scope is delimited by the block of code defining the handler,
unlike `call/cc`'s genuinely unbounded jumps, which make modular reasoning about code much harder.[^kiselyov]

- handlers compose freely, because they correspond precisely to ***algebraic***
effects or effects that can be combined as elements conforming to a system with
algebraic rules.

  Such effects are expressible as free monads. Free monads compose without any
  requirements, unlike monads in general, which need monad transformers for
  putting them together. The order in which such transformers are
  composed matters and the combination of effects needs to be reordered every time
  a new effect is added to the stack, since each transformer must be explicitly
  lifted through all the others already in place. **This may not be easy to
  internalise without some background in Haskell and/or familiarity
  with basic category theory. I do plan to put up posts for these soon.**

[^hindley-milner]: For an introduction, see the [Hindley–Milner type system](https://en.wikipedia.org/wiki/Hindley%E2%80%93Milner_type_system) overview. The two original papers: Hindley, R. (1969). [The Principal Type-Scheme of an Object in Combinatory Logic](https://doi.org/10.1090/S0002-9947-1969-0253905-6). *Transactions of the American Mathematical Society*. Milner, R. (1978). [A Theory of Type Polymorphism in Programming](https://doi.org/10.1016/0022-0000(78)90014-4). *Journal of Computer and System Sciences*.
[^asai-kameyama]: Asai, K., & Kameyama, Y. (2007). [Polymorphic Delimited Continuations](https://doi.org/10.1007/978-3-540-76637-7_16). *APLAS*.
[^kiselyov]: Kiselyov, O. [An Argument Against call/cc](http://okmij.org/ftp/continuations/against-callcc.html).

## Effects through an example

Working with an example is always the easiest way for me to explain something as
well as work through a problem to understand it, so let me try
to craft a program that can showcase how using effects can be advantageous.

Let's take a list of numbers that contains elements between 0 and 99:
`[5; 20 ; 35; 1 ; 0; 22; 8; 15; 45; 73; 90; 64]`. And let us make the program
choose a set of numbers that sum up to `100` by going through the elements
one by one. The first version selects **only one** subset of the list beginning
from the left that sums up to `100`. In OCaml:

```{.ocaml .numberLines}
let rec meet_sum n sum l =
 match l with 
 | [] ->  if sum = n then Some [] else None
 | (x :: xs) -> 
    let answer = if sum + x <= n 
                 then meet_sum n (sum + x) xs 
                 else None
    in match answer with 
    | Some rest -> Some (x :: rest)
    | None -> meet_sum n sum xs 

let () = 
  let l = [5; 20 ; 35 ; 1 ; 0; 22; 8; 15; 45; 73; 90; 64] in
  match meet_sum 100 0 l with 
  | None -> print_endline "No solution found"
  | Some answer -> List.iter (Printf.printf "%d ") answer
```

The output here is: `5 20 0 22 8 45`.

Tracing the recursion makes the backtracking aspect in the program clear:
whenever adding a list element to the sum overshoots the target (`100`),
that element gets dropped (via the `None` branches in `lines 7` and `10`) and the
next element in the list is tried. The result first appears on `line 3`, when
the accumulated sum hits the target exactly (`Some []`); the `Some` on `line 9`
just carries that result back up the call stack, one list element at a time.
Going back and retrying to sum over the rest of the list ***for each element***
is very expensive as the control flow diagram below shows:

<div class="diagram-wide">
<img src="/assets/images/subset-sum-search-tree.svg" alt="A pruned trace of meet_sum's search for one subset of [5,20,35,1,0,22,8,15,45,73,90,64] summing to 100. The search dives in greedily (include 5, include 20), then tries including 35, which leads to 171 further calls that all fail. Backtracking to exclude 35 instead, it tries including 1, which leads to 145 further calls that all fail. Excluding 1 too, it continues including 0, 22, and 8, then tries including 15 (sum 70, dead end) before excluding 15 and including 45 instead, reaching sum 100 exactly and returning the solution {5,20,0,22,8,45}.">
</div>

Backtracking is expensive, and on top of that, what if we want **all possible**
solutions from the list? The return type will have to be a list of lists when
one or more solutions exist and an empty list when none exist. Now:

```{.ocaml .numberLines}
let rec meet_sum n sum l =
 match l with 
 | [] -> if sum = n then [[]] else [] (* the return type is now a list of lists *)
 | (x :: xs) -> 
   let included = if sum + x <= n 
                  then List.map (fun s -> x :: s) (meet_sum n (sum + x) xs)
                  else []
    in let excluded = meet_sum n sum xs
    in included @ excluded

let () = 
  let l = [5; 20 ; 35 ; 1 ; 0; 22; 8; 15; 45; 73; 90; 64] in
  let solutions = meet_sum 100 0 l in
  if solutions = [] 
  then print_endline "No solutions exist"
  else List.iter (fun sol -> List.iter (Printf.printf "%d ") sol; print_newline ()) solutions
```

yields:

```ocaml
5 20 0 22 8 45
5 20 22 8 45
5 35 0 15 45
5 35 15 45
5 1 0 22 8 64
5 1 22 8 64
5 0 22 73
5 22 73
20 35 0 22 8 15
20 35 0 45
20 35 22 8 15
20 35 45
20 1 0 15 64
20 1 15 64
35 1 0 64
35 1 64
```

In the multi-list version, `excluded` makes sure that every element
of the input list is the start of a fresh branch from which a search for a subset
summing up to 100 begins. `line 6` is a bit tricky to parse:
`List.map` is a library function that takes a function and applies it to each
element of a list. `List.map (fun s -> x :: s)` creates sublists where the sum of elements is <=`100`.
When the search is exhausted, a list containing an empty list `[[]]` from
`line 3` ensures that a complete list that sums up to `100` is returned. If the
sum does not equal `100`, then an empty list `[]` is returned.

A tree diagram showing the branching involved at each element:

<div class="diagram-wide">
<img src="/assets/images/subset-sum-all-solutions-tree.svg" alt="The all-solutions search over [5,20,35,1,0,22,8,15,45,73,90,64] with target 100. The first four decisions (on elements 5, 20, 35 and 1) are fully expanded, with every leaf reporting its real call count and solution count, in teal, or marked as a genuine dead end (0 solutions), in grey. One lineage, the include-5, exclude-20, exclude-35, exclude-1, exclude-0, include-22, exclude-8, exclude-15, exclude-45, include-73, exclude-90, exclude-64 branch, is traced all the way to an actual solution, shown in green: {5,22,73}, the shortest of the 16 solutions. Every count was measured by instrumenting the actual algorithm, not estimated.">
</div>

## Making choice effectful

For the two versions of code shown above, the program has to essentially go
through a list and make a **choice** at each element based on whether adding
the element would keep the running sum at or below the target.

The two corresponding diagrams make it clear: the decision to keep or remove an
element from consideration changes the **result (only one for the first
code version, many for the second one)**. If we were to put this in computational
effect terms, the `choose` effect branches at each element of a list and
continues an ongoing computation on the rest of the list. The outcome can be
that the computation (sum up to a number) succeeds or fails, thus changing the
values in memory and the final output of the program.

Let's put these considerations to use in defining a few effects and types that can help
check the resulting code. A point to note is that, in the convention of the
family of ML languages, a `'` before a lowercase name
indicates a polymorphic type i.e. a type that can be instantiated with any
other actual type in the program. The `list` and `unit` types stand for lists and
the unit value. The effects and their associated types can be:

- `choose`: assuming that our input is always a list, this operation will
  always pick up one element from the list. The type signature for a function
  with such an effect should be `'a list -> 'a` reflecting that one branch is
  taken among other possibilities from the list.
- `fail` : after a choice of an element from the list has been made, a
  required computation can fail a given criterion and subsequently, the chosen branch needs to be abandoned. For this,
  the return type is polymorphic: `unit -> 'a` which means, when actually
  handled, any real type can indicate failure. (In the code snippets, `None` did
  for the first example and `[]` for the second.)
- `succeed`: for when the computation for the current branch is a success. The
  signature is `'a -> 'b` where `'a` is the type of the value
  accumulated in the branch so far and `'b` is (again) a polymorphic type
  indicating a successful return value which the surrounding computation can
  handle/process.

For now, these effects are abstract because the functions or handlers to
interpret them have not been implemented, which leaves work half-done. Every
programming language with an effect system has its own specifics in how handlers
are actually written. My idea was to pick up two or three languages and
implement these effects in them while also creating an overview of major and/or
currently maintained programming languages that incorporate effect handling
either via a separate effect system or libraries. I hope that the content that
follows helps pin down how effects are written as well as give an idea of the
breadth of the work
that has been done in the PL community to create usable and expressive effect
systems. The following section will involve work to write programs in languages
with effect systems (a few taken from a fairly comprehensive list) and try to understand:

- which lineage the effect system favours (as part of the type-and-effect system / via algebraic effect handlers)
- how they interact with other constructs in the language
- the underlying mechanism of how effects are implemented

## Effects language by language

The following subsections list individual programming languages along
with two specific years for each of them: the year in which the language was released
and the year when an effect system was added to it. All code written in these
subsections, except for the ones in OCaml and (partly) Koka, has been generated using
`Claude Sonnet 5.5`, with attached notes on how to run them.

### FX and FX-87 (1986 / 1987)

FX[^fx-91-report] was possibly one of the first type-and-effect systems, tracking
allocation, reads and writes. Gifford and Jouvelot were involved in work on a newer
version of FX
that included both type and effect inference and output effects that were
cumulative across all effects over an expression.

[^fx-91-report]: [FX language specification](https://groups.csail.mit.edu/cgs/pubs/fx91-report.pdf) (1991).

### Haskell (1990 / 2013)

Haskell has no built-in effect system. Effects are handled at the library level
through the extensible-effects tradition, introduced in Kiselyov, Sabry and
Swords's Extensible Effects paper[^extensible-effects] (2013) and continued in
libraries such as `polysemy`[^polysemy], `fused-effects`[^fused-effects] and
`effectful`[^effectful]. GHC (Glasgow Haskell
Compiler) 9.6 added native delimited-continuation (`prompt#` and
`control0#`)[^delim-primops] primops (primitive operations that provide a bridge
between code and runtime instructions). Newer libraries are `eff`[^eff] and
`bluefin`[^bluefin]; eff builds on delimited-continuation primops whereas
Bluefin's `Eff` type is a wrapper around `Env -> IO a`. There is no separate
effect system in the type checker as `IO`[^haskell-io] and `ST`[^haskell-st] are library types. Other
effects, such as local state, are modelled by monads like `State`[^haskell-state] or `ST`.

[^extensible-effects]: Kiselyov, O., Sabry, A., & Swords, C. (2013). [Extensible Effects: An Alternative to Monad Transformers](https://doi.org/10.1145/2503778.2503791). *Proceedings of the 2013 ACM SIGPLAN Symposium on Haskell*, 59–70.
[^polysemy]: [`polysemy`](https://hackage.haskell.org/package/polysemy) — higher-order algebraic effect system for Haskell.
[^fused-effects]: [`fused-effects`](https://hackage.haskell.org/package/fused-effects) — algebraic effects via type-class fusion; low overhead.
[^effectful]: [`effectful`](https://hackage.haskell.org/package/effectful) — effect system built on top of `IO` with low overhead and good performance.
[^delim-primops]: GHC proposal [#0313](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0313-delimited-continuation-primops.rst) — `prompt#` and `control0#` are the delimited-continuation primops added in GHC 9.6.
[^eff]: [`eff`](https://github.com/lexi-lambda/eff) — effect system by Alexis King built directly on the GHC delimited-continuation primops.
[^haskell-st]: [Control.Monad.ST](https://hackage.haskell.org/package/base/docs/Control-Monad-ST.html) (Hackage, `base`), based on Launchbury and Peyton Jones, [Lazy Functional State Threads](https://doi.org/10.1145/178243.178246) (PLDI 1994).
[^haskell-state]: [Control.Monad.State](https://hackage.haskell.org/package/mtl/docs/Control-Monad-State.html) (Hackage, `mtl`) and the [State Monad](https://wiki.haskell.org/State_Monad) page on the Haskell wiki.
[^bluefin]: [`bluefin`](https://hackage.haskell.org/package/bluefin) — effect system by Tom Ellis using capabilities threaded through `IO`.

### OCaml 5 (1996 / 2022)

OCaml manages effects via effect handlers but handlers are untyped as the compiler
does not statically track which effects a function performs. The underlying
mechanism for managing control flow for effects is the continuation, and in
OCaml continuations are one-shot: if a continuation is
resumed, it cannot be resumed a second time. Continuations not resumed are
dropped, leaking memory.

An effect is declared by extending the extensible variant type `Effect.t`. The
type of the constructor records what the effect takes and what `perform` returns.
For example, `Ask : int Effect.t` is an effect with no argument that returns an `int`. So
each effect has a type, even though the type of a function does not list the effects
it may perform. `perform` calls an effect and the runtime searches the handlers
enclosing the call on the call stack. An effect that the nearest handler does not
match is forwarded to the next outer handler. If no handler matches, the program
fails at runtime with `Effect.Unhandled`.

Let's work through an example to see how effects and handlers work in the
language; the programs are written below side-by-side.

[**On the left**]{.underline}: The program has only two effects defined, `Fail` and
`Succeed`. The `Effect.t` variant type is added to (`+=`) by both of these
effects. `Fail` takes in a `list` and returns another; `Succeed` does the same.
For a target sum of `100`, the search takes a list and passes it to a function
`meet_sum` wrapped by `run_first`, a must, since the handlers in `run_first` are
required for the effect calls in `meet_sum`. `run_first` is the function that contains the
handlers for the two effects (lines `11` and `12`). Without it, the `perform` calls in
the `meet_sum` function would not find the appropriate handlers and raise an
`Effect.Unhandled` exception. `meet_sum` starts with `5` and for every list
element whose addition to the existing sum does not exceed the target,
`meet_sum`
recurses with that element added to the sum. When the list has been used up (the
`[]` case), `meet_sum` checks the sum:

- if the accumulated sum is exactly `n`, it performs `Succeed`. In this first
  version `Succeed` carries `l`, the empty rest of the list, so the handler
  returns `Some []` and the numbers that were taken are lost.
- if not, it performs `Fail`, and the handler for `Fail` returns `None`,
  indicating that a solution could not be found on the current path. The search
  never reconsiders an earlier choice or starts a new search from another
  element in the list.

[**On the right**]{.underline}: The corrected program has the following fixes:

- an accumulator `acc` stores the taken elements. And `Succeed` now returns
  the reversed value in this `acc` as the original list elements are accumulated in reverse.
- the "take" branch runs inside its own handler `run_first`. If the branch
  containing the current element `x` fails, then only that branch ends with a `None` unlike the
  earlier version that ended the program. When that branch returns `None`, the
  `None ->` arm of `match taken with` runs the "skip" branch, `meet_sum n sum acc xs`,
  which carries on with the next element. The `acc` it passes holds the numbers
  taken by the calls above it, so a solution found there still includes them.

Below: A `|` marks a line that changed
and a `>` marks a line that exists only in the fixed program. A line that only
changed its indentation is also marked `|`:

```{.ocaml .numberLines}
First attempt                                                           Fixed program
--------------------------------------------------------------------- | ---------------------------------------------------------------------
open Effect                                                             open Effect

type _ Effect.t += Fail: int list -> int list Effect.t                  type _ Effect.t += Fail: int list -> int list Effect.t
type _ Effect.t += Succeed: int list -> int list Effect.t               type _ Effect.t += Succeed: int list -> int list Effect.t

let run_first comp =                                                    let run_first comp =
  match comp () with                                                      match comp () with
  | acc -> Some acc                                                       | acc -> Some acc
  | effect (Succeed l), k -> Some l                                       | effect (Succeed l), k -> Some l
  | effect (Fail _), k -> None                                            | effect (Fail _), k -> None

let rec meet_sum n sum l =                                            | let rec meet_sum n sum acc l =
  match l with                                                            match l with
  | [] -> if sum = n then perform (Succeed l)                         |   | [] -> if sum = n then perform (Succeed (List.rev acc))
          else perform (Fail [])                                                  else perform (Fail [])
  | x :: xs ->                                                            | x :: xs ->
                                                                      >       let taken =
      if sum + x <= n                                                 |         if sum + x <= n
      then meet_sum n (sum + x) xs                                    |         then run_first (fun () -> meet_sum n (sum + x) (x :: acc) xs)
      else meet_sum n sum xs                                          |         else None
                                                                      >       in
                                                                      >       (match taken with
                                                                      >        | Some solution -> solution
                                                                      >        | None -> meet_sum n sum acc xs)

let () =                                                                let () =
  let input_list = [5; 20 ; 35 ; 1 ; 0; 22; 8; 15; 45; 73; 90; 64] in     let input_list = [5; 20 ; 35 ; 1 ; 0; 22; 8; 15; 45; 73; 90; 64] in
  match (run_first (fun () -> meet_sum 100 0 input_list)) with        |   match (run_first (fun () -> meet_sum 100 0 [] input_list)) with
  | None -> print_endline "No solution found"                             | None -> print_endline "No solution found"
  | Some answer -> List.iter (Printf.printf "%d ") answer                 | Some answer -> List.iter (Printf.printf "%d ") answer
```

The corrected program prints the first solution:

```
5 20 0 22 8 45
```

Neither `Fail` nor `Succeed` ever resumes its continuation, which is why this
works with one-shot continuations. The search explores the alternatives itself and
the handlers only receive the outcome.

Both the first solution and every solution to the subset-sum problem can
be obtained by simplifying the effects to:

```{.ocaml .numberLines}
open Effect
open Effect.Deep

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
```

In this version, `Succeed` merely sends a successful list that is printed in
the last line. `meet_sum` calculates sub-lists as usual but here only one effect
is performed. The work of collecting the successful sub-lists differs between the two handlers:

- `run_first` returns the first solution found (line 16)
- `run_all` is more interesting here:
  - The first `if` in `meet_sum` succeeding is a decision to add the element to
    a sub-list. For every element in the list, whether or not it leads to a sum of `n`,
    the next element of the list is tried in the line after (line 11).
  - The accumulator `acc` stores every successful element in a single sub-list.
  - `perform (Succeed (List.rev acc))` reverses the sub-list stored in the most
    recent round and the handler adds it to another **internal** reference in `run_all`.
  - Note that the `Effect.Deep` module has been opened at the start of this program; it provides `continue`.
    The `match … with effect` syntax installs a deep handler, which stays in place while
    nested effects, performed with `perform` and
    resumed with `continue`, execute in the rest of the program run. When `comp ()`
    finally matches with `()` (the deepest `continue ()` has nothing else to run within
    `meet_sum`), `List.rev !acc` reverses the list of lists storing all possible
    solutions and returns the list of solutions.
  - There are 16 different continuations created in a single run of the program
    and not one `k` resumed 16 times. Since OCaml
    continuations can never be resumed more than once, this does not present a problem.
  - Each continuation holds every waiting "skip" branch from that point in
    execution and that is how `continue` lets the search carry on and backtrack with
    no further code.
  - The use of references is the cost paid for one-shot continuations as
    they cannot be resumed more than once; the references need to be threaded throughout
    `run_all` so that valid sub-lists are added without multi-shot resumption.

The full program is [`choice.ml`](/assets/code/choice.ml) and OCaml 5.3 or later
is required; the `effect` pattern syntax was added in that version. After
[installing OCaml](https://ocaml.org/install),
run it with `ocaml choice.ml`. It prints the first solution, followed by all 16
solutions.

For more OCaml 5 code to run, the tutorial *Concurrent Programming with Effect
Handlers*[^ocaml-effects-tutorial] works through effects and handlers with
exercises, and the `effects-examples` repository[^ocaml-effects-examples]
has programs such as generators, schedulers and state.

[^ocaml-effects-tutorial]: [Concurrent Programming with Effect Handlers](https://github.com/ocaml-multicore/ocaml-effects-tutorial) — tutorial and exercises in the `ocaml-multicore` GitHub organisation, originally written for CUFP 2017. Its README asks for OCaml 5.4.1 or later.
[^ocaml-effects-examples]: [`effects-examples`](https://github.com/ocaml-multicore/effects-examples) — OCaml 5 example programs, including generators (`generator.ml`), schedulers (`sched.ml`) and state (`state.ml`).

### Scala (2004 / 2017)

Scala has no built-in effect system, so the 2017 above dates from the first
releases of Cats Effect[^cats-effect], the earliest of the libraries below.
Together with ZIO[^zio], it is one of the two dominant libraries. Kyo[^kyo] is a newer entry with an
algebraic-effect-style "pending effects" type structure, while Ox[^ox] and
Gears[^gears] take a direct-style approach. Capture checking[^capture-checking]
in Scala 3 is an experimental, effects-adjacent feature but with a different
lineage; it tracks, in types, capabilities passed to functions. A capability expresses effects
by passing values that may be file permissions or handles directly into a function. The callee function is responsible
for carrying out the side-effect but requires the capabilities for it to do so.[^effects-as-capabilities] Capabilities play a role similar to effect types in the type systems of other languages.

[^cats-effect]: [Cats Effect](https://typelevel.org/cats-effect/) — asynchronous runtime and effect system for Scala, built on the Cats typeclass hierarchy.
[^zio]: [ZIO](https://zio.dev/) — effect system for Scala modelling effects as values in a typed `ZIO[R, E, A]` type (environment, error, result).
[^kyo]: [Kyo](https://getkyo.io/) — newer Scala effect library representing pending effects as a type-level set, without monad transformers.
[^ox]: [Ox](https://github.com/softwaremill/ox) — direct-style concurrency and error handling for Scala 3, built on JVM virtual threads.
[^gears]: [Gears](https://github.com/lampepfl/gears) — direct-style async library for Scala 3 from LAMP/EPFL.
[^capture-checking]: [Capture checking](https://docs.scala-lang.org/scala3/reference/experimental/cc.html) — experimental Scala 3 feature that tracks which capabilities a value captures in its type, preventing capability leaks.
[^effects-as-capabilities]: Rinaudo, N. [Effects as Capabilities](https://nrinaudo.github.io/articles/capabilities.html).

### Links (2006 / 2016)

The effect system added to the Links programming language[^links-paper] uses
an underlying row-polymorphic type system and support for continuations. Links
was designed for ease in building web applications by providing
a single language which could generate code for multiple tiers of
web applications: servers, clients, databases etc.

[^links-paper]: Hillerström, D., & Lindley, S. (2016). [Liberating Effects with Rows and Handlers](https://homepages.inf.ed.ac.uk/slindley/papers/links-effect.pdf). *TyDe*.

Writing up the subset-sum-to-100 program in the language:

```{.links .numberLines}
## Effects

## Choose(xs)  -- branch over xs; resumes with (chosen element, rest of list)

## Fail        -- abort this branch (Zero, never resumes)

##

## search returns its solution list normally when the target is reached

## The handlers collect or short-circuit those results

fun sum(xs) { fold_left(fun(a, x) { a + x }, 0, xs) }

sig fail : forall a, e::Eff . () {Fail:Zero|e}-> a
fun fail() { switch(do Fail) { } }

## Generate all (element, rest) splits of a list

fun splits(xs) {
  switch (xs) {
    case []        -> []
    case z :: rest -> (z, rest) :: splits(rest)
  }
}

## search returns reverse(acc) when sum matches, or calls fail()

fun search(remaining, acc, target) {
  if (sum(acc) == target) { reverse(acc) }
  else {
    switch (remaining) {
      case []     -> fail()
      case _::_ ->
        var pair = do Choose(remaining);
        search(pair.2, pair.1 :: acc, target)
    }
  }
}

## Handler 1: first solution (left-biased; stops at first Just)

## k : (Int, [Int]) -> Maybe([Int])

## The handler handles Fail too, so k(p) already gives Nothing on failure

fun run_first(xs, target)() {
  handle(search(xs, [], target)) {
    case sol            -> Just(sol)
    case <Fail>         -> Nothing
    case <Choose(ys) => k> ->
      fun go(zs) {
        switch (zs) {
          case []        -> Nothing
          case p :: rest ->
            switch (k(p)) {
              case Just(sol) -> Just(sol)
              case Nothing   -> go(rest)
            }
        }
      }
      go(splits(ys))
  }
}

## Handler 2: all solutions (multi-shot -- k called once per split)

## k : (Int, [Int]) -> [[Int]]

fun run_all(xs, target)() {
  handle(search(xs, [], target)) {
    case sol              -> [sol]
    case <Fail>           -> []
    case <Choose(ys) => k> ->
      concat(map(fun(p) { k(p) }, splits(ys)))
  }
}

## Main

{
  var l = [5, 20, 35, 1, 0, 22, 8, 15, 45, 73, 90, 64];
  print("First solution: ");
  switch (run_first(l, 100)()) {
    case Nothing   -> println("none")
    case Just(sol) -> println(show(sol))
  };
  var solutions = run_all(l, 100)();
  println("Total solutions: " ^^ intToString(length(solutions)));
  iter(fun(s) { println(show(s)) }, solutions)
}
```

The program uses two effects, `Fail` and `Choose`, and two handlers, `run_first`
and `run_all`. In `run_first`, `Fail` returns `Nothing`, and in `run_all`, an empty
list `[]`.

The `Choose` effect, on the other hand, is more interesting:

- in the first handler `run_first`, the rest of the computation (the
continuation) is `k`. `k(p)` resumes the continuation with `p` to search for
the next candidate. A `Choose` or a `Fail` effect is handled
within the same handler. A solution is finally found and returned via `case sol`.
- in the second handler `run_all`, every possible split of the input list is
  considered as the start of a potentially successful branch. Each split is handed to the continuation `k` (`map(fun(p) { k(p) }, splits(ys))`)
  in order to finally calculate a list of lists with each
  branch that results in a successful output.

**Running this program.** Links has effect handlers switched off by default,
so a plain run stops with the error "Handlers are not enabled". You can
download the full program as [`choice-test.links`](/assets/code/choice-test.links). Run the
program as `linx --enable-handlers choice-test.links` or `links --enable-handlers choice-test.links`, depending on your installation.

This prints the first solution (`[5, 20, 0, 22, 8, 45]`), then
`Total solutions: 16` followed by all 16 solutions, the same ones the OCaml
version produced. Tested with Links 0.9.9, where the interpreter is installed
as `linx`.

To learn Links handlers, Section 2 of the original paper[^links-paper] is a
tutorial introduction to programming with handlers in Links, and Section 2 of
*Effect handlers via generalised continuations*[^links-jfp] covers deep, shallow
and parameterised handlers. The Links repository has a directory of handler
examples[^links-handlers] with programs such as `choose.links`, `coins.links`,
`nim.links` and `deep_state.links`. For the basics of the language itself, the
`links-tutorial` repository[^links-tutorial] has small web-programming examples
(these do not cover effect handlers).

Links 0.9.8 changed the syntax of handlers[^links-changes]. Older examples,
including code from before that release, write `case Op(params, resumption) -> …`
and `case Return(x) -> …`. From 0.9.8 these are written
`case <Op(params) => resumption> -> …` and `case x -> …`, and `->` is also accepted
in place of `=>`. The program in this section uses the new syntax.

[^links-jfp]: Hillerström, D., Lindley, S., & Atkey, R. (2020). [Effect handlers via generalised continuations](https://doi.org/10.1017/S0956796820000040). *Journal of Functional Programming*, 30, e5. Section 2 is a tutorial on modular effectful programming with deep, shallow and parameterised handlers.
[^links-handlers]: [`examples/handlers`](https://github.com/links-lang/links/tree/master/examples/handlers) — handler examples in the Links repository, including `choose.links`, `coins.links`, `nim.links`, `deep_state.links` and `shallow_state.links`.
[^links-tutorial]: [`links-tutorial`](https://github.com/links-lang/links-tutorial) — small tutorial programs for learning the basics of Links, with instructions on the repository wiki.
[^links-changes]: [Links `CHANGES.md`](https://github.com/links-lang/links/blob/master/CHANGES.md) — release notes; the 0.9.8 entry, "New syntax for handlers", describes the change.

### Idris / Idris 2 (2007 / 2013)

Edwin Brady's `Effects` library[^brady-effects] embeds algebraic effects as a
DSL (Domain-Specific Language) inside a dependently-typed host language (Idris): a program's type lists the effects it may perform and this list can be
locally extended without disturbing the type of the whole program. Idris 2 carries the idea forward with `Control.App`[^control-app]
(the `App`/`App1` types). The
dependent types within the language let it track things a non-dependent host
language can't, such as state indexed by type or precise resource usage. The
limitation that does come up in an example such as subset-sum is that
`Control.App` was designed around effects with one canonical interpretation
(e.g., `State`, `Exception`,
`IO`) and different handlers for the same computation are not naturally
expressible: one would have to use different interface implementations or fall
back to the `List` monad directly, effectively using the list-based programs
shown at the start.

[^brady-effects]: Brady, E. (2013). [Programming and Reasoning with Algebraic Effects and Dependent Types](https://doi.org/10.1145/2500365.2500581). *ICFP*.
[^control-app]: [`Control.App`](https://idris2.readthedocs.io/en/latest/app/index.html) — Idris 2's structured effects interface, using `App` to thread capabilities through computations.

### Nim (2008)

Nim[^nim-lang] is a statically typed language with a genuine built-in effect
system. The compiler infers and checks which exceptions a routine can raise
(`{.raises: [IOError].}`)[^nim-raises], tracks user-defined effect tags (any
type can be declared an effect and applied with `{.tags: [IO].}`)[^nim-tags],
and enforces side-effect freedom (`func` / `{.noSideEffect.}`). Effects can be
forbidden outright with `{.forbids: [...].}`[^nim-forbids] and `{.effects.}`
makes the compiler print everything it inferred. As in the type-and-effect
tradition, annotations are fixed: tags are user-extensible but there are no
handlers, so effects can be tracked and forbidden but not reinterpreted.

[^nim-lang]: [Nim](https://nim-lang.org/) — a statically typed compiled language with Python-like syntax.
[^nim-raises]: [`.raises` pragma](https://nim-lang.org/docs/manual.html#effect-system-exception-tracking) — declares and checks which exceptions a procedure can raise.
[^nim-tags]: [`.tags` pragma](https://nim-lang.org/docs/manual.html#effect-system-tag-tracking) — annotates a procedure with user-defined effect tags; the compiler propagates and checks them.
[^nim-forbids]: [`.forbids` pragma](https://nim-lang.org/docs/manual.html#effect-system-tag-tracking) — prevents a procedure from calling any routine tagged with the listed effects.

### Rust (experimental) (2010 / 2022–)

Currently, Rust has no effect system, but the Keyword Generics
Initiative[^rust-keyword-generics] is working toward one. The problem it addresses is function-colour duplication: `async fn read(...)` and
`fn read(...)` are two separate functions today, even if their bodies are
identical except for the async machinery. The compiler rewrites an `async` function
into a state machine implementing the `Future` trait, which does nothing until
the `await` keyword acts on it. A trait is a set of functions that one or more
types can implement, an idea very similar to Haskell's typeclasses.

Discussions of the initiative commonly cite five effect-like keywords (`async`,
`const`, `try`, `unsafe` and generators), together with a proposal to write a single function or trait
that is *generic or polymorphic* over them, letting the compiler monomorphise
the right variant at each call site of an "effectful" function. A trait such as `Read` could then be written once and work in both sync
and async contexts without the author having to maintain two copies.

Generators produce a lazy sequence of values via `yield` one at a time as an
`Iterator`, just as `async` blocks produce a `Future`.[^gen-blocks] The `gen` keyword is reserved in the Rust 2024 edition.

Judging by the most recent updates on the GitHub repository, this is still in
the design and experimentation phase. Full implementation of the current design
would mean polymorphism over a small, fixed
set of compiler-supported keywords, definitely not a mechanism for defining or
handling *new, user-defined* effects. That puts it closer to the mainstream
languages that have a few hard-wired effects than to a general extensible
effect system.

[^rust-keyword-generics]: [Keyword Generics Initiative](https://github.com/rust-lang/keyword-generics-initiative) — Rust RFC-track project for writing functions and traits generic over `async`, `const`, `try`, `unsafe`, and generators.
[^gen-blocks]: [RFC 3513: `gen` blocks](https://rust-lang.github.io/rfcs/3513-gen-blocks.html) — reserves the `gen` keyword in the Rust 2024 edition and adds `gen { .. }` blocks; tracking issue [#117078](https://github.com/rust-lang/rust/issues/117078).

### F\* (2011 / 2016)

Effects are a first-class, user-extensible part of the language.[^fstar-lang]
F\* comes with effects such as `Tot`, `Div`, `ST`, `Exn` and `ML` and lets users
define their own monadic effects.[^fstar-multi-monadic] For suitable monads, the
compiler derives the corresponding Dijkstra monad (a weakest-precondition
transformer).[^dijkstra-monads] Effects here index *specifications* for
verification, not handler-based control flow.

Writing the subset-sum backtracking example here would strain the language's
effect system. To model `Choose` and `Fail` as a proper F\* effect, one needs to
supply not just a monad (a list monad works) but also a weakest-precondition
transformer and proofs that `bind` for a given monad is monotone and respects
logical implication.

Without that layer one can write the same recursive search returning
`list (list int)` under the `Div` effect (which permits non-termination), but
this would not be an extensible effect. F\*'s effect system is for *proving
things about* what a function does, not for *expressing* effects such as
nondeterminism as a reusable, composable computational effect the
way languages such as Koka (shown next) or OCaml 5 do.

[^fstar-lang]: [F\*](https://fstar-lang.org/) — a proof-oriented functional language with dependent types, developed at Microsoft Research and Inria.
[^dijkstra-monads]: Ahman, D., et al. (2017). [Dijkstra Monads for Free](https://doi.org/10.1145/3009837.3009878). *POPL*. Shows how weakest-precondition transformers for user-defined effects can be derived automatically from the monad definition.
[^fstar-multi-monadic]: Swamy, N., et al. (2016). [Dependent Types and Multi-Monadic Effects in F\*](https://doi.org/10.1145/2837614.2837655). *POPL*. Introduces F\*'s user-defined, multi-monadic effects and the specification machinery built on them.

### Koka (2012 / 2014)

[Koka](https://koka-lang.github.io/koka/doc/index.html) is a strongly typed
language with typed effects[^koka-row-types] via a type-and-effect system and effect handlers (described in
2017[^koka-handlers]). The underlying type system is
built on the idea of row polymorphism where multiple effects are combined in a
row with the possibility of extending the row using a polymorphic variable.
For a function, its row of effects is a record of all effects that can be
performed by the function.

[^koka-row-types]: Leijen, D. (2014). [Koka: Programming with Row Polymorphic Effect Types](https://doi.org/10.4204/EPTCS.153.8). *MSFP*.
[^koka-handlers]: Leijen, D. (2017). [Type Directed Compilation of Row-Typed Algebraic Effects](https://doi.org/10.1145/3009837.3009872). *POPL*.

Let's rewrite the subset-sum-to-100 program in it.

```{.koka .numberLines}
// choose / fail / succeed, as a single bundled effect for backtracking search
// over subset-sum style problems.
//
//   choose( xs )     -- branch once per position in xs; each branch resumes
//                        with (chosen-int, everything-after-it-in-xs), so
//                        later choices never reconsider earlier candidates
//   fail()           -- this branch found no valid completion (never resumes)
//   succeed(solution) -- this branch found a subset summing to the target
//                        (never resumes either)


effect choice
  ctl choose( xs : list<int> )          : (int, list<int>)
  ctl fail()                            : a
  ctl succeed( solution : list<int> )   : a
```

Here the keyword `effect` declares an effect `choice` with three operations,
each of which a handler can interpret:

- `choose` returns a chosen number from a list along with the rest of the list
- `fail` indicates a failure after having made a choice
- `succeed` indicates that a solution list with the numbers that sum up to 100 has been found

```{.koka .numberLines}
fun search( remaining : list<int>, acc : list<int>, target : int ) : <choice,div> ()
  if acc.sum == target then
    succeed(acc.reverse)
  else
    match remaining
      Nil -> fail()
      Cons ->
        val (x, rest) = choose(remaining)
        search(rest, Cons(x, acc), target)

fun run-search-first( xs : list<int>, target : int ) : div maybe<list<int>>
  with handler
    return(x) Nothing  

    ctl choose(ys)
      fun branches( zs : list<int> ) : div maybe<list<int>>
        match zs
          Nil -> Nothing
          Cons(z, rest) -> 
            val result = resume ((z, rest))
            match result
              Just (sol) -> Just (sol)
              Nothing -> branches (rest)

      branches(ys)

    ctl fail()
      Nothing

    ctl succeed(solution)
      Just (solution)

  search(xs, [], target)
```

The search for a list that sums to 100 starts with the `search` function
in `run-search-first`. The effect handlers for the choice effect are now
implemented in the `ctl choose`, `ctl fail` and
`ctl succeed` with an additional `return` that wraps the final result or value of
the function. `fail` returns `Nothing`, `succeed` returns the solution and
`choose`:

- uses `resume` to return a list with its head and tail `(z, rest)` so that the
  head of the list is chosen for computation. Put in slightly different terms,
  `resume` resumes the continuation of the program from `line 9` so that
  `search` can be recursively called on the remaining list.
- has the same type `div maybe<list<int>>` as the function it's called within
  (`run-search-first`). This is because
  the search may find a list of ints, fail (returning `Nothing`) or never terminate. The last possibility is what Koka's `div` effect
  records and it is paired with the `choice` effect in `search`.

```{.koka .numberLines}
fun run-search( xs : list<int>, target : int ) : div list<list<int>>
  with handler
    return(x) []
    ctl choose(ys)
      fun branches (zs: list<int>) : div list<list<int>>
        match zs 
          Nil -> []
          Cons (z, rest) -> resume ((z, rest)) ++ branches (rest)
      branches(ys)

    ctl fail()
      []

    ctl succeed(solution)
      [solution]

  search(xs, [], target)
```

The full power of using effects clearly comes into the picture now: a different function for
searching all possible list subsets that sum up to 100 is just a function with different handlers:

- `fail` now returns an empty list
- `succeed` now returns a list of lists
- `choose` now selects the head of the list `z` and the computation now
recurses on the rest of the list (`branches (rest)`).

With a minor change in the function type from `div maybe<list<int>>` to
`div list<list<int>>` and modifications to the handlers to return the correct
types, the same `search` function is used to come up with a broader solution.

You can download the full program as [`choice.kk`](/assets/code/choice.kk). It can
print the output for one solution as well as all possible list subsets that sum up to `100` (run
the program with `koka -e choice.kk`).

For more Koka code, the Koka book[^koka-book] has a chapter on effect handlers,
and the compiler repository includes handler samples[^koka-samples]. The
Effects Rosetta Stone[^rosetta-stone] has a binary-choice example in both Koka
and Eff.

[^koka-book]: Leijen, D. [The Koka Programming Language](https://koka-lang.github.io/koka/doc/book.html) — the language book; its section on effect handlers includes abstracting, combining and overriding handlers.
[^koka-samples]: [`samples/handlers`](https://github.com/koka-lang/koka/tree/dev/samples/handlers) — handler examples in the Koka repository, such as `basic.kk`, `parser.kk`, `scoped.kk` and `nim.kk`.
[^rosetta-stone]: [Effects and handlers Rosetta stone](https://github.com/effect-handlers/effects-rosetta-stone) — a collection of examples of programming with effects and handlers in various languages. Its [`simple-binary-choice`](https://github.com/effect-handlers/effects-rosetta-stone/tree/master/examples/simple-binary-choice) example has Eff and Koka versions.

### Eff (2012)

Eff[^eff-lang] is Andrej Bauer and Matija Pretnar's original research language for
algebraic effect handlers[^eff-handlers] with a syntax that is close to OCaml's.
Effects are declared with the keyword `effect`, invoked with a `perform`, and
eliminated with `with H handle C`, where `H` is a handler and `C` a computation. A no-argument effect is
declared without an arrow (`effect Fail : int list`);
one that requires one or more input values uses an arrow (`effect Choose : int list -> (int * int list)`).

Writing up the subset-sum-to-100 program:

```{.ocaml .numberLines}
effect Fail : int list
effect Choose : int list -> (int * int list)

let rec sum = function
  | []      -> 0
  | x :: xs -> x + sum xs

let rec splits = function
  | []        -> []
  | x :: rest -> (x, rest) :: splits rest

let rec concat = function
  | []        -> []
  | xs :: xss -> xs @ concat xss

let rec rev_aux acc = function
  | []      -> acc
  | x :: xs -> rev_aux (x :: acc) xs

let rev xs = rev_aux [] xs

let rec search remaining acc target =
  if sum acc = target then rev acc
  else match remaining with
  | []  -> perform Fail
  | _   ->
      let (x, rest) = perform (Choose remaining) in
      search rest (x :: acc) target

(* handler values *)
let run_first = handler
  | sol                  -> Some sol
  | effect Fail _        -> None
  | effect (Choose ys) k ->
      let rec go = function
        | []        -> None
        | p :: rest ->
            (match k p with
             | Some _ as r -> r
             | None         -> go rest)
      in go (splits ys)

let run_all = handler
  | sol                  -> [sol]
  | effect Fail _        -> []
  | effect (Choose ys) k ->
      let rec map f = function
        | []      -> []
        | x :: xs -> f x :: map f xs
      in
      concat (map k (splits ys))

let rec print_ints = function
  | []      -> ()
  | x :: xs -> print x; print_string " "; print_ints xs

let rec length = function
  | []      -> 0
  | _ :: xs -> 1 + length xs

let l = [5; 20; 35; 1; 0; 22; 8; 15; 45; 73; 90; 64]

let () =
  match
    with run_first handle
      search l [] 100
  with
  | None     -> print_string "none\n"
  | Some sol -> print_string "first: "; print_ints sol; print_string "\n"

let () =
  let all =
    with run_all handle
      search l [] 100
  in
  print_string (to_string (length all));
  print_string " solutions\n"
```

The code `perform`s two effects: `Choose` and `Fail`. Handlers are first-class
values created with the `handler` keyword and applied to a computation with the
`with H handle C` form. The plain `sol ->` arm is the return case which runs when
`search` completes without performing any further effects. The two effect arms:

- `effect Fail _`: the `_` discards the continuation, abandoning the
  current search branch.
- `effect (Choose ys) k`: `k` is the continuation; applying it to a `(x, rest)`
  pair from `splits ys` resumes the search with `x` as a choice. `run_first`
  short-circuits on the first `Some`, `run_all` maps `k` over every split and
  concatenates the results.

You can download the complete program as [subset-sum.eff](/assets/code/subset-sum.eff). After following the
installation [instructions](https://github.com/matijapretnar/eff/#installation--usage),
you will see the following output when you run it locally:

```{.ocaml .numberLines}
val sum : int list -> int = <fun>
val splits : 'a list -> ('a * 'a list) list = <fun>
val concat : 'a list list -> 'a list = <fun>
val rev_aux : 'a list -> 'a list -> 'a list = <fun>
val rev : 'a list -> 'a list = <fun>
val search : int list -> int list -> int -> int list = <fun>
val run_first : 'a => 'a option = <handler>
val run_all : 'a => 'a list = <handler>
val print_ints : 'a list -> unit = <fun>
val length : 'a list -> int = <fun>
val l : int list = [5; 20; 35; 1; 0; 22; 8; 15; 45; 73; 90; 64]
first: 5 20 0 22 8 45
val () : unit = ()
16 solutions
val () : unit = ()
```

Pretnar's tutorial[^eff-handlers] is the foundational introduction to the ideas
behind Eff. More Eff programs are in the `examples` directory of the Eff
repository[^eff-examples]. `choice.eff` accompanies Section 6.1 of Bauer and
Pretnar's paper[^bauer-pretnar], and the Rosetta Stone's binary-choice
example[^rosetta-stone] also has an Eff version.

[^eff-examples]: [`examples`](https://github.com/matijapretnar/eff/tree/master/examples) — example programs in the Eff repository, including `choice.eff`, `amb.eff`, `yield.eff` and `threads.eff`.

[^eff-lang]: [Eff](https://www.eff-lang.org/)
[^eff-handlers]: Pretnar, M. (2015). [An Introduction to Algebraic Effects and Handlers](https://www.eff-lang.org/handlers-tutorial.pdf). *ENTCS*. The foundational tutorial; Pretnar's earlier PhD thesis (2010) is the deeper formal treatment.

### Ante (2015)

[Ante](https://antelang.org/) is a functional language with an unboxed-by-default
memory layout. "Unboxed" means that values are stored in memory without extra
indirection unless explicitly "boxed", improving runtime performance as a layer
of indirection for every memory allocation is removed. The effect system is
compiled to continuations and, like OCaml 5, allows a handler
to resume at most once.[^ante-effects] Ante is still actively developed and does not yet have a stable release, but it
is one of the more thoughtfully designed entrants in the space of languages that
treat effects as first-class citizens from day one.

[^ante-effects]: Fecher, J. (2025). [Why Algebraic Effects?](https://antelang.org/blog/why_effects/) Ante blog. Notes that Ante, like OCaml, limits `resume` to being called at most once.

<!-- ### Flix (2016 / 2020)
*JVM-based; a fully worked-out effect system, see doc.flix.dev/effect-system.html.* -->

### Frank (2016)

[Frank](https://github.com/frank-lang/frank) calls effects "abilities" and their
operations "commands". The paper "Do Be Do Be Do"[^frank-paper] describes the
working of the bidirectional type-and-effect system.

The notation `[Fail, Choose]` before a result type in a signature is an ability
row, i.e., the set of effects the computation may perform. Angle brackets such
as `<Fail, Choose>` appear on a
handler's argument type and in command patterns, where they extend the ability of
the computation being handled. Nullary commands and suspended computations are
run with a trailing `!` (`fail!`); commands with arguments are applied like
functions, as in `choose remaining`. Handlers are ordinary multi-clause functions
that pattern-match on `<command args -> continuation>`.
There is no `perform` keyword and no separate handler syntax, as the language
unifies functions and effects through the same machinery for managing abilities.

The following code ***has not been tested on a local installation (requires an
older GHC compiler version, `8.6.3`)*** but I plan to complete and test this:

```frank
data Maybe X = nothing | just X
data Pair X Y = pair X Y

-- Ability declarations
interface Fail = fail X : X
interface Choose = choose : List Int -> Pair Int (List Int)

-- Helpers (eqInt is defined in examples/prelude.fk)
sum : {List Int -> Int}
sum []        = 0
sum (x :: xs) = x + sum xs

splits : {List X -> List (Pair X (List X))}
splits []          = []
splits (x :: rest) = pair x rest :: splits rest

-- Backtracking search
-- [Fail, Choose] is the ability row: both effects may be performed
search : {List Int -> List Int -> Int -> [Fail, Choose]List Int}
search remaining acc target =
  case eqInt (sum acc) target {
    true  -> acc
  | false -> case remaining {
               [] -> fail!
             | _  -> case (choose remaining) {
                       (pair x rest) -> search rest (x :: acc) target } } }

-- Handler: first solution
-- Plain arm = value (search succeeded); angled arms = effects intercepted.
-- Frank handlers are deep only by recursion, so the continuation's result
-- is handled again with `first (k p)`.
first : {<Fail, Choose>List Int -> Maybe (List Int)}
first sol              = just sol
first <fail -> _>      = nothing
first <choose ys -> k> = firstJust (splits ys) {p -> first (k p)}

firstJust : {List (Pair Int (List Int)) -> {Pair Int (List Int) -> Maybe (List Int)} -> Maybe (List Int)}
firstJust []        _ = nothing
firstJust (p :: ps) f = case f p {
                          just s  -> just s
                        | nothing -> firstJust ps f }
```

More Frank programs are in the `examples` directory of the Frank
repository[^frank-examples], including `choice.fk`, an example of basic effect
handlers that uses coin tossing.

[^frank-examples]: [`examples`](https://github.com/frank-lang/frank/tree/master/examples) — Frank programs in the repository, including `choice.fk`, `polyChoice.fk`, `coroutines.fk` and `exception.fk`.

[^frank-paper]: Lindley, S., McBride, C., & McLaughlin, C. (2017). [Do Be Do Be Do](https://arxiv.org/pdf/1611.09259). *POPL 2017*. Introduces Frank and its bidirectional type-and-effect system; the title puns on Frank Sinatra and the interleaving of do-notation with effect handling.

### Effekt (2017)

[Effekt](https://effekt-lang.org/)[^effekt-lang] is primarily a research language from the
University of Tübingen (Brachthäuser & Ostermann)[^effekt-paper]. Algebraic
effects are termed *requirements*. A function declares which requirements it
needs; the caller must satisfy them; this can be done either by passing a
requirement (effect) handler it already holds or by wrapping the call to a function in a
fresh effect handler that supplies the requirement. This gives effects a contract-like
nature where effects in a callee are *required* and effects in the caller are
*provided*. The capability-passing style makes effects composable. Effekt
compiles to JavaScript, LLVM and several other backends.

[^effekt-lang]: [effekt-lang.org](https://effekt-lang.org/)
[^effekt-paper]: Brachthäuser, J. I., Schuster, P., & Ostermann, K. (2020). [Effekt: Capability-Passing Style for Type- and Effect-Safe, Extensible Effect Handlers in Scala](https://pl.cs.uni-tuebingen.de/publications/brachthaeuser19effekt/). *Journal of Functional Programming*, 2020.

<!-- ### WebAssembly (target, not a source language) (2017 / 2021)
-->

### Unison (2019)

In [Unison](https://www.unison-lang.org/)[^unison-lang], effects are called "abilities"[^unison-abilities].

A function type `I ->{A, B} O` means the function takes input of type `I`, may
use abilities `A` and `B`, and produces an output of type `O`. Abilities are
polymorphic through ordinary type variables: a higher-order function like `map`
need not name the abilities its function argument uses, because they flow through
a type variable, so `map : (a ->{g} b) -> List a ->{g} List b` works for any
ability set `g`. The design follows Frank (described above), with some differences
that the language reference lists.

Handlers are written with `handle ... with` blocks that pattern-match on
requests, much like in Eff. Each effect arm receives the continuation `k` of
the paused computation; with multi-shot continuations, `k` can be invoked more
than once, enabling patterns like backtracking.

Unison is perhaps best known as a content-addressed language where code is stored by hash rather than by name, but the ability system is a fully worked-out part of the language from the start.

[^unison-lang]: [unison-lang.org](https://www.unison-lang.org/) — the Unison language website.
[^unison-abilities]: Unison's ability system is documented in full in the [language reference](https://www.unison-lang.org/docs/language-reference/abilities-and-ability-handlers/).

<!-- ### MoonBit (2022) -->

### Verse (Epic Games) (2022)

[Verse](https://dev.epicgames.com/documentation/en-us/uefn/verse-language-reference)
is Epic Games' programming language. Effects appear as angle-bracket specifiers in function signatures:
`<converges>`, `<computes>`, and `<transacts>` are mutually exclusive tiers of
purity; additive specifiers such as `<decides>` mark functions that
may fail and combine with effect specifiers. Failure is a first-class
control-flow mechanism: a `<decides>` function must also be `<transacts>`, so
that the runtime can undo its effects if a failure occurs.[^verse-calculus] The
set of effects is closed,
built-in and not in any way user-extensible.

[^verse-calculus]: Augustsson, L., Breitner, J., Claessen, K., Jhala, R., Peyton Jones, S., Shivers, O., Steele Jr., G. L., & Sweeney, T. (2023). [The Verse Calculus: A Core Calculus for Deterministic Functional Logic Programming](https://simon.peytonjones.org/assets/pdfs/verse-icfp23.pdf). *Proc. ACM Program. Lang. 7 (ICFP)*, Article 203. The paper formalises the language's core, where failure and choice replace boolean conditions. Its conclusion mentions Verse's statically checked effect system, in which all effects must be transactional, so a failing `if` condition rolls back its store effects.

### Mainstream languages with one or two hard-wired effects

The effects and effect-like constructs in the following languages are unlike the
full effect systems seen so far, but a quick survey shows how basic effects can
exist without entire type or runtime systems to support them.

- **Java** — checked exceptions (an exception effect in the signature)
- **C++** — `noexcept` (function will not throw), `constexpr` (evaluable at compile time, implies purity)
- **D** — `pure` (no global side effects), `nothrow` (will not throw), `@nogc` (will not allocate on the garbage-collected heap)
- **Swift** — `throws` (may raise an error, caller must handle or propagate), `async` (may suspend, caller must `await`)
- **Kotlin** — `suspend` (may pause and resume without blocking a thread; implemented as a CPS transform, so a `suspend` function can only be called from another `suspend` function or a coroutine builder)
- **C# / JavaScript / Python / Rust** — `async` / `await`[^async-design] are language
  keywords, not library functions. `async` marks a function as asynchronous and
  `await` suspends it at a call site until the result is ready. A function that
  uses `await` must itself be `async`, so the annotation propagates up the call
  stack — the colouring problem in practice.[^colour]

[^async-design]: Gray, G., Krishnamurthi, S., & Crichton, W. (2026). [A Design Space Exploration of Async/Await](https://arxiv.org/abs/2608.20677). *PACMPL* 10, OOPSLA2. A systematic survey of how `async`/`await` is designed across languages and the trade-offs involved.
[^colour]: Nystrom, B. (2015). [What Color is Your Function?](https://journal.stuffwithstuff.com/2015/02/01/what-color-is-your-function/) The canonical blog post naming the function-colouring problem.

| Language | Effects typed | Monads | Multi-shot continuations | Row polymorphic | Capability / ability | Algebraic effect handling |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| ***monadic*** | | | | | | |
| Haskell | ● | ● | | | | |
| F* | ● | ● | | | | |
| ***algebraic effect handlers*** | | | | | | |
| OCaml 5 | | | | | | ● |
| Links | ● | | ● | ● | | ● |
| Koka | ● | | ● | ● | | ● |
| Eff | ● | | ● | | | ● |
| Ante | ● | | | | | ● |
| Frank | ● | | ● | ● | ● | ● |
| Effekt | ● | | ● | | ● | ● |
| Unison | ● | | ● | | ● | ● |

With reference to the *Multi-shot continuations* column:

- **Multi-shot** means that a handler may resume the same continuation more than
  once, as the backtracking `choose` in the subset-sum example does.
- **OCaml 5 and Ante** are one-shot: a continuation can be resumed at most once,
  so they cannot express that example directly.
- **What the column records:** every language in the handler group gives its
  handlers a resumable continuation, so the column shows how many times it may be
  resumed, not whether it exists.
- **Haskell** is left blank because GHC's delimited-continuation primitives (added
  in 9.6) are low-level building blocks for libraries and not a feature of
  ordinary Haskell code.

## Takeaways

It's interesting to note that the majority of effect systems surveyed have
algebraic effect handling built into them. The algebraic nature of such systems
makes the composition of effects easy because each effect is performed at its
call site and handled by the closest enclosing handler, after which program
execution resumes suitably; one does not have to
separately track or reason about where and how an effect is
applied and what the program will do next. This is a major advantage of using
such effect systems, on top of strong type systems. Effect types become
declarative and the handlers do the work of actually carrying out the effect.
They can be easily swapped for a different version with the overall type of the
effect remaining the same.

This has been a whirlwind introduction to effects and a very quick survey of
the landscape of languages incorporating them. There are quite a few interesting papers
on the computational theory underpinning effects;
I will work on putting some content on that soon.

## Acknowledgements

I used Claude (Sonnet 5.5) to come up with the diagrams, check for errors in the
language of the text and create the code samples for Frank, Links, Eff and,
partly, Koka. The citations were added and checked using it too.

## Sources

### Background: logic, types and continuations

- [Program Logics lecture notes (Leroy, Collège de France, 2020–2021)](https://xavierleroy.org/CdF/2020-2021/)
- [Hoare Logic notes (Gordon, Cambridge)](https://www.cl.cam.ac.uk/archive/mjcg/HL/Notes/Notes.pdf)
- [Separation Logic (O'Hearn, 2019)](https://dl.acm.org/doi/epdf/10.1145/3211968)
- [Software Model Checking (Jhala & Majumdar, 2009)](https://dl.acm.org/doi/pdf/10.1145/1592434.1592438)
- [Type and Effect Systems (Nielson & Nielson, 1999)](http://web.cs.ucla.edu/~palsberg/tba/papers/nielson-nielson-csd99.pdf)
- [Integrating Functional and Imperative Programming (Gifford & Lucassen, 1986)](https://doi.org/10.1145/319838.319848)
- [Polymorphic Type, Region and Effect Inference (Talpin & Jouvelot, 1992)](https://doi.org/10.1017/S0956796800000393)
- [The Principal Type-Scheme of an Object in Combinatory Logic (Hindley, 1969)](https://doi.org/10.1090/S0002-9947-1969-0253905-6)
- [A Theory of Type Polymorphism in Programming (Milner, 1978)](https://doi.org/10.1016/0022-0000(78)90014-4)
- [Hindley–Milner type system (Wikipedia)](https://en.wikipedia.org/wiki/Hindley%E2%80%93Milner_type_system)
- [Abstracting Control (Danvy & Filinski, 1990)](https://doi.org/10.1145/91556.91622)
- [An Argument Against call/cc (Kiselyov)](http://okmij.org/ftp/continuations/against-callcc.html)
- [Polymorphic Delimited Continuations (Asai & Kameyama, 2007)](https://doi.org/10.1007/978-3-540-76637-7_16)

### Algebraic effects and handlers

- [Algebraic Operations and Generic Effects (Plotkin & Power, 2003)](https://doi.org/10.1023/A:1023064908962)
- [Handlers of Algebraic Effects (Plotkin & Pretnar, 2009)](https://doi.org/10.1007/978-3-642-00590-9_7)
- [Programming with Algebraic Effects and Handlers (Bauer & Pretnar, 2015)](https://doi.org/10.1016/j.jlamp.2014.02.001)
- [An Introduction to Algebraic Effects and Handlers (Pretnar, MFPS 2015)](https://www.eff-lang.org/handlers-tutorial.pdf)
- [Effects and handlers Rosetta stone (GitHub)](https://github.com/effect-handlers/effects-rosetta-stone)

### Languages and libraries

**FX**

- [Report on the FX Programming Language (Gifford, Jouvelot, Sheldon & O'Toole, 1991)](https://groups.csail.mit.edu/cgs/pubs/fx91-report.pdf)

**Haskell**

- [Extensible Effects: An Alternative to Monad Transformers (Kiselyov, Sabry & Swords, 2013)](https://doi.org/10.1145/2503778.2503791)
- [polysemy (Hackage)](https://hackage.haskell.org/package/polysemy)
- [fused-effects (Hackage)](https://hackage.haskell.org/package/fused-effects)
- [effectful (Hackage)](https://hackage.haskell.org/package/effectful)
- [bluefin (Hackage)](https://hackage.haskell.org/package/bluefin)
- [eff (GitHub, Alexis King)](https://github.com/lexi-lambda/eff)
- [GHC proposal #0313: delimited continuation primops](https://github.com/ghc-proposals/ghc-proposals/blob/master/proposals/0313-delimited-continuation-primops.rst)
- [`IO` in `System.IO` (Hackage, base)](https://hackage.haskell.org/package/base/docs/System-IO.html#t:IO)
- [Control.Monad.ST (Hackage, base)](https://hackage.haskell.org/package/base/docs/Control-Monad-ST.html)
- [Lazy Functional State Threads (Launchbury & Peyton Jones, 1994)](https://doi.org/10.1145/178243.178246)
- [Control.Monad.State (Hackage, mtl)](https://hackage.haskell.org/package/mtl/docs/Control-Monad-State.html)
- [State Monad (Haskell wiki)](https://wiki.haskell.org/State_Monad)

**OCaml 5**

- [OCaml manual: Effect handlers (one-shot restriction)](https://ocaml.org/manual/5.5/effects.html)
- [Concurrent Programming with Effect Handlers (ocaml-effects-tutorial, GitHub)](https://github.com/ocaml-multicore/ocaml-effects-tutorial)
- [effects-examples (GitHub)](https://github.com/ocaml-multicore/effects-examples)
- [Retrofitting Effect Handlers onto OCaml](https://arxiv.org/pdf/2104.00250)
- [Unhandled: a static checker for OCaml 5 (OCaml discuss)](https://discuss.ocaml.org/t/unhandled-a-static-checker-for-unhandled-effects-in-ocaml-5-and-a-negative-result/18474)

**Scala**

- [Comparing effect systems in Scala: Kyo, Gears, and Ox](https://virtuslab.com/blog/scala/comparing-effect-systems-in-scala-kyo-gears-and-ox)
- [Introduction to Scala 3's Capture Checking](https://virtuslab.com/blog/scala/introduction-to-scala-3-checking)
- [Capture checking (Scala 3 reference)](https://docs.scala-lang.org/scala3/reference/experimental/cc.html)
- [Effects as Capabilities (Rinaudo)](https://nrinaudo.github.io/articles/capabilities.html)
- [Cats Effect](https://typelevel.org/cats-effect/)
- [ZIO](https://zio.dev/)
- [Kyo](https://getkyo.io/)
- [Ox](https://github.com/softwaremill/ox)
- [Gears](https://github.com/lampepfl/gears)

**Links**

- [Row-based Effect Types for Database Integration (Links)](https://www.research.ed.ac.uk/en/publications/row-based-effect-types-for-database-integration/)
- [Liberating Effects with Rows and Handlers (Hillerström & Lindley, 2016)](https://homepages.inf.ed.ac.uk/slindley/papers/links-effect.pdf)
- [Effect handlers via generalised continuations (Hillerström, Lindley & Atkey, 2020)](https://doi.org/10.1017/S0956796820000040)
- [Links handler examples (GitHub)](https://github.com/links-lang/links/tree/master/examples/handlers)
- [links-tutorial (GitHub)](https://github.com/links-lang/links-tutorial)
- [Links release notes (CHANGES.md)](https://github.com/links-lang/links/blob/master/CHANGES.md)

**Idris**

- [Programming and Reasoning with Algebraic Effects and Dependent Types (Brady, 2013)](https://doi.org/10.1145/2500365.2500581)
- [A tutorial on structuring Idris 2 applications using Control.App](https://github.com/idris-lang/Idris2/blob/main/docs/source/app/index.rst)
- [Control.App (Idris 2 documentation)](https://idris2.readthedocs.io/en/latest/app/index.html)

**Nim**

- [Nim](https://nim-lang.org/)
- [Nim manual: effect system](https://nim-lang.org/docs/manual.html)

**Rust**

- [Announcing the Keyword Generics Initiative](https://blog.rust-lang.org/inside-rust/2022/07/27/keyword-generics/)
- [Extending Rust's Effect System](https://blog.yoshuawuyts.com/extending-rusts-effect-system/)
- [Keyword Generics Initiative (GitHub)](https://github.com/rust-lang/keyword-generics-initiative)
- [RFC 3513: `gen` blocks](https://rust-lang.github.io/rfcs/3513-gen-blocks.html)
- [`gen` blocks tracking issue #117078](https://github.com/rust-lang/rust/issues/117078)

**F\***

- [F*](https://fstar-lang.org/)
- [Dijkstra monads for free (F*)](https://arxiv.org/pdf/1608.06499)
- [Dependent Types and Multi-Monadic Effects in F* (Swamy et al., 2016)](https://doi.org/10.1145/2837614.2837655)

**Koka**

- [Koka: Programming with Row Polymorphic Effect Types (Leijen, 2014)](https://doi.org/10.4204/EPTCS.153.8)
- [Type Directed Compilation of Row-Typed Algebraic Effects (Leijen, 2017)](https://doi.org/10.1145/3009837.3009872)
- [Koka documentation](https://koka-lang.github.io/koka/doc/index.html)
- [The Koka Programming Language (book)](https://koka-lang.github.io/koka/doc/book.html)
- [Koka handler samples (GitHub)](https://github.com/koka-lang/koka/tree/dev/samples/handlers)

**Eff**

- [Eff](https://www.eff-lang.org/)
- [Eff: installation and usage](https://github.com/matijapretnar/eff/#installation--usage)
- [Eff examples (GitHub)](https://github.com/matijapretnar/eff/tree/master/examples)

**Ante**

- [Ante](https://antelang.org/)
- [Ante — Why Algebraic Effects?](https://antelang.org/blog/why_effects/)

**Frank**

- [Do Be Do Be Do (Lindley, McBride & McLaughlin, 2017)](https://arxiv.org/pdf/1611.09259)
- [Frank (GitHub)](https://github.com/frank-lang/frank)
- [Frank examples (GitHub)](https://github.com/frank-lang/frank/tree/master/examples)

**Effekt**

- [Effekt](https://effekt-lang.org/)
- [Effekt: Capability-Passing Style for Type- and Effect-Safe, Extensible Effect Handlers in Scala (Brachthäuser, Schuster & Ostermann, JFP 2020)](https://doi.org/10.1017/S0956796820000027)

**Unison**

- [Unison](https://www.unison-lang.org/)
- [Unison: abilities and ability handlers](https://www.unison-lang.org/docs/language-reference/abilities-and-ability-handlers/)

**Verse**

- [Verse language reference (Epic Games)](https://dev.epicgames.com/documentation/en-us/uefn/verse-language-reference)
- [The Verse Calculus: A Core Calculus for Deterministic Functional Logic Programming (Augustsson et al., 2023)](https://simon.peytonjones.org/assets/pdfs/verse-icfp23.pdf)
- [Book of Verse: Effects](https://verselang.github.io/book/13_effects/)

### Mainstream languages and async/await

- [A Design Space Exploration of Async/Await (Gray, Krishnamurthi & Crichton, 2026)](https://arxiv.org/abs/2608.20677)
- [What Color is Your Function? (Nystrom, 2015)](https://journal.stuffwithstuff.com/2015/02/01/what-color-is-your-function/)
