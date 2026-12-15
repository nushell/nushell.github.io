# 标准输出、标准错误和退出码

Nushell 与外部命令互通的一个重要部分，是处理来自外部命令的标准数据流。

其中第一个重要的数据流是 stdout。

## 标准输出流

stdout 是大多数外部应用向管道或屏幕发送数据的方式。如果外部应用处于管道中，它发送到 stdout 的数据默认会被 Nushell 接收：

```nu
nu -c 'print hello' | str uppercase
# => HELLO
```

上面把 `nu` 当作外部命令调用，并把它的 stdout 输出流重定向到管道中。有了这个重定向，Nushell 就能把数据传给管道中的下一个命令，这里是 [`str uppercase`](/commands/docs/str_uppercase.md)。

如果没有管道，Nushell 不会做任何重定向，而是让它直接打印到屏幕上。

## 标准错误流

外部应用常用来打印错误信息的另一个常见流是 stderr。默认情况下，Nushell 不对 stderr 做任何重定向，这意味着它默认会打印到屏幕上。

但你也可以在需要时把 stderr 传给某个命令或文件：

- 用 `e>|` 把 stderr 传给下一个命令。
- 用 `e> file` 把 stderr 重定向到文件。
- 用 `cmd | complete` 把 stderr 消息连同 stdout 和退出码一起捕获。

