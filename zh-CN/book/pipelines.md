# 管道

Nu 的核心设计之一是管道，这个设计思想可以追溯到几十年前 Unix 背后的一些原始理念。正如 Nu 拓展了 Unix 的单一字符串数据类型一样，Nu 也扩展了管道的概念，使其不仅仅包含文本。

## 基础

一个管道由三部分组成：输入、过滤器和输出。

```nu
open Cargo.toml | update workspace.dependencies.base64 0.24.2 | save Cargo_new.toml
```

第一条命令：`open Cargo.toml` 是一个输入（有时也称为 "源" 或 "生产者"），它创建或加载数据，并将其送入管道。管道待处理的值正是来自于此输入。像 [`ls`](/commands/docs/ls.md) 这样的命令也是输入，因为它们从文件系统中获取数据，并通过管道发送以便能被后续使用。

第二个命令：`update workspace.dependencies.base64 0.24.2` 是一个过滤器。过滤器获取输入的数据并对其进行处理。它们可能会修改它（如我们例子中的 [`update`](/commands/docs/update.md) 命令），或者在值通过时对其做其他操作，如记录。

最后一条命令：`save Cargo_new.toml` 是一个输出（有时称为 "接收者"）。输出从管道中获取输入，并对其进行一些最终操作。在我们的例子中，我们在最后一步把通过管道的内容保存到一个文件中。还有一些其他类型的输出命令可以获取数值并供用户查看。

`$in` 变量可以将管道收集成一个值，允许你将整个流作为一个参数访问：

```nu
[1 2 3] | $in.1 * $in.2
# => 6
```

## 多行管道

如果一个管道对一行来说有些长，你可以把它放在括号 `()` 里：

```nu
let year = (
    "01/22/2021" |
    parse "{month}/{day}/{year}" |
    get year
)
```

在括号之外，换行会结束管道，除非该行以 `|` 结尾，或者下一行以 `|` 开头。这在脚本中和在提示符下都适用。注释行可以夹在各个阶段之间，但空行会结束管道：

```nu
[3 1 2]
# 对数字排序
| sort
# 保留最小的
| first
# => 1
```

如果在 `| sort` 前有一个空行，`sort` 会开启一个没有输入的新管道，Nushell 会报 "Command does not support nothing input"。

只有管道符才能把管道延续到下一行。以运算符结尾的行，例如 `let total = 1 +` 后接下一行的 `2`，会是 "Incomplete math expression" 错误。把表达式放进括号里就能拆行：

```nu
let total = (1 +
    2)
$total
# => 3
```

## 用 `let` 赋值管道结果

`let` 也可以作为管道中的一级使用。在管道末尾，它会把管道的结果存入一个新变量：

```nu
ls | get name | let files
# 等价于：
let files = ls | get name
```

`let` 会原封不动地把输入传下去，所以它也可以放在管道中间，为中间值命名，而管道继续往后执行。（正因如此，管道末尾的 `let` 在 REPL 中仍会显示该值。）

```nu
"hello" | let msg | str length
# => 5
$msg
# => hello
```

在管道中，`let` 只接受一个名字，因此 `[a b] | let x = $in` 会是 `assignment_requires_variable` 错误。类型注解是允许的，Nushell 会在管道运行时据此检查输入：`5 | let x: int` 可以工作，而 `"a" | let x: int` 会因类型不匹配而失败。`mut` 和 `const` 根本不能作为管道中的一级。`[a b] | mut x` 是 "mut statement used in pipeline" 错误，并建议改写为 `mut x = (value | ...)`。

## 分号

看这个例子：

```nu
ls; "hello" | str uppercase
# => HELLO
```

这里，分号与管道结合使用。当使用分号时，不会产生任何输出数据用于管道。因此，紧跟在分号后面的 `$in` 变量将不起作用。

- 因为 `ls` 后面有分号，所以该命令会运行到完成，其输出被丢弃。
- `"hello" | str uppercase` 是一个正常的管道。它运行，作为最终值，其内容会被返回并显示。

