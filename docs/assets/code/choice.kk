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

fun run-search( xs : list<int>, target : int ) : div list<list<int>>
  with handler
    return(x) []
    ctl choose(ys)
      fun branches ( zs: list<int>) : div list<list<int>>
        match zs
          Nil -> []
          Cons (z, rest) -> resume ((z, rest)) ++ branches (rest)
      branches(ys)

    ctl fail()
      []

    ctl succeed(solution)
      [solution]

  search(xs, [], target)

fun main()
  val l = [5, 20, 35, 1, 0, 22, 8, 15, 45, 73, 90, 64]
  println(l.show)
  println("first solution: " ++ run-search-first(l, 100).show)

  val solutions = run-search(l, 100)
  println("solutions for target=100: " ++ solutions.length.show)
  solutions.foreach fn(s) println(s.show)