较旧的脚本使用 `do -i { cmd } | complete`。这里并不需要 `do -i`，而且它并不会让每个失败的外部命令都变得无害。当 `do -i` 的输出流向 `let` 或进入管道时，例如 `do -i { ^false } | lines`，失败仍会让管道中断。[`do --ignore-errors` 说明](/lang-guide/chapters/flow_control/try-catch.md#language-notes)给出了完整规则。

## 退出码

最后，外部命令还有一个"退出码"。这些代码用于提示调用者该命令是否运行成功。

Nushell 通过两种方式之一来跟踪最近完成的外部命令的退出码。第一种方式是使用 `LAST_EXIT_CODE` 环境变量。

```nu
nu -c 'print "something went wrong"; exit 3'
# => something went wrong
$env.LAST_EXIT_CODE
# => 3
```

第二种方式是使用 [`complete`](/commands/docs/complete.md) 命令。

非零的退出码会被视为错误。在脚本中，执行会在失败的那条命令处停止，其后的行不会运行。（在 REPL 中，可以在失败的命令之后单独一行输入 `$env.LAST_EXIT_CODE`，如上所示。）

Nushell 不会为非零退出码打印自己的错误消息，所以你只能看到该命令打印的内容。把 `$env.config.display_errors.exit_code` 设为 `true`，还可以额外得到一个指向失败命令的 Nushell 错误。控制流的 [`try` 一节](./control_flow.md)说明了这两个 `display_errors` 设置，以及脚本以这种方式停止时会打印什么：

```nu
^cat unknown.txt
# => cat: unknown.txt: No such file or directory
$env.config.display_errors.exit_code = true
^cat unknown.txt
# => cat: unknown.txt: No such file or directory
# => Error: nu::shell::non_zero_exit_code
# =>
# =>   × External command had a non-zero exit code
# =>    ╭─[repl_entry #3:1:2]
# =>  1 │ ^cat unknown.txt
# =>    ·  ─┬─
# =>    ·   ╰── exited with code 1
# =>    ╰────
```

在类 Unix 系统上，被信号终止的命令会得到一个指明该信号的"terminated by a signal"错误。把 `$env.config.display_errors.termination_signal` 设为 `false` 可以隐藏它。Nushell 始终会报告核心转储（core dump）。这两个 `display_errors` 设置只控制消息本身，无论哪种方式，命令都会失败并设置 `$env.LAST_EXIT_CODE`。

SIGPIPE 从不算作失败。当某个命令向一个下游命令已停止读取的管道写入时就会收到它，例如 `^yes | ^head -n 1` 中的 `yes`。该管道会成功，`$env.LAST_EXIT_CODE` 为 `0`。

这也适用于管道中间的外部命令：如果管道中**任何一个**外部命令失败，整个管道就会失败，即使它后面的命令执行成功了（类似于 Bash 中的 `set -o pipefail`）。此时 `$env.LAST_EXIT_CODE` 会被设为**最右边那个**失败命令的退出码。要自己处理失败，可以使用 [`try`](/commands/docs/try.md)，其 `catch` 闭包会收到一个带 `exit_code` 字段的错误记录；或者用 `complete` 捕获退出码：

```nu
try { ^false | lines } catch {|err| $err.exit_code }
# => 1
```

::: tip
这个管道行为是一个可以关闭的实验性选项，名为 `pipefail`。要关闭它，用 `nu --experimental-options '[pipefail=false]'` 启动 Nushell。[实验性选项](./configuration.md)列出了设置它的其他方式。

关闭 `pipefail` 后，只有管道的最后一条命令决定管道是否失败。`^false | ^cat` 会成功，`try` 没有可捕获的内容，`$env.LAST_EXIT_CODE` 为 `0`，即 `cat` 的退出码。当最后一条命令是 Nushell 命令时，例如 `^false | lines`，失败会被忽略且不设置 `$env.LAST_EXIT_CODE`。
:::

### Nushell 自身的退出状态

当脚本（`nu script.nu`）或命令字符串（`nu -c '...'`）在一个无人捕获的错误处停止时，Nushell 会以非零状态退出。该状态告诉调用程序出了什么问题：

- `1` 表示来自 Nushell 自身的错误，例如解析错误、失败的内置命令，或 [`error make`](/commands/docs/error_make.md)。
- 当外部命令失败时，使用该外部命令自身的退出码。一个停止在退出码为 `42` 的外部命令上的脚本，也会以 `42` 退出。
- 在类 Unix 系统上，当外部命令被信号 `N` 杀死时，为 `256 - N`。在 Nushell 内部，[`complete`](/commands/docs/complete.md) 和 `catch` 错误的 `exit_code` 字段把信号报告为 `-N`，而操作系统只保留其低 8 位，因此 SIGTERM（15）变成 `241`。Bash 则报告 `128 + N`（SIGTERM 为 `143`）。

```nu
nu -c 'error make {msg: boom}' | complete | get exit_code
# => 1
nu -c 'nu -c "exit 42"' | complete | get exit_code
# => 42
sh -c 'kill -TERM $$' | complete | get exit_code
# => -15
nu -c 'sh -c "kill -TERM $$"' | complete | get exit_code
# => 241
```

一个 `nu` 不接受的标志同样会得到 `1`，并且什么都不会运行，如[向 `nu` 传递标志](./configuration.md)所述。

要自己设置状态，请调用 [`exit`](/commands/docs/exit.md)。不带参数时，`exit` 给出 `0`，`exit 3` 给出 `3`。在类 Unix 系统上，操作系统只保留低 8 位，因此 `exit 300` 给出 `44`，`exit -1` 给出 `255`。

`exit` 不是错误，所以 `try` 不会阻止它。`catch` 代码块永远不会因 `exit` 而运行，但 `finally` 代码块会运行，随后 Nushell 以你给出的代码退出：

```nu
nu -c 'try { exit 4 } catch { print caught } finally { print cleanup }; print after' | complete
# => ╭───────────┬─────────╮
# => │ stdout    │ cleanup │
# => │           │         │
# => │ stderr    │         │
# => │ exit_code │ 4       │
# => ╰───────────┴─────────╯
```

`exit --abort` 连 `finally` 代码块也会一并跳过。

当你在空行上按 <kbd>Ctrl</kbd>+<kbd>D</kbd> 时，无论此时 `$env.LAST_EXIT_CODE` 是多少，交互式会话都会以状态 `0` 结束。要以其他状态结束，请带数字运行 `exit`。当未用 `--auto-kill` 派生的[后台任务](./background_jobs.md)正在运行时，第一次 <kbd>Ctrl</kbd>+<kbd>D</kbd> 只会发出警告，如[控制键绑定](./line_editor.md)所述。如果行编辑器无法从终端读取，Nushell 会打印错误并以状态 `1` 退出。

### 使用 Ctrl+C 中断

在 Nushell 代码运行时按 <kbd>Ctrl</kbd>+<kbd>C</kbd> 会引发一个 `Operation interrupted` 错误。循环、流以及诸如 [`sleep`](/commands/docs/sleep.md) 之类的长时间运行命令会在执行过程中检查它，因此错误会指向你按键时正在运行的命令：

```nu
for i in 1.. { sleep 100ms }
# => Error: nu::shell::error
# =>
# =>   × Operation interrupted
# =>    ╭─[repl_entry #1:1:16]
# =>  1 │ for i in 1.. { sleep 100ms }
# =>    ·                ──┬──
# =>    ·                  ╰── This operation was interrupted
# =>    ╰────
```

像其他任何错误一样，它会让脚本停止，且 `try` 可以捕获它。Nushell 会在 `catch` 运行之前清除中断状态，因此 `catch` 和 `finally` 代码块会一直运行到底：

```nu
try { sleep 1min } catch {|err| $err.msg }
# => Operation interrupted
```

外部命令会以 SIGINT 信号的形式直接收到该按键。在类 Unix 系统的 REPL 中，命令作为终端的前台任务运行，因此信号发给它而不是 Nushell。大多数命令收到信号后会停止，随后 Nushell 会像对待任何被信号终止的命令那样报告该信号：

```nu
^sleep 60
# => Error: nu::shell::terminated_by_signal
# =>
# =>   × External command was terminated by a signal
# =>    ╭─[repl_entry #1:1:2]
# =>  1 │ ^sleep 60
# =>    ·  ──┬──
# =>    ·    ╰── terminated by SIGINT (2)
# =>    ╰────
$env.LAST_EXIT_CODE
# => -2
```

`try` 会像捕获其他任何错误一样捕获这个错误。

当脚本运行外部命令时，<kbd>Ctrl</kbd>+<kbd>C</kbd> 也会到达 Nushell。如果该外部命令捕获了信号并正常退出，脚本仍会停止，并在它的下一条命令处报 `Operation interrupted`。

## 使用 [`complete`](/commands/docs/complete.md) 命令

[`complete`](/commands/docs/complete.md) 命令让你可以把外部命令运行到底，并把 stdout、stderr 和退出码一起收集到一个记录中。

如果我们尝试对一个不存在的文件运行外部命令 `cat`，就可以看到 [`complete`](/commands/docs/complete.md) 如何处理这些流，包括被重定向的 stderr：

```nu
cat unknown.txt | complete
# => ╭───────────┬─────────────────────────────────────────────╮
# => │ stdout    │                                             │
# => │ stderr    │ cat: unknown.txt: No such file or directory │
# => │           │                                             │
# => │ exit_code │ 1                                           │
# => ╰───────────┴─────────────────────────────────────────────╯
```

`stderr` 的值以换行结尾，这就是表格中消息后面显示一个空行的原因。

当输出是有效 UTF-8 时，`stdout` 和 `stderr` 是字符串；否则该字段以 `binary` 值保存字节：

```nu
^printf '\377\376' | complete | describe
# => record<stdout: binary, stderr: string, exit_code: int>
```

`complete` 只接受外部命令的输出，其他任何内容都会报错：

```nu
ls | complete
# => Error: nu::shell::error
# =>
# =>   × Complete only works with external commands
# =>    ╭─[repl_entry #1:1:6]
# =>  1 │ ls | complete
# =>    ·      ────┬───
# =>    ·          ╰── complete only works on external commands
# =>    ╰────
```

`complete` 不会把退出码放进 `$env.LAST_EXIT_CODE`。失败命令的退出码只存在于该记录中。

## `echo`、`print` 和 `log` 命令

[`echo`](/commands/docs/echo.md) 命令主要用于*管道*。它返回自己的参数，忽略管道传入的值。通常没什么理由用它，直接把值原样写出来即可。

相比之下，[`print`](/commands/docs/print.md) 命令会把给定的值打印到 stdout，或用 `--stderr`（`-e`）打印到 stderr。与 [`echo`](/commands/docs/echo.md) 不同，这个命令不返回任何值（`print | describe` 会返回 "nothing"）。由于该命令没有输出，把它与其他命令用管道连接没有意义。

`print` 会把每个参数打印在各自的一行上，并像 REPL 显示结果那样把结构化值显示为表格。`--no-newline`（`-n`）会省略行尾的换行。只有在没有参数时，`print` 才打印管道输入：

```nu
print a [1 2]
# => a
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => ╰───┴───╯
"piped" | print "argument"
# => argument
```

`--raw`（`-r`）跳过表格。列表按每行一项打印，其他值按文本打印。二进制数据按字节本身输出，不追加行尾换行，因此 `0x[41 42 43] | print --raw` 会打印 `ABC`。

`print` 直接写入 Nushell 自身的 stdout 或 stderr，因此[文件重定向](#文件重定向)捕获不到它。`print -e oops e> err.log` 仍会在屏幕上显示 `oops`，而 `err.log` 为空。要把文本写进文件，请把它作为值返回并重定向该值，或使用 [`save`](/commands/docs/save.md)。

[标准库](/book/standard_library.md)中有用于以不同日志级别输出消息的命令。例如：

@[code](@snippets/book/std_log.nu)

![日志消息示例](../../assets/images/0_79_std_log.png)

输出的日志级别可以用 [`NU_LOG_LEVEL`](/book/special_variables.md#env-nu-log-level) 环境变量设置：

```nu
NU_LOG_LEVEL=DEBUG nu std_log.nu
```

每个 `log` 命令都写入 stderr，因此它的消息不会进入管道，也不会进入用 `o>` 重定向的文件。[`std/log`](/book/standard_library/log.md) 说明了一条日志行的格式以及 `--short`、`--format` 和 `--context` 标志。

## 文件重定向

如果你想把外部命令的 stdout 重定向到文件，可以用 `out>` 后接文件路径。类似地，可以用 `err>` 重定向 stderr：

```nu
cat unknown.txt out> out.log err> err.log
```

如果你想把 stdout 和 stderr 都重定向到同一个文件，可以用 `out+err>`：

```nu
cat unknown.txt out+err> log.log
```

注意 `out` 可以简写为 `o`，`err` 可以简写为 `e`。所以下面的例子与上面的等价：

```nu
cat unknown.txt o> out.log e> err.log

cat unknown.txt o+e> log.log
```

把同一个文件命名两次，例如 `o> log.log e> log.log`，会把它打开两次，两个流会覆盖彼此的文本而不是轮流写入。请改用 `o+e>`。

`>` 形式会替换文件内容。若要改为追加到文件末尾，请使用 `>>`。两种形式都会在文件尚不存在时创建它：

```nu
nu -c 'print one' o> out.log
nu -c 'print two' o>> out.log
open out.log
# => one
# => two
```

组合形式可以按任意顺序命名流，因此 `e+o>` 和 `err+out>` 与 `o+e>` 作用相同。下表列出了所有重定向操作符，包括下文介绍的[管道重定向](#管道重定向)：

| 操作符                                         | 作用                                     |
| ---------------------------------------------- | ---------------------------------------- |
| `o>`, `out>`                                   | 将标准输出写入文件并替换原有内容         |
| `o>>`, `out>>`                                 | 将标准输出追加到文件末尾                 |
| `e>`, `err>`                                   | 将标准错误写入文件并替换原有内容         |
| `e>>`, `err>>`                                 | 将标准错误追加到文件末尾                 |
| `o+e>`, `out+err>`, `e+o>`, `err+out>`         | 将两个输出流一并写入同一个文件并替换内容 |
| `o+e>>`, `out+err>>`, `e+o>>`, `err+out>>`     | 将两个输出流一并追加到同一个文件末尾     |
| `e>\|`, `err>\|`                               | 将标准错误通过管道传给下一条命令         |
| `o+e>\|`, `out+err>\|`, `e+o>\|`, `err+out>\|` | 将两个输出流一并通过管道传给下一条命令   |

此外，文件路径可以使用任何表达式，只要它的值是字符串：

```nu
use std
cat unknown.txt o+e> (std null-device)
```

`std null-device` 返回系统的空设备，在类 Unix 上为 `/dev/null`，在 Windows 上为 `\\.\NUL`，因此这个例子会把两个流都丢弃。在 `use std/util *` 之后，该命令也可以写作 `null-device`。`std/util` 还把该路径作为常量 `null_device` 导出，用于 Nushell 在解析代码时就需要该值的地方，例如参数的默认值。[`null-device` 与 `null_device`](/book/standard_library/util.md#null-device-and-null-device)给出了一个示例。

不是字符串的路径，例如 `o> (1 + 1)` 中的数字，会报 `cant_convert` 错误。路径中开头的 `~` 会展开为你的主目录，相对路径则从当前目录开始。路径永远不会被当作通配符处理，因此 `o> *.log` 会写入一个名为 `*.log` 的文件。目录必须已经存在，因此像 `missing/out.log` 这样的路径会报 `not_found` 错误。

分号遵循既定的管道行为。在下面的例子中，第一个外部命令打印到 stdout，第二个外部命令的 stdout 成为括号子表达式的输出，并被管道传入 `test.txt`。

```nu
(nu -c 'print hello'; nu -c 'print world') o> test.txt
# => hello
open test.txt
# => world
```

要合并输出，请把它们放进一个代码块并用 `do` 执行：

```nu
let text = "hello\nworld"
do { $text | head -n 1; $text | tail -n 1 } o> out.txt
open out.txt
# => hello
# => world
```

这种外部命令的行为与 Nushell 原生表达式不同——在后者中，第一条命令的 stdout 会被丢弃：

```nu
('hello'; 'world') o> test.txt
open test.txt
# => world
```

当被重定向的命令是 Nushell 命令时，Nushell 会把它的结果以文本形式写入文件。字符串或数字原样写入，二进制数据按字节本身写入，列表按每行一项写入。记录、表格或列表中的列表无法以这种方式写入。请先转换它，例如用 [`to json`](/commands/docs/to_json.md)：

```nu
[a b c] o> list.txt
open list.txt
# => a
# => b
# => c
{name: nu} o> record.txt
# => Error: nu::shell::cant_convert
# =>
# =>   × Can't convert to string.
# =>    ╭─[repl_entry #3:1:1]
# =>  1 │ {name: nu} o> record.txt
# =>    · ─────┬────
# =>    ·      ╰── can't convert record<name: string> to string
# =>    ╰────
```

`e>` 只收集外部命令的 stderr。Nushell 命令不返回 stderr 流，因此对它使用 `e>` 会留下一个空文件。

## 管道重定向

如果外部命令后面跟的是普通管道 `|`，它会把该外部命令的 stdout 重定向为下一个命令的输入。若要改为重定向该外部命令的 stderr，可以使用 stderr 管道 `err>|` 或 `e>|`：

```nu
nu -c 'print -e error' e>| str uppercase
# => ERROR
```

当然也有对应的管道用于合并 stdout 与 stderr，即 `out+err>|` 或 `o+e>|`：

```nu
nu -c 'print output; print -e error' o+e>| str uppercase
# => OUTPUT
# => ERROR
```

单独 stdout 没有对应的管道重定向，因为普通的 `|` 已经完成了这项工作。`o>|` 和 `out>|` 是解析错误：

```nu
nu -c 'print hello' o>| str uppercase
# => Error: nu::parser::parse_mismatch
# =>
# =>   × Parse mismatch: expected `|`.  Redirecting stdout to a pipe is the same as
# =>   │ normal piping..
# =>    ╭─[repl_entry #1:1:21]
# =>  1 │ nu -c 'print hello' o>| str uppercase
# =>    ·                     ─┬─
# =>    ·                      ╰── expected `|`.  Redirecting stdout to a pipe is the same as normal piping.
# =>    ╰────
# =>   help: Check the syntax around this position — a typo, missing delimiter, or
# =>         wrong separator is common.
```

::: note
由于失败的外部命令会让整个管道失败（参见[退出码](#退出码)），以错误退出的命令其被重定向的输出可能会丢失。例如，`cat unknown.txt e>| str uppercase` 什么也不打印，因为 `cat` 以退出码 1 结束。当你同时需要失败命令的输出和退出码时，请使用 [`complete`](#使用-complete-命令)。
:::

与文件重定向不同，管道重定向不适用于表达式内的所有命令。相反，只有表达式中的最后一个命令会受到影响。例如，在下面的代码片段中，只有第二个 `nu` 命令的 stdout 和 stderr 会被管道重定向，因此只有它的输出被转换成大写。

```nu
(nu -c 'print -e one'; nu -c 'print -e two') o+e>| str uppercase
# => one
# => TWO
```

## 允许重定向的位置

重定向属于它前面的那条命令。前面没有命令的重定向，例如 `ls | o> out.txt`，是一个错误：

```nu
ls | o> out.txt
# => Error: nu::parser::unexpected_redirection
# =>
# =>   × Unexpected redirection.
# =>    ╭─[repl_entry #1:1:6]
# =>  1 │ ls | o> out.txt
# =>    ·      ─┬
# =>    ·       ╰── redirecting nothing
# =>    ╰────
```

定义或加载代码的关键字不能被重定向：`def`、`extern`、`module`、`use`、`hide`、`overlay` 的子命令、`plugin use`、`source`、`source-env` 和 `run`，以及它们的 `export` 形式。`for` 也属于同一组。每一个都会报 "Redirection can not be used with" 后跟该关键字的错误：

```nu
for i in 1..2 { ^echo $i } o> loop.txt
# => Error: nu::parser::error
# =>
# =>   × Redirection can not be used with for.
# =>    ╭─[repl_entry #1:1:28]
# =>  1 │ for i in 1..2 { ^echo $i } o> loop.txt
# =>    ·                            ─┬
# =>    ·                             ╰── not allowed here
# =>    ╰────
```

`alias` 会用另一种错误拒绝重定向。`alias l = ls o> x.txt` 是 "Can't create alias to expression"。

要重定向某个循环打印的内容，请在 [`do`](/commands/docs/do.md) 内运行它，并重定向这个 `do` 调用。文件重定向会作用于其中每一个外部命令：

```nu
do { for i in 1..2 { ^echo $i } } o> loop.txt
open loop.txt
# => 1
# => 2
```

## 丢弃输出

[`ignore`](/commands/docs/ignore.md) 命令会丢弃前一个命令的输出。默认情况下，它会消耗 stdout，并让外部命令的 stderr 照常显示到屏幕上。使用 `--stderr` 可以改为消耗 stderr，同时使用两个标志则可以完全静默该命令：

```nu
nu -c 'print output; print -e error' | ignore
# => error
nu -c 'print output; print -e error' | ignore --stderr
# => output
nu -c 'print output; print -e error' | ignore --stdout --stderr
```

`ignore` 也会忽略非零的退出码，所以 `^false | ignore` 不会让脚本中断。加上 `--show-errors` 可以让错误继续抛出并设置 `$env.LAST_EXIT_CODE`。

当紧挨 `ignore` 之前的 Nushell 命令失败时，普通的 `ignore` 会让错误继续抛出。`ignore --stderr` 会像丢弃其他任何错误输出一样丢弃它，脚本继续运行：

```nu
ls missing.txt | ignore --stderr; "still running"
# => still running
```

`--show-errors` 也会让本会被 `--stderr` 丢弃的失败继续抛出。它会把 `$env.LAST_EXIT_CODE` 设为外部命令的退出码；若是 Nushell 命令失败则设为 `1`，若没有失败则设为 `0`。

## 检查是否为终端

脚本可能只希望在有人看着的时候才打印颜色或进度输出。[`is-terminal`](/commands/docs/is-terminal.md) 用于检查 Nushell 进程的 stdin、stdout 或 stderr 是否连接到终端（`--stdin`、`--stdout` 或 `--stderr`）。例如，子 `nu` 进程在输出直接到屏幕时能看到终端，但在输出被管道传给另一个命令时就看不到了：

```nu
nu -c 'is-terminal --stdout'
# => true
nu -c 'is-terminal --stdout' | str trim
# => false
```

不带标志时，`is-terminal` 检查 stdout。它每次调用只检查一个流，因此给它两个标志是一个错误。要测量终端、向它提问或清空它，参见[使用终端](./terminal.md)。

`is-terminal` 询问的是 Nushell 进程。[`is-redirected`](/commands/docs/is-redirected.md) 询问的是某个自定义命令。在自定义命令内部调用时，它会告诉该命令的结果是否将发往屏幕以外的某处，例如传入另一个命令、某个变量或某个文件。在 REPL 中，这两个答案不同，因为 stdout 始终是终端：

```nu
def report [] { print $"redirected: (is-redirected), terminal: (is-terminal)" }
report
# => redirected: false, terminal: true
report | ignore
# => redirected: true, terminal: true
```

`is-redirected` 在命令体的任何位置都给出相同的答案，因此你可以在 `if` 条件或 `let` 中调用它。被丢弃的结果也算作被重定向。这涵盖了 `| ignore`，也涵盖某个调用不是脚本或代码块的最后一条语句的情况，因为只有最后一条语句的值会被显示。当某个命令把另一条命令的结果作为自己的结果返回时，内层命令会得到外层调用的答案。在任何自定义命令之外，`is-redirected` 为它所在的管道作答。

它看的是 Nushell 把值发往何处，而不是进程的 stdout。`nu -c 'def r [] { is-redirected }; r' | cat` 会打印 `false`，因为 `r` 的值发往显示器，只有显示器的输出才进入管道。要只在两项检查一致时才为人格式化输出：

```nu
def services [] {
    let rows = [[name state]; [web up] [db down]]
    if (is-terminal --stdout) and not (is-redirected) {
        $rows | each {|r| $"($r.name) is ($r.state)" } | str join "\n"
    } else {
        $rows
    }
}
services
# => web is up
# => db is down
services | where state == down
# => ╭───┬──────┬───────╮
# => │ # │ name │ state │
# => ├───┼──────┼───────┤
# => │ 0 │ db   │ down  │
# => ╰───┴──────┴───────╯
```

## 原始流

在 Nushell 内部，stdout 和 stderr 都表现为"原始流"。这些是字节流，而不是 Nushell 内部命令所使用的结构化数据。

因为字节流可能很难处理，尤其是把输出当作文本数据来用又很常见，Nushell 会尝试把原始流转换为文本数据。这使得其他命令可以拉取外部命令的输出，并接收它们可以进一步处理的字符串。

Nushell 尝试用 UTF-8 转换为文本。如果在任何时候转换失败，流的其余部分就会被假定始终为字节。

如果你想对字节流的解码有更多控制，可以使用 [`decode`](/commands/docs/decode.md) 命令。[`decode`](/commands/docs/decode.md) 命令可以插在管道中外部命令（或其他产生原始流的命令）之后，并根据你给它的参数来处理字节解码。例如，你可以这样解码 shift-jis 文本：

```nu
0x[8a 4c] | decode shift-jis
# => 貝
```

不带参数时，`decode` 会根据字节猜测编码。猜测需要一些文本作为依据，因此在你知道编码时请直接指定名称。对上面这两个字节，猜测结果是错的：

```nu
0x[8a 4c] | decode
# => ŠL
```

名称可以是 [WHATWG 编码标准](https://encoding.spec.whatwg.org/#names-and-labels)中的任何标签，例如 `utf-8`、`utf-16be`、`shift_jis`、`gbk`、`euc-kr`、`latin1` 或 `windows-1252`，大小写均可。`utf16` 也可用，作为 `utf-16le` 的名称。某些 DOS 代码页可以用数字指定：`437`、`737`、`775`、`850`、`852`、`855`、`858`、`860`、`861`、`862`、`863`、`865` 和 `866`。未知标签（如 `utf-9`）会报错。

`decode` 从不会因字节本身而失败。在该编码中无效的字节序列会变成替换字符 `�`。当输入以 UTF-8 或 UTF-16 字节顺序标记开头时，将由该标记而非你给出的名称决定编码：

```nu
0x[41 ff 42] | decode utf-8
# => A�B
0x[ef bb bf 41] | decode shift_jis
# => A
```
