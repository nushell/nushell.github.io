# Pipelines

One of the core designs of Nu is the pipeline, a design idea that traces its roots back decades to some of the original philosophy behind Unix. Just as Nu extends from the single string data type of Unix, Nu also extends the idea of the pipeline to include more than just text.

## Basics

A pipeline is composed of three parts: the input, the filter, and the output.

```nu
open Cargo.toml | update workspace.dependencies.base64 0.24.2 | save Cargo_new.toml
```

The first command, `open Cargo.toml`, is an input (sometimes also called a "source" or "producer"). This creates or loads data and feeds it into a pipeline. It's from input that pipelines have values to work with. Commands like [`ls`](/commands/docs/ls.md) are also inputs, as they take data from the filesystem and send it through the pipelines so that it can be used.

The second command, `update workspace.dependencies.base64 0.24.2`, is a filter. Filters take the data they are given and often do something with it. They may change it (as with the [`update`](/commands/docs/update.md) command in our example), or they may perform other operations, like logging, as the values pass through.

The last command, `save Cargo_new.toml`, is an output (sometimes called a "sink"). An output takes input from the pipeline and does some final operation on it. In our example, we save what comes through the pipeline to a file as the final step. Other types of output commands may take the values and view them for the user.

The `$in` variable will collect the pipeline into a value for you, allowing you to access the whole stream as a parameter:

```nu
[1 2 3] | $in.1 * $in.2
# => 6
```

## Multi-line pipelines

If a pipeline is getting a bit long for one line, you can enclose it within parentheses `()`:

```nu
let year = (
    "01/22/2021" |
    parse "{month}/{day}/{year}" |
    get year
)
```

Outside parentheses, a newline ends the pipeline unless the line ends with `|` or the next line starts with `|`. This works in scripts as well as at the prompt. Comment lines can sit between the stages, but a blank line ends the pipeline:

```nu
[3 1 2]
# sort the numbers
| sort
# keep the smallest
| first
# => 1
```

With a blank line before `| sort`, `sort` would start a new pipeline with no input, and Nushell would report "Command does not support nothing input".

Only a pipe carries a pipeline onto the next line. A line that ends with an operator, such as `let total = 1 +` followed by `2` on the next line, is an "Incomplete math expression" error. Put the expression in parentheses to split it:

```nu
let total = (1 +
    2)
$total
# => 3
```

## Assigning Pipeline Results with `let`

`let` can also be used as a stage in a pipeline. At the end of a pipeline, it stores the pipeline's result in a new variable:

```nu
ls | get name | let files
# Equivalent to:
let files = ls | get name
```

`let` passes its input through unchanged, so it can also be placed in the middle of a pipeline to name an intermediate value while the pipeline keeps going. (Because of this, a `let` at the end of a pipeline still displays the value in the REPL.)

```nu
"hello" | let msg | str length
# => 5
$msg
# => hello
```

In a pipeline, `let` takes only a name, so `[a b] | let x = $in` is an `assignment_requires_variable` error. A type annotation is allowed, and Nushell checks the input against it when the pipeline runs: `5 | let x: int` works, and `"a" | let x: int` fails with a type mismatch. `mut` and `const` can't be pipeline stages at all. `[a b] | mut x` is a "mut statement used in pipeline" error, which suggests writing `mut x = (value | ...)` instead.

## Semicolons

Take this example:

```nu
ls; "hello" | str uppercase
# => HELLO
```

Here, semicolons are used in conjunction with pipelines. When a semicolon is used, no output data is produced to be piped. As such, the `$in` variable will not work when used immediately after the semicolon.

- As there is a semicolon after `ls`, the command runs to completion and its output is discarded.
- `"hello" | str uppercase` is a normal pipeline. It runs, and as the final value, its contents are returned and displayed.

