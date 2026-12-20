# Closure

|                       |                                                                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **_Description:_**    | An anonymous function, often called a lambda function, which accepts parameters and _closes over_ (i.e., uses) variables from outside its scope |
| **_Annotation:_**     | `closure`                                                                                                                                       |
| **_Literal Syntax:_** | `{\|args\| expressions }` where `\|args\|` is optional.                                                                                         |
| **_Casts:_**          | N/A                                                                                                                                             |
| **_See also:_**       | [Types of Data - Closures](/book/types_of_data.md#closures)                                                                                     |

Closures are used in Nu extensively as parameters to iteration style commands like `each`, `where`, and `reduce`, to name but a few. A closure acts like a custom command that can be invoked either explicitly or by other commands. Closures can take parameters, return values and be passed to commands, either builtin or custom.

## Language Notes

1. A closure can be directly invoked using the [`do`](/commands/docs/do.md) command.

   ```nu
   do {|a,b| $a + $b } 34 8
   # => 42
   ```

   `do --capture-errors` (`-c`) changes how an external command that fails inside the closure is handled. Without the flag, the commands after `do` receive the external's output as it streams, and the non-zero exit code is reported afterward. With it, `do` waits for the external to finish, and if it exited with a non-zero code, the pipeline stops with a `nu::shell::non_zero_exit_code` error before anything downstream sees the output:

   ```nu
   try { do { ^nu -c "print out; exit 3" } | lines | each { print $"got ($in)" } | ignore } catch {|err| $"failed with ($err.exit_code)" }
   # => got out
   # => failed with 3
   try { do -c { ^nu -c "print out; exit 3" } | lines | each { print $"got ($in)" } | ignore } catch {|err| $"failed with ($err.exit_code)" }
   # => failed with 3
   ```

   The flag has no effect on errors from Nushell commands, which stop the pipeline either way. Don't combine it with [`complete`](/commands/docs/complete.md). The error comes before `complete` can record the exit code, so use plain `do` there.

1. The `|args|` list can also contain 0 arguments (`||`) or more than one argument `|arg1,arg2|`

1. When there are 0 arguments, the `||` is optional as long as the closure cannot be mistaken for a record (which also uses the curly-brace style).

   - An empty (no-op) closure can be represented as `{||}`
   - Empty braces, `{}`, are an empty record where a value is expected, as in `let x = {}` or for a `record` or `any` parameter. Where a command expects a closure, `{}` is an empty closure instead. An empty closure returns its input, so `[1 2 3] | each {}` passes the items through unchanged.
   - Braces holding only a variable or expression, such as `{$a}`, are a closure, not a record. See [No field shorthand](record.md#no-field-shorthand).

1. As in other languages with closures, an important feature is their ability to "close over" variables from the parent scope and use their values even after the parent's scope has ended.

   In the following example:

   - `create_greeter` is a custom command that returns a closure
   - It accepts a `$greeting` argument
   - When the `create_greeter` command's block ends, the `$greeting` variable is out of scope
   - However, the closure that is returned has "captured" the value represented by `$greeting` and can still access it later when the closure itself is called.

   ```nu
   def create_greeter [ greeting: string ]: nothing -> closure {
     {|name| $"($greeting), ($name)" }
   }

   let greet = create_greeter "Hello"
   # Invoke the closure with `do`
   do $greet Dalija
   # => Hello, Dalija
   do $greet Ryan
   # => Hello, Ryan

   # Redefine greet with a new greeting
   let greet = create_greeter "Aloha"
   do $greet Kai
   # => Aloha, Kai
   ```

   Note that the `create_greeter` only needs to be defined once.

1. There are some restrictions on the kind of external values that can be closed over. Only immutable variables like those created with the `let` keyword or parameters to a custom command can be captured in a closure. Mutable variables created with the `mut` keyword cannot be captured in a closure. However, you can mutate an `$env` variable if used by the `--env` flag passed to the `do` keyword.

   If we try to create a closure that attempts to capture a mutable variable we get a compile error:

   ```nu
   if true {
     mut x = 9
     do {|p| $p + $x }
   }
   # => Error: nu::parser::expected_keyword
   # =>
   # =>   × Capture of mutable variable.
   # =>    ╭─[repl_entry #1:3:16]
   # =>  2 │   mut x = 9
   # =>  3 │   do {|p| $p + $x }
   # =>    ·                ─┬
   # =>    ·                 ╰── capture of mutable variable
   # =>  4 │ }
   # =>    ╰────
   ```

1. You cannot pass a closure to an external command; they are reserved only for Nu usage.

1. As with other types, you can also assign a closure to a variable, and closures can be included as values in a list or record.

   ```nu
   let c = {|x| $x + 1 }
   do $c 1
   # => 2
   ```

   ```nu
   let c = [ {|x| $x + 1 } {|x| $x + 2 } ]
   do $c.1 1
   # => 3
   ```

1. Each closure call counts toward `$env.config.recursion_limit` (default 50), the same as a custom command call. A closure that keeps calling itself stops with an error instead of overflowing the stack:

   ```nu
   let M = {|x| do $x $x}; do $M $M
   # => Error: nu::shell::recursion_limit_reached
   # =>
   # =>   × Recursion limit (50) reached
   # =>    ╭─[repl_entry #1:1:9]
   # =>  1 │ let M = {|x| do $x $x}; do $M $M
   # =>    ·         ───────┬──────
   # =>    ·                ╰── This called itself too many times
   # =>    ╰────
   ```

   A custom command that calls itself from inside a closure (for example from `each` or `do`) uses two levels of the limit for each step, so with the default limit it stops at about 25 levels instead of 50. Raise `$env.config.recursion_limit` in your config if you need more.

   Every closure call counts, whether `do` runs the closure, a command such as `each` or `where` runs it for you, or a [hook](/book/hooks.md) runs it. The limit must be greater than 1. Setting it to 1 or less is rejected with "expected an int greater than 1", and the old value stays.

1. You can also use [pipeline input as `$in`](/book/pipelines.md#pipeline-input-and-the-special-in-variable) in most closures instead of providing an explicit parameter. For example:

   ```nu
   1..5 | each { print $in }
   # => 1
   # => 2
   # => 3
   # => 4
   # => 5
   # => ╭────────────╮
   # => │ empty list │
   # => ╰────────────╯
   ```

1. You can also pass closures themselves into a pipeline assuming the next command knows how to consume it. For example, the `do` example can be rewritten as:

   ```nu
   {|a,b| $a + $b} | do $in 34 8
   # => 42
   ```

1. As seen above, closures can be returned from a custom command. They can also be returned from another closure.

   ```nu
   do {|| {|| 3 }} | do $in
   # => 3
   ```

1. As closures are closely related to functions or commands, their parameters can be typed.

   ```nu
   do {|a:int,b:int| $a + $b } 34 8
   # => 42
   ```

   Closure parameters can also be optional (`b?`), have a default value (`c = 5`), or collect the remaining arguments (`...rest`), as the positional parameters of a [custom command](/book/custom_commands.md) can:

   ```nu
   do {|a, b?, c = 5, ...rest| {a: $a, b: $b, c: $c, rest: $rest} } 1 | to nuon
   # => {a: 1, b: null, c: 5, rest: []}
   do {|a, b?, c = 5, ...rest| {a: $a, b: $b, c: $c, rest: $rest} } 1 2 3 4 5 | to nuon
   # => {a: 1, b: 2, c: 3, rest: [4, 5]}
   ```

   A missing required argument is a `nu::shell::missing_parameter` error. Extra arguments with no `...rest` parameter to take them are ignored.

   A parameter can also be a [pattern](../../declarations.md#destructuring) that takes a record or list apart:

   ```nu
   [[name size]; [a.txt 12] [b.txt 30]] | each {|{$name, $size}| $"($name): ($size)" } | to nuon
   # => ["a.txt: 12", "b.txt: 30"]
   ```

## Common commands that can be used with a `closure`

- [`all`](/commands/docs/all.md)
- [`any`](/commands/docs/any.md)
- [`collect`](/commands/docs/collect.md)
- [`do`](/commands/docs/do.md)
- [`each`](/commands/docs/each.md)
- [`explain`](/commands/docs/explain.md)
- [`group-by`](/commands/docs/group-by.md)
- [`interleave`](/commands/docs/interleave.md) (see [`interleave`](../../filters/changing_data.md#interleave))
- [`items`](/commands/docs/items.md)
- [`par-each`](/commands/docs/par-each.md)
- [`reduce`](/commands/docs/reduce.md)
- [`skip until`](/commands/docs/skip_until.md)
- [`skip while`](/commands/docs/skip_while.md)
- [`take until`](/commands/docs/take_until.md)
- [`take while`](/commands/docs/take_while.md)
- [`tee`](/commands/docs/tee.md)
- [`update`](/commands/docs/update.md)
- [`upsert`](/commands/docs/upsert.md)
- [`where`](/commands/docs/where.md)
- [`zip`](/commands/docs/zip.md)

### Examples of using closures

Here are a few select, concise examples to illustrate the broad use of closures with some of the aforementioned common Nushell commands:

The `each` command iterates over input, applying a closure to transform each item.

```nu
[1 2 3] | each {|num| $num * 10 }
# => ╭───┬────╮
# => │ 0 │ 10 │
# => │ 1 │ 20 │
# => │ 2 │ 30 │
# => ╰───┴────╯
```

The `where` command filters data based on the result of a closure (true: keep, false: reject).

```nu
1..100 | where {|num| $num > 80 and $num < 86 }
# => ╭───┬────╮
# => │ 0 │ 81 │
# => │ 1 │ 82 │
# => │ 2 │ 83 │
# => │ 3 │ 84 │
# => │ 4 │ 85 │
# => ╰───┴────╯
```

The `sort-by` command sorts a list or table. The closure determines and returns the sort key.

```nu
["apple" "banana" "kiwi"] | sort-by {|fruit_name| $fruit_name | str length }
# => ╭───┬────────╮
# => │ 0 │ kiwi   │
# => │ 1 │ apple  │
# => │ 2 │ banana │
# => ╰───┴────────╯
```

The `reduce` command processes a list to accumulate a single result. The closure defines how to combine the current item with the (intermediate) accumulated value. It receives the current item first and the accumulated value second.

```nu
[1 2 3 4] | reduce {|current_value, accumulator| $accumulator + $current_value }
# => 10
```
