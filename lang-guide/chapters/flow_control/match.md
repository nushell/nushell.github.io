# `match`

`match` compares a value against a list of patterns, top to bottom, and evaluates the arm of the first pattern that matches. Like `if`, it is an expression: its result is the value of the chosen arm, so it can be assigned or piped.

```text
match <value> {
  <pattern> => <expression>
  <pattern> if <condition> => <expression>
  ...
}
```

See also: [`match` command help](/commands/docs/match.md) and [Control Flow - `match`](/book/control_flow.md#match) in the Book.

```nu
[1 5 12 -3] | each {|n|
  match $n {
    1 | 2 | 3 => 'small'
    4..10 => 'medium'
    $x if $x < 0 => 'negative'
    _ => 'large'
  }
}
# => ╭───┬──────────╮
# => │ 0 │ small    │
# => │ 1 │ medium   │
# => │ 2 │ large    │
# => │ 3 │ negative │
# => ╰───┴──────────╯
```

## Patterns

| Pattern                                              | Matches                                                                          |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| `3`, `'text'`, `true`, `null`, `1sec`, `5kb`         | A value equal to the literal. A bare word such as `foo` is a string.             |
| `1..10`, `5..`, `1..<5`                              | Any number between the ends of the range                                         |
| `(40 + 2)`, `($some_const)`                          | The value of a parse-time constant expression                                    |
| `$name`                                              | Any value, and binds it to `$name` for the guard and the arm                     |
| `_`                                                  | Any value (catch-all)                                                            |
| `p1 \| p2`                                           | Either pattern. Variables of the other alternative are `null`                    |
| `[$a, $b]`, `[]`                                     | A list with exactly that many items                                              |
| `[$first, ..$rest]`, `[.., $last]`, `[$a, ..$m, $z]` | A list with at least the listed items; `..$rest` binds the items `..` stands for |
| `{name: $n, type: file}`                             | A record that has at least these fields, with matching values                    |
| `{$name}`                                            | Shorthand for `{name: $name}`                                                    |
| `{"first name": $n}`                                 | A field whose name needs quotes                                                  |
| `{name: $n, size: $s?}`, `[$a, $b?]`                 | The same, but `$s` or `$b` is `null` when the field or item is missing           |
| `{$host, $port = 80}`                                | The same, but `$port` is `80` when the field is missing                          |
| `{$name, ..$rest}`                                   | A record with a `name` field; `..$rest` binds a record of the other fields       |

List and record patterns can be nested, and a pattern can be followed by an `if` guard. `let`, `mut`, `const`, `for` and closure parameters take list and record patterns too. See [Destructuring](../declarations.md#destructuring).

## Language Notes

1. Arms are separated by commas or newlines. An arm's result is a single expression. Use a block (`{ ... }`) for several statements:

   ```nu
   match 3 {
     1 => 'one'
     2 => 'two'
     $n => {
       let doubled = $n * 2
       $"($n) doubled is ($doubled)"
     }
   }
   # => 3 doubled is 6
   ```

1. If no arm matches, `match` evaluates to `nothing`. End with `_ => ...` when every value must be handled.

   ```nu
   match 42 { 1 => 'one' } | describe
   # => nothing
   ```

1. A `$name` pattern always _binds_ a new variable. It never compares against an existing variable of the same name. The following matches `5`, not `1`:

   ```nu
   let expected = 1
   match 5 { $expected => $"matched ($expected)" }
   # => matched 5
   ```

   To compare against a runtime value, use a guard. To compare against a [`const`](../declarations.md), wrap it in parentheses:

   ```nu
   let expected = 1
   match 5 { $n if $n == $expected => 'expected', $n => $"unexpected ($n)" }
   # => unexpected 5
   ```

   ```nu
   const expected = 5
   match 5 { ($expected) => 'expected', _ => 'unexpected' }
   # => expected
   ```

1. Values are compared by type as well as value, so the string `"3"` does not match the integer `3`:

   ```nu
   match "3" { 3 => 'int', "3" => 'string' }
   # => string
   ```

   Ints and floats are the exception. They compare by numeric value, so the float `1.0` matches the pattern `1`:

   ```nu
   match 1.0 { 1 => 'int pattern', 1.0 => 'float pattern' }
   # => int pattern
   ```

   It works the other way around too, so `match 1 { 1.0 => ... }` takes that arm.

1. Durations, file sizes, dates and binary values can be literal patterns as well. They compare by value, not by how they are written, so `1000ms` matches `1sec`:

   ```nu
   [1000ms 5kb 2024-01-01 0x[ff]] | each {|v|
     match $v {
       1sec => 'one second'
       5000b => '5 kB'
       2024-01-01 => 'new year'
       0x[ff] => 'byte ff'
     }
   }
   # => ╭───┬────────────╮
   # => │ 0 │ one second │
   # => │ 1 │ 5 kB       │
   # => │ 2 │ new year   │
   # => │ 3 │ byte ff    │
   # => ╰───┴────────────╯
   ```

1. A range pattern matches any number between the ends of the range, so `1..3` matches `2.5`. With floats, neighboring patterns such as `0..9` and `10..99` leave a gap, and `9.5` matches neither. Use `..<` so that each range ends where the next one starts:

   ```nu
   [1 9.5 10 120] | each {|n| match $n { 0..<10 => 'one digit', 10..<100 => 'two digits', 100.. => 'more' } }
   # => ╭───┬────────────╮
   # => │ 0 │ one digit  │
   # => │ 1 │ one digit  │
   # => │ 2 │ two digits │
   # => │ 3 │ more       │
   # => ╰───┴────────────╯
   ```

   A range without a start begins at 0, so `..5` doesn't match `-1`, and the parser warns about it. Use a guard to match every number up to 5, as in `$n if $n <= 5`.

   A range with a step, such as `1..3..9`, is a parse error in a pattern. To match only the numbers such a range counts through, use a guard with a list: `$n if $n in [...(1..3..9)]`.

   Before Nushell 0.118, a range pattern matched only the numbers the range counts through, so `1..3` didn't match `2.5`.

1. A list pattern without `..` must have exactly as many items as the list:

   ```nu
   match [1 2 3] { [$a, $b] => 'two items', [$a, $b, $c] => 'three items' }
   # => three items
   ```

   Using the same variable twice doesn't check that the items are equal. The variable is bound to each item in turn and keeps the rightmost one, so `[$a, $a]` matches any two-item list. Compare the items in a guard instead:

   ```nu
   match [1 2] { [$a, $a] => $"same: ($a)" }
   # => same: 2
   ```

   ```nu
   match [1 2] { [$a, $b] if $a == $b => 'same', _ => 'different' }
   # => different
   ```

   ```nu
   match [1 2 3 4] { [$first, ..$rest] => {first: $first, rest: $rest} }
   # => ╭───────┬───────────╮
   # => │ first │ 1         │
   # => │       │ ╭───┬───╮ │
   # => │ rest  │ │ 0 │ 2 │ │
   # => │       │ │ 1 │ 3 │ │
   # => │       │ │ 2 │ 4 │ │
   # => │       │ ╰───┴───╯ │
   # => ╰───────┴───────────╯
   ```

1. `..` or `..$name` can stand anywhere in a list pattern, not only at the end. The items before it match the start of the list, the items after it match the end, and `..$name` binds whatever is left in between (an empty list when nothing is):

   ```nu
   match [1 2 3 4] { [$first, ..$middle, $last] => {first: $first, middle: $middle, last: $last} } | to nuon
   # => {first: 1, middle: [2, 3], last: 4}
   ```

   ```nu
   match [build test done] { [.., 'done'] => 'finished', _ => 'running' }
   # => finished
   ```

   A list pattern also takes a range of ints apart. There, `..$rest` binds a range:

   ```nu
   match 1..5 { [$first, ..$rest] => {first: $first, rest: $rest} } | to nuon
   # => {first: 1, rest: 2..5}
   ```

   A list pattern can hold only one `..`. A second one is a parse error, `` `..` can only be used once per list pattern``. Each nested list pattern gets its own, so `[[.., 2], ..]` is allowed.

1. A record pattern ignores extra fields, but every field it names must be present. Literal field values let you dispatch on a "tag" field:

   ```nu
   let events = [
     {type: click, x: 10, y: 20}
     {type: key, key: 'q'}
     {type: resize}
   ]
   $events | each {|e|
     match $e {
       {type: click, x: $x, y: $y} => $"click at ($x),($y)"
       {type: key, key: 'q'} => 'quit'
       {type: $t} => $"unhandled ($t)"
     }
   }
   # => ╭───┬──────────────────╮
   # => │ 0 │ click at 10,20   │
   # => │ 1 │ quit             │
   # => │ 2 │ unhandled resize │
   # => ╰───┴──────────────────╯
   ```

1. `?` after a variable makes its field optional, and `=` gives the field a default. `..$rest` collects the fields the pattern doesn't name:

   ```nu
   match {host: localhost} { {$host, $port = 80, $user?} => [$host $port $user] } | to nuon
   # => [localhost, 80, null]
   match {name: a.txt, size: 1, type: file} { {$name, ..$rest} => $rest } | to nuon
   # => {size: 1, type: file}
   ```

   In a list pattern, `?` works the same way, but `=` doesn't. A bare `=` there is the string `"="`, so `[$a, $b = 5]` matches a four-item list whose third item is `=`.

1. A guard is checked only after its pattern matches, and it can use the variables the pattern bound. If the guard is `false`, matching continues with the next arm:

   ```nu
   match [1, 2] { [$a, $b] if $a > $b => 'descending', [$a, $b] => 'ascending' }
   # => ascending
   ```

   The guard has to evaluate to a `bool`. Any other value, such as `1` or a string, stops the `match` with a `nu::shell::match_guard_not_bool` error when that arm is tried:

   ```nu
   match 5 { $n if 1 => 'yes', _ => 'no' }
   # => Error: nu::shell::match_guard_not_bool
   # =>
   # =>   × Match guard not bool
   # =>    ╭─[repl_entry #1:1:17]
   # =>  1 │ match 5 { $n if 1 => 'yes', _ => 'no' }
   # =>    ·                 ┬
   # =>    ·                 ╰── not a boolean expression
   # =>    ╰────
   # =>   help: Match guards should evaluate to a boolean
   ```

1. In an or-pattern (`p1 | p2`), the first alternative that matches wins. A variable that appears only in the alternatives that didn't match is set to `null`:

   ```nu
   match [1] { [$a, $b] | [$a] => {a: $a, b: $b} } | to nuon
   # => {a: 1, b: null}
   ```

   A guard after an or-pattern applies to the whole pattern, whichever alternative matched. When it is `false`, `match` moves on to the next arm:

   ```nu
   match 1 { 1 | 2 if false => 'guarded', _ => 'fell through' }
   # => fell through
   ```

1. To match on pipeline input, pass `$in` as the value:

   ```nu
   {name: 'nu', version: 116} | match $in { {$name, $version} => $"($name) 0.($version)" }
   # => nu 0.116
   ```