参见：[用 Nu 的方式思考 -> 每个表达式只有一个返回值](thinking_in_nu.md#每个表达式只有一个返回值)

## 管道输入和特殊的 `$in` 变量

Nu 的大部分可组合性来自于特殊的 `$in` 变量，它保存着当前的管道输入。

`$in` 在以下情况下特别有用：

- 命令或外部参数中
- 过滤器中
- 接受管道输入的自定义命令定义或脚本中

### `$in` 作为命令参数或表达式的一部分

比较下面两个创建以明天日期为名称一部分的目录的命令行。以下是等效的：

使用子表达式：

```nu
mkdir $'((date now) + 1day | format date '%F') Report'
```

或者使用管道：

```nu
date now                    # 1: 今天
| $in + 1day                # 2: 明天
| format date '%F'          # 3: 格式化为 YYYY-MM-DD
| $'($in) Report'           # 4: 格式化目录名
| mkdir $in                 # 5: 创建目录
```

虽然第二种形式对于这个刻意设计的例子可能过于冗长，但你会注意到几个优点：

- 它可以通过简单的 <kbd>↑</kbd>（上箭头）来重复前一个命令并添加管道的下一个阶段，从而逐步组合。
- 它可以说更具可读性。
- 如果需要，可以对每个步骤进行注释。
- 管道中的每个步骤都可以用 [`inspect` 进行调试](/commands/docs/inspect.html)。

让我们检查上面例子中每一行 `$in` 的内容：

- 在第 2 行，`$in` 指的是第 1 行 `date now` 的结果（一个日期时间值）。
- 在第 4 行，`$in` 指的是第 3 行格式化后的明天日期，并用于插值字符串中
- 在第 5 行，`$in` 指的是第 4 行插值字符串的结果，例如 '2024-05-14 Report'

在参数中使用 `$in` 并不会把输入从命令那里拿走。`mkdir` 会忽略它的管道输入，所以第 5 行只有参数起作用。而一个会读取输入的命令则能通过两种方式都拿到值：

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

### 过滤器闭包中的管道输入

某些[过滤器命令](/commands/categories/filters.html)可能会修改其闭包的管道输入，以便更方便地访问预期的上下文。例如：

```nu
1..10 | each {$in * 2}
```

`each` 过滤器不是引用整个 10 个数字的范围，而是将 `$in` 修改为引用*当前迭代*的值。

在大多数过滤器中，管道输入及其产生的 `$in` 将与闭包参数相同。对于 `each` 过滤器，以下示例与上面的示例等效：

```nu
1..10 | each {|value| $value * 2}
```

然而，一些过滤器会为其闭包的输入分配一个更方便的值。`update` 过滤器就是一个例子。`update` 命令闭包的管道输入（以及 `$in`）指的是正在更新的*列*，而闭包参数指的是整个记录。因此，以下两个示例也是等效的：

```nu
ls | update name {|file| $file.name | str uppercase}
ls | update name {str uppercase}
```

对于大多数过滤器，第二个版本将引用整个 `file` 记录（包含 `name`、`type`、`size` 和 `modified` 列）。然而，对于 `update`，它特指正在更新的*列*的内容，在本例中是 `name`。

### 自定义命令定义和脚本中的管道输入

参见：[自定义命令 -> 管道输入](./custom_commands.md#管道输入)

### `$in` 何时改变（以及何时可以重用）？

- **_规则 1：_** 当在闭包或代码块中的管道的第一个位置使用时，`$in` 指的是该闭包/代码块的管道（或过滤器）输入。

  示例：

  ```nushell
  def echo_me [] {
    print $in
  }
  true | echo_me
  # => true
  ```

- **_规则 1.5：_** 这在当前作用域中始终成立。即使在闭包或代码块的后续行中，当在*任何管道*的第一个位置使用时，`$in` 都是相同的值。

  示例：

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

  在每次迭代中，所有三个 `$in` 的值都是相同的，所以每个条目被打印两次，然后显示返回值的列表。

- **_规则 2：_** 当在管道中的任何其他位置（而不是第一个位置）使用时，`$in` 指的是前一个表达式的结果：

  示例：

  ```nushell
  4               # 管道输入
  | $in * $in     # 此表达式中 $in 为 4
  | $in / 2       # 此表达式中 $in 现在为 16
  | $in           # $in 现在为 8.0
  # =>   8.0
  ```

- **_规则 2.5：_** 在闭包或代码块内部，规则 2 的使用发生在一个新的作用域（子表达式）中，其中"新"的 `$in` 值是有效的。这意味着规则 1 和规则 2 的使用可以在同一个闭包或代码块中共存。

  示例：

  ```nushell
  4 | do {
    print $in            # 闭包作用域的 $in 为 4

    let p = (            # 显式子表达式，但无论如何都会创建一个
      $in * $in          # 初始管道位置的 $in 在这里仍然是 4
      | $in / 2          # $in 现在是 16
    )                    # $p 是结果，8.0 - 子表达式作用域结束

    print $in            # 在闭包作用域，"原始"的 $in 仍然是 4
    print $p
  }
  # => 4
  # => 4
  # => 8.0
  ```

  输出来自 3 个 `print` 语句。

  同样，即使上面的命令使用更紧凑、隐式的子表达式形式，这也将成立：

  示例：

  ```nushell
  4 | do {
    print $in                       # 闭包作用域的 $in 为 4
    let p = $in * $in | $in / 2     # 隐式 let 子表达式
    print $in                       # 在闭包作用域，$in 仍然是 4
    print $p
  }
  # => 4
  # => 4
  # => 8.0
  ```

- **_规则 3：_** 当没有输入时使用 `$in`，`$in` 为 null。

  示例：

  ```nushell
  # 输入
  1 | do { $in | describe }
  # =>   int
  "Hello, Nushell" | do { $in | describe }
  # =>   string
  {||} | do { $in | describe }
  # =>   closure

  # 没有输入
  do { $in | describe }
  # =>   nothing
  ```

* **_规则 4：_** 在由分号分隔的多语句行中，`$in` 不能用于捕获前一个*语句*的结果。

  这与没有输入相同：

  ```nushell
  ls / | get name; $in | describe
  # => nothing
  ```

  相反，只需继续管道：

  ```nushell
  ls / | get name | $in | describe
  # => list<string>
  ```

### 多行代码中 `$in` 的最佳实践

虽然可以如上所示重用 `$in`，但在闭包/代码块的第一行将其值赋给另一个变量通常有助于提高可读性和调试。

示例：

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

### `$in` 的可收集性

目前，在管道中的流上使用 `$in` 会产生一个"已收集"的值，这意味着管道在处理 `$in` 之前会"等待"流完成。但是，此行为在将来的版本中不保证。为确保将流收集到单个变量中，请使用 [`collect` 命令](/commands/docs/collect.html)。

[流的传输与收集输入](./custom_commands.md#管道输入)列出了 Nushell 会替你收集流的位置。`collect` 会等待流结束并把全部内容留在内存中，因此非常大的流会占用大量内存。给定闭包时，`collect` 会以收集到的值同时作为其参数和 `$in` 运行一次，并返回该闭包返回的内容：

```nu
[1 2 3] | collect {|nums| $nums.1 + ($in | length) }
# => 5
```

闭包在自己的作用域中运行，因此它对 `$env` 所做的更改在返回时会丢失。要保留它们，先收集，再用 [`do --env`](/commands/docs/do.md) 运行闭包：

```nu
[1 2] | collect | do --env { $env.COUNT = ($in | length) }
$env.COUNT
# => 2
```

收集还能让管道读写同一个文件。`open notes.txt | save -f notes.txt` 会因 "pipeline input and output are the same file" 而失败，但 `open notes.txt | collect | save -f notes.txt` 可以工作，因为在 `save` 打开它之前文件已被完整读取。

同样，当正常的管道输入足够时，请避免使用 `$in`，因为在内部 `$in` 会强制从 `PipelineData` 转换为 `Value`，并且*可能*导致性能下降和/或内存使用增加。

## 与外部命令交互

Nu 命令之间使用 Nu 的数据类型进行通信（见[数据类型](types_of_data.md)），但 Nu 之外的命令呢？让我们看看一些与外部命令交互的例子：

`internal_command | external_command`

数据将从 `internal_command` 流向 `external_command`，后者在其 `stdin` 上读取。它读到什么取决于值：

- 字符串按原样发送，不追加换行符。二进制数据按原始字节发送。
- 列表、范围、记录或表格会由 [`table`](/commands/docs/table.md) 在关闭颜色后渲染，因此外部命令读到的是你在屏幕上看到的带边框表格。[将输出结果传递给外部命令](#将输出结果传递给外部命令)展示了如何改为发送纯文本。
- `null` 不发送任何输入。其他任何单值，例如数字、布尔、文件大小、时长或日期时间，都必须先转换为文本，例如用 [`into string`](/commands/docs/into_string.md)：

```nu
5 | into string | ^wc -c | str trim
# => 1
```

`external_command | internal_command`

从外部命令进入 Nu 的数据将以字节的形式流入，Nushell 将尝试自动将其转换为 UTF-8 文本。如果成功，一个文本数据流将被发送到 `internal_command`；如果不成功，一个二进制数据流将被发送到 `internal_command`。像 [`lines`](/commands/docs/lines.md) 这样的命令有助于从外部命令接收数据，因为它提供了分离的数据行以供后续使用。

[`describe`](/commands/docs/describe.md) 把这种输出称为 `byte stream`。当 Nushell 把整个输出变成一个值时，它会去掉末尾的一个行结束符（`\n` 或 `\r\n`）。这发生在子表达式、`let`、[`collect`](/commands/docs/collect.md)，以及把输入当成一个字符串读取的命令（如 [`str length`](/commands/docs/str_length.md)）中。大多数程序以换行结束输出，所以取出的值不带它。其他行结束符都会保留：

```nu
^echo hi | describe
# => byte stream
(^echo hi) == "hi"
# => true
(^printf "a\n\n") == "a\n"
# => true
```

`lines` 在 `\n` 和 `\r\n` 处拆分文本。`--skip-empty`（`-s`）会丢弃空行或只含空白的行。非有效 UTF-8 的字节会变成 ` `，除非加上 `--strict`，那会让它们成为错误。`lines` 接受字符串或外部命令的输出。它也接受字符串流，例如 [`each`](/commands/docs/each.md) 的输出，并依次拆分每一项，跳过不是字符串的项。像 `[a b]` 这样的列表值会报错，数字也会。

`external_command_1 | external_command_2`

Nu 在两个外部命令之间以与其他 Shell 相同的方式处理数据管道，比如 Bash。`external_command_1` 的 `stdout` 与 `external_command_2` 的 `stdin` 相连，这让数据在两个命令之间自然流动。

### 管道中失败的外部命令

如果管道中任何一个外部命令以非零状态码退出，整个管道就会失败，即使它后面的命令执行成功了。这与在 Bash 中执行 `set -o pipefail` 的效果相同。例如，`^false | lines` 仍然会产生一个空列表，但脚本会在那一行停止，而在 REPL 中 `$env.LAST_EXIT_CODE` 会被设为 `1`。当管道中有多个外部命令失败时，`$env.LAST_EXIT_CODE` 保存的是最右边那个失败命令的退出码。这一行为来自 `pipefail` 实验选项。关闭它之后，只有管道的最后一个命令算数（见[退出码](./stdout_stderr_exit_codes.md#退出码)）。

可以用 `try`/`catch` 来处理这种失败，其错误记录中包含退出码：

```nu
try { ^false | lines } catch {|e| $e.exit_code }
# => 1
```

在 Linux 和 macOS 上，被信号终止的外部命令没有自己的退出码。Nushell 会改为报告取负后的信号编号，因此被 SIGTERM（信号 15）结束的命令给出 `-15`。`$env.LAST_EXIT_CODE` 和 `complete` 得到的 `exit_code` 都是同一个负数：

```nu
try { ^sh -c 'kill -TERM $$' | lines } catch {|e| $e.exit_code }
# => -15
```

如果想在不失败的前提下捕获外部命令的输出和退出码，请使用 [`complete`](/commands/docs/complete.md)。更多内容参见[标准输出、标准错误和退出码](stdout_stderr_exit_codes.md)。

### 用 `tee` 复制流

[`tee`](/commands/docs/tee.md) 会把输入的一份副本发给一个闭包，并把输入原封不动地传下去。用它可以在管道其余部分继续处理流的同时保存或打印流。闭包在另一个线程上与管道其余部分同时运行。闭包返回的任何东西都会被丢弃，所以它必须用 `save` 或 `print` 之类的命令来完成工作：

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

对于流，例如列表或外部命令的输出，管道会等待闭包完成后才结束流。对于单值，例如数字或记录，`tee` 会立即把值传下去，不等待闭包。

与外部命令配合时，`tee` 复制它的标准输出。`--stderr`（`-e`）改为复制它的标准错误，而标准错误仍然会去往没有 `tee` 时本该去的地方，比如终端。这样可以把外部命令的错误消息保存到文件里并同时显示它们：

```nu
^nu -c 'print -e oops; print ok' | tee --stderr { save -f err.log }
# => oops
# => ok
```

`--stderr` 只作用于外部命令的输出。给定任何其他输入，它会以 `--stderr can only be used on external commands` 失败。

### 命令输入和输出类型

上面的基础部分描述了如何在管道中将命令组合为输入、过滤器或输出。
如何使用命令取决于它们在输入/输出处理方面提供了什么。

你可以使用 [`help <command name>`](/commands/docs/help.md) 来检查命令支持什么，它会显示相关的*输入/输出类型*。同一张表也可以作为数据，从 [`help commands`](/commands/docs/help_commands.md) 的 `input_output` 列获取。

例如，`help first`（或这条 `help commands` 查询）表明 [`first` 命令](/commands/docs/first.md) 支持多种输入和输出类型：

```nu
help commands | where name == first | get 0.input_output
# => ╭───┬───────────┬────────╮
# => │ # │   input   │ output │
# => ├───┼───────────┼────────┤
# => │ 0 │ list<any> │ any    │
# => │ 1 │ binary    │ binary │
# => │ 2 │ range     │ any    │
# => ╰───┴───────────┴────────╯

[a b c] | first
# => a

1..4 | first
# => 1
```

再举一个例子，[`ls` 命令](/commands/docs/ls.md) 支持输出但不支持输入：

```nu
help commands | where name == ls | get 0.input_output
# => ╭───┬─────────┬────────╮
# => │ # │  input  │ output │
# => ├───┼─────────┼────────┤
# => │ 0 │ nothing │ table  │
# => ╰───┴─────────┴────────╯
```

这意味着，例如，尝试将管道输入到 `ls`（`echo .. | ls`）会导致意想不到的结果。输入流被忽略，`ls` 默认列出当前目录。

要将像 `ls` 这样的命令集成到管道中，你必须显式引用输入并将其作为参数传递：

```nu
echo .. | ls $in
```

请注意，这仅在 `$in` 与参数类型匹配时才有效。例如，`[dir1 dir2] | ls $in` 将失败，并显示错误 `can't convert list<string> to string`。

没有默认行为的其他命令可能会以不同的方式失败，并显示明确的错误。

例如，`help sleep` 告诉我们 [`sleep`](/commands/docs/sleep.md) 不支持输入和输出类型：

```nu
help commands | where name == sleep | get 0.input_output
# => ╭───┬─────────┬─────────╮
# => │ # │  input  │ output  │
# => ├───┼─────────┼─────────┤
# => │ 0 │ nothing │ nothing │
# => ╰───┴─────────┴─────────╯
```

当我们错误地将管道输入到它时，我们不会像上面的 `ls` 示例那样得到意想不到的行为，而是会收到一个错误：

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

用法行中的 `...(rest)` 表示 `sleep` 在第一个之后还接受更多时长。它会等待它们的总和，因此 `sleep 1min 30sec` 会等待 90 秒。

虽然没有固定的规则，但 Nu 通常会尝试复制已建立的命令行为约定，或者做"感觉正确"的事情。例如，`sleep` 不支持输入流的行为与 Bash `sleep` 的行为相匹配。

然而，许多命令确实有管道输入/输出，如果有什么地方不清楚，请如上所述检查它们的 `help` 文档。

## 渲染显示结果

当在提示符下输入的管道结束，或脚本或 `nu -c` 命令完成时，[`display_output` 钩子配置](https://www.nushell.sh/book/hooks.html#changing-how-output-is-displayed) 定义了结果将如何显示。默认钩子是 `if (term size).columns >= 100 { table -e } else { table }`，它使用 [`table` 命令](/commands/docs/table.md) 将结构化数据呈现为可视化表格，并在终端至少有 100 列宽时展开嵌套数据。

以下示例显示了 `display_output` 钩子如何呈现

- 使用 `table -e` 的展开表格
- 使用 `table` 的未展开表格
- 空闭包 `{||}` 和空字符串 `''` 导致简单输出
- `null` 会移除该钩子，之后 Nushell 用普通的 `table` 渲染结果，在宽终端上也不带默认的 `-e`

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

# 移除钩子：即便在宽终端上也用普通的 `table`
$env.config.hooks.display_output = null
[1,2,3,[4,5,6]]
# => ╭───┬────────────────╮
# => │ 0 │              1 │
# => │ 1 │              2 │
# => │ 2 │              3 │
# => │ 3 │ [list 3 items] │
# => ╰───┴────────────────╯
```

要恢复默认值，再次赋上它的字符串：`$env.config.hooks.display_output = 'if (term size).columns >= 100 { table -e } else { table }'`。

## 将输出结果传递给外部命令

有时你希望将 Nushell 结构化数据输出到外部命令以进行进一步处理。但是，Nushell 对结构化数据的默认格式化选项可能不是你想要的。
例如，你想在 "/usr/share/nvim/runtime" 下找到一个名为 "tutor" 的文件并检查其所有权

```nu
ls /usr/share/nvim/runtime/ | last 2
# => ╭───┬───────────────────────────────┬──────┬────────┬────────────╮
# => │ # │             name              │ type │  size  │  modified  │
# => ├───┼───────────────────────────────┼──────┼────────┼────────────┤
# => │ 0 │ /usr/share/nvim/runtime/tools │ dir  │ 4.1 kB │ 2 days ago │
# => │ 1 │ /usr/share/nvim/runtime/tutor │ dir  │ 4.1 kB │ 2 days ago │
# => ╰───┴───────────────────────────────┴──────┴────────┴────────────╯
```

你决定使用 `grep` 并将结果通过[管道](https://www.nushell.sh/book/pipelines.html)传递给外部的 `^ls`

```nu
ls /usr/share/nvim/runtime/ | get name | ^grep tutor | ^ls -la $in
# => ls: cannot access ''$'\342\224\202'' 32 '$'\342\224\202'' /usr/share/nvim/runtime/tutor        '$'\342\224\202\n': No such file or directory
```

怎么了？Nushell 在将列表和表格作为文本传递给外部命令之前，会对其进行渲染（通过添加边框字符，如 `╭`,`─`,`┬`,`╮`）。如果这不是你想要的行为，你必须在将数据传递给外部命令之前，显式地将其转换为字符串。例如，你可以使用 [`to text`](/commands/docs/to_text.md) 来实现：

```nu
ls /usr/share/nvim/runtime/ | get name | to text | ^grep tutor | tr -d '\n' | ^ls -la $in
# => total 24
# => drwxr-xr-x@  5 pengs  admin   160 14 Nov 13:12 .
# => drwxr-xr-x@  4 pengs  admin   128 14 Nov 13:42 en
# => -rw-r--r--@  1 pengs  admin  5514 14 Nov 13:42 tutor.tutor
# => -rw-r--r--@  1 pengs  admin  1191 14 Nov 13:42 tutor.tutor.json
```

`to text` 把每个列表项放在各自的一行，并以换行结束文本，`--no-newline`（`-n`）会省略这个换行。记录变成 `key: value` 行，表格的一行变成一行以逗号分隔的 `key: value` 对，而列表里的列表会用 `, ` 连接：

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

单个字符串或数字原样通过，不追加换行。闭包会显示为类似 `closure_305` 这样的 ID，除非加上 `--serialize`（`-s`）来获取它的源代码。

（实际上，对于这个简单的用法，你只需使用 [`find`](/commands/docs/find.md)）

```nu
ls /usr/share/nvim/runtime/ | get name | find tutor | ansi strip | ^ls -al ...$in
```

## Nushell 中的命令输出

与外部命令不同，Nushell 命令类似于函数。大多数 Nushell 命令不会向 `stdout` 打印任何内容，而只是返回数据。

```nu
do { ls; ls; ls; "What?!" }
```

这意味着上面的代码不会在当前目录下三次显示文件。
实际上，在 shell 中运行此代码只会显示 `"What?!"`，因为这是本例中 `do` 命令返回的值。但是，如果使用系统 `^ls` 命令而不是 `ls`，则确实会三次打印目录，因为 `^ls` 在运行时会打印其结果。

了解何时显示数据对于使用影响命令（如 `table`）显示输出的配置变量非常重要。

```nu
do { $env.config.table.mode = "none"; ls }
```

例如，上面的示例将 `$env.config.table.mode` 配置变量设置为 `none`，这会导致 `table` 命令在没有额外边框的情况下呈现数据。然而，如前所示，该命令实际上等同于

```nu
do { $env.config.table.mode = "none"; ls } | table
```

因为 Nushell `$env` 变量是[作用域的](https://www.nushell.sh/book/environment.html#scoping)，这意味着示例中的 `table` 命令不受 `do` 代码块内环境修改的影响，数据将不会以应用的配置显示。

如果希望尽早显示数据，可以在作用域内显式应用 `| table`，或使用 `print` 命令。

```nu
do { $env.config.table.mode = "none"; ls | table }
do { $env.config.table.mode = "none"; print (ls) }
```
