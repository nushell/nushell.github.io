# Range

|                       |                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **_Description:_**    | Describes a range of values from a starting value to an ending value, with an optional stride.                            |
| **_Annotation:_**     | `range`                                                                                                                   |
| **_Literal Syntax:_** | `<start_value>..<end_value>` or `<start_value>..<second_value>..<end_value>`. E.g., `1..10`.                              |
| **_Casts:_**          | [`seq`](/commands/docs/seq.md) (see [Lists of numbers with `seq`](/book/working_with_lists.md#lists-of-numbers-with-seq)) |
| **_See also:_**       | [Types of Data - Ranges](/book/types_of_data.md#ranges)                                                                   |

## Additional Language Notes

1. Ranges are inclusive by default.

   Examples:

   - Values from 1 to 5 inclusive:

   ```nu
   1..5
   # => ╭───┬───╮
   # => │ 0 │ 1 │
   # => │ 1 │ 2 │
   # => │ 2 │ 3 │
   # => │ 3 │ 4 │
   # => │ 4 │ 5 │
   # => ╰───┴───╯
   ```

   `..=` spells the inclusive form out, as Rust does. `1..=5` is the same range as `1..5`. The `=` goes only on the last `..`, so `1..3..=9` and `..=3` are ranges, but `1..=3..9` is not. Nushell reads that word as the name of an external command.

   ```nu
   (1..=5) == (1..5)
   # => true
   1..3..=9 | each {} | to nuon
   # => [1, 3, 5, 7, 9]
   ```

1. In many programming languages, the _step_ (or interval) is specified. Nushell's range is inspired by more functional languages, where the second value is literally the second value that should be generated. The step is then automatically calculated as the distance between the first and second values.

   Example - Values from 1 to 10, striding with 2 (only odds):

   ```nu
   1..3..10
   # => ╭───┬───╮
   # => │ 0 │ 1 │
   # => │ 1 │ 3 │
   # => │ 2 │ 5 │
   # => │ 3 │ 7 │
   # => │ 4 │ 9 │
   # => ╰───┴───╯
   ```

   The step form also works with an exclusive end:

   ```nu
   1..3..<9 | each {} | to nuon
   # => [1, 3, 5, 7]
   ```

   The second value has to be above the start, because [ranges only count up](#counting-down).

1. Exclusive range - You can also use `..<` to have values up to, but not including, the range end.

   Values from 1 to 5 (exclusive):

   ```nu
   1..<5
   # => ╭───┬───╮
   # => │ 0 │ 1 │
   # => │ 1 │ 2 │
   # => │ 2 │ 3 │
   # => │ 3 │ 4 │
   # => ╰───┴───╯
   ```

1. Range values can be floats:

   ```nu
   (1.0)..(1.2)..(2.2)
   # => ╭───┬──────╮
   # => │ 0 │ 1.00 │
   # => │ 1 │ 1.20 │
   # => │ 2 │ 1.40 │
   # => │ 3 │ 1.60 │
   # => │ 4 │ 1.80 │
   # => │ 5 │ 2.00 │
   # => │ 6 │ 2.20 │
   # => ╰───┴──────╯
   ```

   Note: Parentheses (subexpressions) are not required in this example; they are simply used for readability.

   If any of the values is a float, the whole range is a float range. `1..2.5` starts at `1.0`:

   ```nu
   1..2.5 | each {} | to nuon
   # => [1.0, 2.0]
   ```

1. The start, second and end values can be variables or subexpressions, not just literals:

   ```nu
   let start = 2
   let end = 5
   $start..$end | each {} | to nuon
   # => [2, 3, 4, 5]
   let list = [a b c]
   0..<($list | length) | each {} | to nuon
   # => [0, 1, 2]
   ```

   The start can be negative, also in a command argument:

   ```nu
   -2..0 | each {} | to nuon
   # => [-2, -1, 0]
   [a b c d e] | slice -2.. | to nuon
   # => [d, e]
   ```

   Before Nushell 0.118, a command read an argument such as `-2..` as a flag, so it had to be written `(-2)..`.

1. The start, second and end values must be numbers. A range of strings or dates is a parse error:

   ```nu
   ("a")..("z")
   # => Error: nu::parser::operator_unsupported_type
   # =>
   # =>   × The '..' operator does not work on values of type 'string'.
   # =>    ╭─[repl_entry #1:1:1]
   # =>  1 │ ("a")..("z")
   # =>    · ──┬───┬
   # =>    ·   │   ╰── does not support 'string'
   # =>    ·   ╰── string
   # =>    ╰────
   ```

   Without the parentheses, `'a'..'z'` isn't a range at all. A quoted word runs to its last quote, so it is the single string `a'..'z` (see [Quotes inside a quoted word](/book/working_with_strings.md#quotes-inside-a-quoted-word)). For a sequence of letters, use [`seq char`](/commands/docs/seq_char.md), and for dates use [`seq date`](/commands/docs/seq_date.md).

   `seq char` includes both ends, and counts down when the start comes after the end. Each bound must be a single ASCII character, and anything else is an error. The characters follow ASCII order, so a run from uppercase to lowercase picks up the punctuation in between:

   ```nu
   seq char e a | str join
   # => edcba
   seq char Y b | str join
   # => YZ[\]^_`ab
   seq char é z
   # => Error: nu::shell::error
   # =>
   # =>   × seq char only accepts individual ASCII characters as parameters
   # =>    ╭─[repl_entry #1:1:10]
   # =>  1 │ seq char é z
   # =>    ·          ┬
   # =>    ·          ╰── input should be a single ASCII character
   # =>    ╰────
   ```

1. When no second value is given, the step is `1`. The exception is a float range whose start and end are less than `1` apart. Its step is based on the order of magnitude of the difference:

   ```nu
   0.1..0.3
   # => ╭───┬──────╮
   # => │ 0 │ 0.10 │
   # => │ 1 │ 0.20 │
   # => │ 2 │ 0.30 │
   # => ╰───┴──────╯
   ```

1. Ranges only count up. To count down, pipe the range to [`reverse`](/commands/docs/reverse.md). See [Counting down](#counting-down).

   ```nu
   1..5 | reverse | to nuon
   # => [5, 4, 3, 2, 1]
   ```

1. The start value is optional. The default start value is `0`.

   ```nu
   (..5) == (0..5)
   # => true
   ```

1. The end value is also optional. The default end value is infinite, so `1..` is an infinite range starting at 1:

   ```nu
   1.. | describe
   # => range
   ```

   Note: If you enter `1..` by itself at the prompt, Nushell starts listing its values. Interrupt the generation using <kbd>Ctrl</kbd>+<kbd>C</kbd>.

1. Ranges are lazy, meaning they do not generate their values until needed. You can use a range with no specified end point and combine it with a command that takes only the first n elements. For example, you could generate the numbers from 1 to 5 using:

   ```nu
   1.. | take 5
   # => ╭───┬───╮
   # => │ 0 │ 1 │
   # => │ 1 │ 2 │
   # => │ 2 │ 3 │
   # => │ 3 │ 4 │
   # => │ 4 │ 5 │
   # => ╰───┴───╯
   ```

1. Conversion - Spread a range to get a `list`:

   ```nu
   [...(1..5)] | describe
   # => list<int>
   ```

   The parentheses are needed. `[...1..5]` is a list that holds the string `...1..5`.

   A range stays a `range` when it is assigned to a variable or passed through `collect`. Filter commands such as `each`, `take` and `append` produce a list from it. The next section covers where a range can stand in for a list without a conversion.

## Ranges as lists

A range with an end works as input to commands that take a list, in a spread, and with `++`. It is also equal to the list it counts through:

```nu
1..5 | skip 1 | to nuon
# => [2, 3, 4, 5]
[0 ...(1..3) 9] | to nuon
# => [0, 1, 2, 3, 9]
(1..3) ++ [0] | to nuon
# => [1, 2, 3, 0]
(1..3) == [1 2 3]
# => true
```

A custom command with the input type `list<int>` accepts a range from the pipeline too:

```nu
def total []: list<int> -> int { math sum }
1..4 | total
# => 10
```

A parameter or variable annotated `list<int>` does not. Its type has to match, and a range is a `range`:

```nu
def total [numbers: list<int>] { $numbers | math sum }
total 1..4
# => Error: nu::parser::parse_mismatch_with_full_string_msg
# =>
# =>   × Parse mismatch: expected list<int>.
# =>    ╭─[repl_entry #2:1:7]
# =>  1 │ total 1..4
# =>    ·       ──┬─
# =>    ·         ╰── expected list<int>
# =>    ╰────
# =>   help: Check the syntax around this position — a typo, missing delimiter, or wrong separator is common.
total [...(1..4)]
# => 10
```

Some commands that work on tables or on single values, such as `transpose`, `join` and `str length`, still reject a range.

Before Nushell 0.118, spreading a range, `++` with a range, and piping one to commands such as `skip`, `reverse` or `window` were errors.

## Counting down

A range holds the numbers from its start up to its end. When the end is below the start, the range is empty. The parser warns about it when both ends are literals:

```nu
5..1
# => Warning: nu::parser::range_counts_up
# =>
# =>   ⚠ Ranges count up
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 5..1
# =>    · ──┬─
# =>    ·   ╰── this range is empty, since its end is below its start
# =>    ╰────
# =>   help: To count down, count up and reverse: `1..5 | reverse`.
# =>
# => ╭────────────╮
# => │ empty list │
# => ╰────────────╯
```

There is no warning when an end is a variable or an expression, or when the end is negative as in `1..-1`. Such a range is empty without any message, so `0..($n - 1)` holds nothing when `$n` is 0:

```nu
let n = 0
0..($n - 1) | each {} | to nuon
# => []
```

A second value below the start would make the step count down, which is an error:

```nu
let next = 8
10..$next..0
# => Error: nu::shell::range_counts_up
# =>
# =>   × Ranges count up
# =>    ╭─[repl_entry #2:1:1]
# =>  1 │ 10..$next..0
# =>    · ──────┬─────
# =>    ·       ╰── this range's step counts down
# =>    ╰────
# =>   help: To count down, count up and reverse: `1..5 | reverse`.
```

Before Nushell 0.118, `5..1` counted down from 5 to 1, `1..-1` held `1`, `0` and `-1`, and `10..8..0` counted down in steps of 2. Write `1..5 | reverse`, `-1..1 | reverse` and `0..2..10 | reverse` instead.

## Testing whether a number is in a range

[`in`](/lang-guide/chapters/operators.md#other-operators), `has` and a [`match` range pattern](/lang-guide/chapters/flow_control/match.md) ask whether a number lies between the two ends of the range. The number doesn't have to be one the range counts through:

```nu
2.5 in 1..3
# => true
3 in 1..<3
# => false
```

A range with a step is an error there, because it could mean either question. To ask whether counting the range reaches a number, spread it into a list:

```nu
7 in [...(1..3..9)]
# => true
4 in [...(1..3..9)]
# => false
```

## Ranges as positions

[`slice`](/commands/docs/slice.md), [`str substring`](/commands/docs/str_substring.md), [`bytes at`](/commands/docs/bytes_at.md), [`drop nth`](/commands/docs/drop_nth.md), [`str index-of --range`](/commands/docs/str_index-of.md) and [`detect columns --combine-columns`](/commands/docs/detect_columns.md) take a range of positions. Only in these commands does a negative number count back from the end of the input:

```nu
[a b c d e] | slice 1..-1 | to nuon
# => [b, c, d, e]
[a b c d e] | slice -3..-2 | to nuon
# => [c, d]
[a b c d e] | drop nth 1..-2 | to nuon
# => [a, e]
```

`slice`, `str substring`, `bytes at` and `drop nth` also follow the step of the range. The other two need one unbroken stretch, so they reject a range with a step.

```nu
[a b c d e] | slice 0..2..-1 | to nuon
# => [a, c, e]
"abcdef" | str substring 0..2..5
# => ace
```

## Range errors

Some ranges parse but can't be counted. Nushell reports them when the range is evaluated, not when it is parsed, so a bad range inside an `if` branch that never runs causes no error. A step that counts down has [its own error](#counting-down). The others all fail with this one, which underlines the value at fault:

```nu
1..1..5
# => Error: nu::shell::range_to_countable
# =>
# =>   × Can't convert range to countable values
# =>    ╭─[repl_entry #1:1:4]
# =>  1 │ 1..1..5
# =>    ·    ┬
# =>    ·    ╰── can't convert to countable values
# =>    ╰────
```

These ranges fail:

- The second value equals the start, as in `1..1..5`. The step would be zero.
- A float range starts at `inf`, `-inf` or `NaN` (`inf..5`), has a second value that isn't finite (`1..inf..5`), or ends at `NaN` (`1..2..NaN`). An end of `inf` is allowed and makes an endless range, like `1..`.