See: [Thinking in Nu -> Single Return Value per Expression](thinking_in_nu.html#single-return-value-per-expression)

## Pipeline Input and the Special `$in` Variable

Much of Nu's composability comes from the special `$in` variable, which holds the current pipeline input.

`$in` is particular useful when used in:

- Command or external parameters
- Filters
- Custom command definitions or scripts that accept pipeline input

### `$in` as a Command Argument or as Part of an Expression

Compare the following two command-lines that create a directory with tomorrow's date as part of the name. The following are equivalent:

Using subexpressions:

```nu
mkdir $'((date now) + 1day | format date '%F') Report'
```

or using pipelines:

```nu
date now                    # 1: today
| $in + 1day                # 2: tomorrow
| format date '%F'          # 3: Format as YYYY-MM-DD
| $'($in) Report'           # 4: Format the directory name
| mkdir $in                 # 5: Create the directory
```

While the second form may be overly verbose for this contrived example, you'll notice several advantages:

- It can be composed step-by-step with a simple <kbd>↑</kbd> (up arrow) to repeat the previous command and add the next stage of the pipeline.
- It's arguably more readable.
- Each step can, if needed, be commented.
- Each step in the pipeline can be [`inspect`ed for debugging](/commands/docs/inspect.html).

Let's examine the contents of `$in` on each line of the above example:

- On line 2, `$in` refers to the results of line 1's `date now` (a datetime value).
- On line 4, `$in` refers to tomorrow's formatted date from line 3 and is used in an interpolated string
- On line 5, `$in` refers to the results of line 4's interpolated string, e.g. '2024-05-14 Report'

Using `$in` in an argument doesn't take the input away from the command. `mkdir` ignores its pipeline input, so only the argument counts on line 5. A command that reads its input gets the value both ways:

```nu
[1 2 3] | append $in
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => │ 2 │ 3 │
# => │ 3 │ 1 │
# => │ 4 │ 2 │
# => │ 5 │ 3 │
# => ╰───┴───╯
```

### Pipeline Input in Filter Closures

Certain [filter commands](/commands/categories/filters.html) may modify the pipeline input to their closure in order to provide more convenient access to the expected context. For example:

```nu
1..10 | each {$in * 2}
```

Rather than referring to the entire range of 10 digits, the `each` filter modifies `$in` to refer to the value of the _current iteration_.

In most filters, the pipeline input and its resulting `$in` will be the same as the closure parameter. For the `each` filter, the following example is equivalent to the one above:

```nu
1..10 | each {|value| $value * 2}
```

However, some filters will assign an even more convenient value to their closures' input. The `update` filter is one example. The pipeline input to the `update` command's closure (as well as `$in`) refers to the _column_ being updated, while the closure parameter refers to the entire record. As a result, the following two examples are also equivalent:

```nu
ls | update name {|file| $file.name | str uppercase}
ls | update name {str uppercase}
```

With most filters, the second version would refer to the entire `file` record (with `name`, `type`, `size`, and `modified` columns). However, with `update`, it refers specifically to the contents of the _column_ being updated, in this case `name`.

### Pipeline Input in Custom Command Definitions and Scripts

See: [Custom Commands -> Pipeline Input](custom_commands.html#pipeline-input)

### When Does `$in` Change (and when can it be reused)?

- **_Rule 1:_** When used in the first position of a pipeline in a closure or block, `$in` refers to the pipeline (or filter) input to the closure/block.

  Example:

  ```nushell
  def echo_me [] {
    print $in
  }
  true | echo_me
  # => true
  ```

- **_Rule 1.5:_** This is true throughout the current scope. Even on subsequent lines in a closure or block, `$in` is the same value when used in the first position of _any pipeline_ inside that scope.

  Example:

  ```nu
  [ a b c ] | each {
    print $in
    print $in
    $in
  }
  # => a
  # => a
  # => b
  # => b
  # => c
  # => c
  # => ╭───┬───╮
  # => │ 0 │ a │
  # => │ 1 │ b │
  # => │ 2 │ c │
  # => ╰───┴───╯
  ```

  All three of the `$in` values are the same on each iteration, so each item is printed twice, and then the list of the returned values is displayed.

  Statements that come before the first `$in` of the scope get no input. Here `length` reads nothing, and only the `$in` after it has the list:

  ```nu
  [ a b c ] | do {
    print (length)
    $in | length
  }
  # => 0
  # => 3
  ```

  See [Pipeline Input](./custom_commands.md#pipeline-input) in Custom Commands for how to avoid this.

- **_Rule 2:_** When used anywhere else in a pipeline (other than the first position), `$in` refers to the previous expression's result:

  Example:

  ```nushell
  4               # Pipeline input
  | $in * $in     # $in is 4 in this expression
  | $in / 2       # $in is now 16 in this expression
  | $in           # $in is now 8.0
  # =>   8.0
  ```

- **_Rule 2.5:_** Inside a closure or block, Rule 2 usage occurs inside a new scope (a sub-expression) where that "new" `$in` value is valid. This means that Rule 1 and Rule 2 usage can coexist in the same closure or block.

  Example:

  ```nushell
  4 | do {
    print $in            # closure-scope $in is 4

    let p = (            # explicit sub-expression, but one will be created regardless
      $in * $in          # initial-pipeline position $in is still 4 here
      | $in / 2          # $in is now 16
    )                    # $p is the result, 8.0 - Sub-expression scope ends

    print $in            # At the closure-scope, the "original" $in is still 4
    print $p
  }
  # => 4
  # => 4
  # => 8.0
  ```

  The output comes from the 3 `print` statements.

  Again, this would hold true even if the command above used the more compact, implicit sub-expression form:

  Example:

  ```nushell
  4 | do {
    print $in                       # closure-scope $in is 4
    let p = $in * $in | $in / 2     # Implicit let sub-expression
    print $in                       # At the closure-scope, $in is still 4
    print $p
  }
  # => 4
  # => 4
  # => 8.0
  ```

- **_Rule 3:_** When used with no input, `$in` is null.

  Example:

  ```nushell
  # Input
  1 | do { $in | describe }
  # =>   int
  "Hello, Nushell" | do { $in | describe }
  # =>   string
  {||} | do { $in | describe }
  # =>   closure

  # No input
  do { $in | describe }
  # =>   nothing
  ```

* **_Rule 4:_** In a multi-statement line separated by semicolons, `$in` cannot be used to capture the results of the previous _statement_.

  This is the same as having no-input:

  ```nushell
  ls / | get name; $in | describe
  # => nothing
  ```

  Instead, simply continue the pipeline:

  ```nushell
  ls / | get name | $in | describe
  # => list<string> (stream)
  ```

### Best practice for `$in` in Multiline Code

While `$in` can be reused as demonstrated above, assigning its value to another variable in the first line of your closure/block will often aid in readability and debugging.

Example:

```nu
def "date info" [] {
  let day = $in
  print ($day | format date '%v')
  print $'... was a ($day | format date '%A')'
  print $'... was day ($day | format date '%j') of the year'
}

'2000-01-01' | date info
# =>  1-Jan-2000
# => ... was a Saturday
# => ... was day 001 of the year
```

### Collectability of `$in`

When a closure or block uses `$in` once, at the start of a pipeline, a stream passes through it item by item. This works with an endless stream:

```nu
1.. | each {|i| $i * 10 } | do { $in | first 3 } | to nuon
# => [10, 20, 30]
```

Nushell collects the stream first, waiting for its end and keeping all of it in memory, when the block uses `$in` more than once or as a value, as in `let x = $in`, `match $in` or `$in.0`. The difference shows in [`describe`](/commands/docs/describe.md):

```nu
1..3 | each {|i| $i } | do { $in | describe }
# => list<int> (stream)
1..3 | each {|i| $i } | do { let x = $in; $x | describe }
# => list<int>
```

The output of an external command also stays a byte stream, so it keeps its last newline in `$in | save` or `$in | hash md5`. `view ir { ... }` shows a `collect` instruction where a block collects its input.

Before Nushell 0.118, a block that used `$in` always collected its input. To collect a stream yourself, use the [`collect` command](/commands/docs/collect.html).

[Streaming and collecting input](./custom_commands.md#streaming-and-collecting-input) lists the places where Nushell collects a stream for you. `collect` waits for the end of the stream and keeps all of it in memory, so a very large stream uses a lot of memory. Given a closure, `collect` runs it once with the collected value as both its parameter and `$in`, and returns what the closure returns:

```nu
[1 2 3] | collect {|nums| $nums.1 + ($in | length) }
# => 5
```

The closure runs in its own scope, so changes it makes to `$env` are lost when it returns. To keep them, collect first and run the closure with [`do --env`](/commands/docs/do.md):

```nu
[1 2] | collect | do --env { $env.COUNT = ($in | length) }
$env.COUNT
# => 2
```

Collecting also lets a pipeline read and write the same file. `open notes.txt | save -f notes.txt` fails with "pipeline input and output are the same file", but `open notes.txt | collect | save -f notes.txt` works, because the file has been read completely before `save` opens it. Nushell can't detect this when an external command reads the file. There, `save` empties the file before it has been read, so add `collect`:

```nu
^cat notes.txt | collect | save -f notes.txt
```

The same goes for a `$in` that streams, as in `^cat notes.txt | do { $in | collect | save -f notes.txt }`. Collecting the output of an external command as text drops its last newline.

## Working with External Commands

Nu commands communicate with each other using the Nu data types (see [types of data](types_of_data.md)), but what about commands outside of Nu? Let's look at some examples of working with external commands:

`internal_command | external_command`

Data will flow from the internal_command to the external_command, which reads it on its `stdin`. What it reads depends on the value:

- A string is sent as it is, without a newline added. Binary data is sent as raw bytes.
- A list, range, record or table is rendered by [`table`](/commands/docs/table.md) with colors turned off, so the external command reads the bordered table you would see on screen. [Output Result to External Commands](#output-result-to-external-commands) shows how to send plain text instead.
- `null` sends no input. Any other single value, such as a number, bool, filesize, duration or datetime, has to be converted to text first, for example with [`into string`](/commands/docs/into_string.md):

```nu
5 | into string | ^wc -c | str trim
# => 1
```

`external_command | internal_command`

Data coming from an external command into Nu will come in as bytes that Nushell will try to automatically convert to UTF-8 text. If successful, a stream of text data will be sent to internal_command. If unsuccessful, a stream of binary data will be sent to internal command. Commands like [`lines`](/commands/docs/lines.md) help make it easier to bring in data from external commands, as it gives discrete lines of data to work with.

[`describe`](/commands/docs/describe.md) calls this output a `byte stream`. When Nushell turns the whole output into one value, it removes one line ending (`\n` or `\r\n`) from the end. That happens in a subexpression, in `let`, with [`collect`](/commands/docs/collect.md), and in commands that read their input as one string, such as [`str length`](/commands/docs/str_length.md). Most programs end their output with a newline, so the value comes out without it. Any other line endings stay:

```nu
^echo hi | describe
# => byte stream
(^echo hi) == "hi"
# => true
(^printf "a\n\n") == "a\n"
# => true
```

`lines` splits text at `\n` and `\r\n`. `--skip-empty` (`-s`) drops the lines that are empty or hold only whitespace. Bytes that aren't valid UTF-8 become `�`, unless you add `--strict`, which makes them an error. `lines` takes a string or an external command's output. It also takes a stream of strings, such as the output of [`each`](/commands/docs/each.md), and splits each item in turn, skipping the items that aren't strings. A list value such as `[a b]` is an error, and so is a number.

`external_command_1 | external_command_2`

Nu works with data piped between two external commands in the same way as other shells, like Bash would. The `stdout` of external_command_1 is connected to the `stdin` of external_command_2. This lets data flow naturally between the two commands.

### Failing External Commands in a Pipeline

If any external command in a pipeline exits with a non-zero code, the whole pipeline fails, even when the commands after it succeed. This is the same as running Bash with `set -o pipefail`. For example, `^false | lines` still produces an empty list, but a script stops at that line, and in the REPL `$env.LAST_EXIT_CODE` is set to `1`. When several external commands in a pipeline fail, `$env.LAST_EXIT_CODE` holds the exit code of the rightmost one that failed. This behavior is the `pipefail` experimental option. With it turned off, only the last command of the pipeline counts (see [Exit Code](stdout_stderr_exit_codes.md#exit-code)).

You can handle the failure with `try`/`catch`, whose error record includes the exit code:

```nu
try { ^false | lines } catch {|e| $e.exit_code }
# => 1
```

On Linux and macOS, an external that a signal stops has no exit code of its own. Nushell reports the signal number made negative instead, so a command ended by SIGTERM, signal 15, gives `-15`. `$env.LAST_EXIT_CODE` and the `exit_code` from `complete` hold the same negative number:

```nu
try { ^sh -c 'kill -TERM $$' | lines } catch {|e| $e.exit_code }
# => -15
```

To capture the output and exit code of an external command without failing, use [`complete`](/commands/docs/complete.md). See [Stdout, Stderr, and Exit Codes](stdout_stderr_exit_codes.md) for more.

### Copying a stream with `tee`

[`tee`](/commands/docs/tee.md) sends a copy of its input to a closure and passes the input on unchanged. Use it to save or print a stream while the rest of the pipeline goes on working with it. The closure runs on another thread at the same time as the rest of the pipeline. Whatever the closure returns is thrown away, so it has to do its work with a command such as `save` or `print`:

```nu
1..4 | tee { save -f nums.txt } | math sum
# => 10
[1 2 3] | tee { length }
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => │ 2 │ 3 │
# => ╰───┴───╯
```

For a stream, such as a list or an external command's output, the pipeline waits for the closure to finish before the stream ends. For a single value, such as a number or a record, `tee` passes the value on right away and doesn't wait for the closure.

With an external command, `tee` copies its standard output. `--stderr` (`-e`) copies its standard error instead, and the standard error still goes where it would have gone without `tee`, such as the terminal. This saves an external command's error messages to a file and still shows them:

```nu
^nu -c 'print -e oops; print ok' | tee --stderr { save -f err.log }
# => oops
# => ok
```

`--stderr` works only on an external command's output. Given any other input, it fails with `--stderr can only be used on external commands`.

### Command Input and Output Types

The Basics section above describes how commands can be combined in pipelines as input, filters, or output.
How you can use commands depends on what they offer in terms of input/output handling.

You can check what a command supports with [`help <command name>`](/commands/docs/help.md), which shows the relevant _Input/output types_.
The same table is available as data in the `input_output` column of [`help commands`](/commands/docs/help_commands.md).

For example, `help first` (or this `help commands` query) shows that the [`first` command](/commands/docs/first.md) supports multiple input and output types:

```nu
help commands | where name == first | get 0.input_output
# => ╭───┬───────────┬────────────────────╮
# => │ # │   input   │       output       │
# => ├───┼───────────┼────────────────────┤
# => │ 0 │ list<any> │ any                │
# => │ 1 │ binary    │ oneof<int, binary> │
# => │ 2 │ range     │ any                │
# => ╰───┴───────────┴────────────────────╯

[a b c] | first
# => a

1..4 | first
# => 1
```

As another example, the [`ls` command](/commands/docs/ls.md) supports output but not input:

```nu
help commands | where name == ls | get 0.input_output
# => ╭───┬─────────┬────────╮
# => │ # │  input  │ output │
# => ├───┼─────────┼────────┤
# => │ 0 │ nothing │ table  │
# => ╰───┴─────────┴────────╯
```

This means, for example, that attempting to pipe into `ls` (`echo .. | ls`) leads to unintended results.
The input stream is ignored, and `ls` defaults to listing the current directory.

To integrate a command like `ls` into a pipeline, you have to explicitly reference the input and pass it as a parameter:

```nu
echo .. | ls $in
```

Note that this only works if `$in` matches the argument type. For example, `[dir1 dir2] | ls $in` will fail with the error `can't convert list<string> to string`.

Other commands without default behavior may fail in different ways, and with explicit errors.

For example, `help sleep` tells us that [`sleep`](/commands/docs/sleep.md) supports no input and no output types:

```nu
help commands | where name == sleep | get 0.input_output
# => ╭───┬─────────┬─────────╮
# => │ # │  input  │ output  │
# => ├───┼─────────┼─────────┤
# => │ 0 │ nothing │ nothing │
# => ╰───┴─────────┴─────────╯
```

When we erroneously pipe into it, instead of unintended behavior like in the `ls` example above, we receive an error:

```nu
echo 1sec | sleep
# => Error: nu::parser::missing_positional
# =>
# =>   × Missing required positional argument.
# =>    ╭─[repl_entry #53:1:18]
# =>  1 │ echo 1sec | sleep
# =>    ╰────
# =>   help: Usage: sleep <duration> ...(rest) . Use `--help` for more information.
```

The `...(rest)` in the usage line means `sleep` takes more durations after the first. It waits for their sum, so `sleep 1min 30sec` waits 90 seconds.

While there is no steadfast rule, Nu generally tries to copy established conventions in command behavior,
or do what 'feels right'.
The `sleep` behavior of not supporting an input stream matches Bash `sleep` behavior for example.

Many commands do have piped input/output however, and if it's ever unclear, check their `help` documentation as described above.

## Rendering Display Results

When a pipeline typed at the prompt ends, or a script or `nu -c` command finishes, the [`display_output` hook configuration](https://www.nushell.sh/book/hooks.html#changing-how-output-is-displayed) defines how the result will be displayed.
The default hook is `if (term size).columns >= 100 { table -e } else { table }`, which uses the [`table` command](/commands/docs/table.md) to render structured data as a visual table, expanding nested data when the terminal is at least 100 columns wide.

The following example shows how the `display_output` hook can render

- an expanded table with `table -e`
- an unexpanded table with `table`
- an empty closure `{||}` and empty string `''` lead to simple output
- `null` removes the hook, and Nushell then renders results with a plain `table`, without the default's `-e` on wide terminals

```nu
$env.config.hooks.display_output = { table -e }
[1,2,3,[4,5,6]]
# => ╭───┬───────────╮
# => │ 0 │         1 │
# => │ 1 │         2 │
# => │ 2 │         3 │
# => │ 3 │ ╭───┬───╮ │
# => │   │ │ 0 │ 4 │ │
# => │   │ │ 1 │ 5 │ │
# => │   │ │ 2 │ 6 │ │
# => │   │ ╰───┴───╯ │
# => ╰───┴───────────╯

$env.config.hooks.display_output = { table }
[1,2,3,[4,5,6]]
# => ╭───┬────────────────╮
# => │ 0 │              1 │
# => │ 1 │              2 │
# => │ 2 │              3 │
# => │ 3 │ [list 3 items] │
# => ╰───┴────────────────╯

$env.config.hooks.display_output = {||}
[1,2,3,[4,5,6]]
# => 1
# => 2
# => 3
# => [4
# => 5
# => 6]

$env.config.hooks.display_output = ''
[1,2,3,[4,5,6]]
# => 1
# => 2
# => 3
# => [4
# => 5
# => 6]

# remove the hook: a plain `table`, even on a wide terminal
$env.config.hooks.display_output = null
[1,2,3,[4,5,6]]
# => ╭───┬────────────────╮
# => │ 0 │              1 │
# => │ 1 │              2 │
# => │ 2 │              3 │
# => │ 3 │ [list 3 items] │
# => ╰───┴────────────────╯
```

To restore the default, assign its string again: `$env.config.hooks.display_output = 'if (term size).columns >= 100 { table -e } else { table }'`.

## Output Result to External Commands

Sometimes you want to output Nushell structured data to an external command for further processing. However, Nushell's default formatting options for structured data may not be what you want.
For example, you want to find a file named "tutor" under "/usr/share/nvim/runtime" and check its ownership

```nu
ls /usr/share/nvim/runtime/ | last 2
# => ╭───┬───────────────────────────────┬──────┬────────┬────────────╮
# => │ # │             name              │ type │  size  │  modified  │
# => ├───┼───────────────────────────────┼──────┼────────┼────────────┤
# => │ 0 │ /usr/share/nvim/runtime/tools │ dir  │ 4.1 kB │ 2 days ago │
# => │ 1 │ /usr/share/nvim/runtime/tutor │ dir  │ 4.1 kB │ 2 days ago │
# => ╰───┴───────────────────────────────┴──────┴────────┴────────────╯
```

You decided to use `grep` and [pipe](https://www.nushell.sh/book/pipelines.html) the result to external `^ls`

```nu
ls /usr/share/nvim/runtime/ | get name | ^grep tutor | ^ls -la $in
# => ls: cannot access ''$'\342\224\202'' 32 '$'\342\224\202'' /usr/share/nvim/runtime/tutor        '$'\342\224\202\n': No such file or directory
```

What's wrong? Nushell renders lists and tables (by adding a border with characters like `╭`,`─`,`┬`,`╮`) before piping them as text to external commands. If that's not the behavior you want, you must explicitly convert the data to a string before piping it to an external. For example, you can do so with [`to text`](/commands/docs/to_text.md):

```nu
ls /usr/share/nvim/runtime/ | get name | to text | ^grep tutor | tr -d '\n' | ^ls -la $in
# => total 24
# => drwxr-xr-x@  5 pengs  admin   160 14 Nov 13:12 .
# => drwxr-xr-x@  4 pengs  admin   128 14 Nov 13:42 en
# => -rw-r--r--@  1 pengs  admin  5514 14 Nov 13:42 tutor.tutor
# => -rw-r--r--@  1 pengs  admin  1191 14 Nov 13:42 tutor.tutor.json
```

`to text` puts each list item on its own line and ends the text with a newline, which `--no-newline` (`-n`) leaves out. A record becomes `key: value` lines, a table row becomes one line of `key: value` pairs separated by commas, and a list inside the list is joined with `, `:

```nu
[a [b c] {x: 1}] | to text
# => a
# => b, c
# => x: 1
# =>
[[name size]; [a.txt 10] [b.txt 20]] | to text
# => name: a.txt, size: 10
# => name: b.txt, size: 20
# =>
```

A single string or number comes through unchanged, without a newline added. A closure shows up as an ID such as `closure_305`, unless you add `--serialize` (`-s`) to get its source code.

(Actually, for this simple usage you can just use [`find`](/commands/docs/find.md))

```nu
ls /usr/share/nvim/runtime/ | get name | find tutor | ansi strip | ^ls -al ...$in
```

## Command Output in Nushell

Unlike external commands, Nushell commands are akin to functions. Most Nushell commands do not print anything to `stdout` and instead just return data.

```nu
do { ls; ls; ls; "What?!" }
```

This means that the above code will not display the files under the current directory three times.
In fact, running this in the shell will only display `"What?!"` because that is the value returned by the `do` command in this example. However, using the system `^ls` command instead of `ls` would indeed print the directory thrice because `^ls` does print its result once it runs.

Knowing when data is displayed is important when using configuration variables that affect the display output of commands such as `table`.

```nu
do { $env.config.table.mode = "none"; ls }
```

For instance, the above example sets the `$env.config.table.mode` configuration variable to `none`, which causes the `table` command to render data without additional borders. However, as it was shown earlier, the command is effectively equivalent to

```nu
do { $env.config.table.mode = "none"; ls } | table
```

Because Nushell `$env` variables are [scoped](https://www.nushell.sh/book/environment.html#scoping), this means that the `table` command in the example is not affected by the
environment modification inside the `do` block and the data will not be shown with the applied configuration.

When displaying data early is desired, it is possible to explicitly apply `| table` inside the scope, or use the `print` command.

```nu
do { $env.config.table.mode = "none"; ls | table }
do { $env.config.table.mode = "none"; print (ls) }
```
