# 使用终端

大多数 Nushell 命令处理数据，把绘制交给显示层。本页的命令则直接处理终端本身。它们测量终端、向终端提问、读取用户输入、清屏，并产生面向终端的文本：网格、超链接和更短的转义序列。要判断输出到底是否发往终端，参见[检查终端](./stdout_stderr_exit_codes.md)。颜色在[为字符串着色](./working_with_strings.md) 和[着色与主题](./coloring_and_theming.md) 中介绍。关于机器而非终端的信息，例如 `sys` 命令，参见[系统实用手册](/zh-CN/cookbook/system.md)。

## 终端的大小

[`term size`](/commands/docs/term_size.md) 以 `columns` 返回终端宽度，以 `rows` 返回其高度。父命令 [`term`](/commands/docs/term.md) 只打印 `term size` 和 `term query` 的帮助。

```nu
term size
# => ╭─────────┬─────╮
# => │ columns │ 120 │
# => │ rows    │ 50  │
# => ╰─────────┴─────╯
```

在 Linux 和 macOS 上，`term size` 询问控制终端，因此即便 Nushell 的输出进入管道或文件，它也能给出正确答案。完全没有终端时（例如 cron 任务），它使用 Nushell 启动时环境中的 [`COLUMNS` 和 `LINES`](./special_variables.md)，或者除非两者都设置了，否则用 80 乘 24。从未被设置过大小的伪终端报告 0 乘 0，`term size` 会原样传递。在 Windows 上，Nushell 没有控制台时它返回 0 乘 0。

`table`、`grid` 和 `help` 会按此宽度折行，默认的 [`display_output` 钩子](./hooks.md) 会检查 `(term size).columns` 来决定是否展开嵌套表格。

## 向终端提问

终端会以「回打一个答复」的方式回应某些转义序列，就好像答复来自键盘一样。例如光标位置、背景色，以及在允许的终端中还有剪贴板。[`term query`](/commands/docs/term_query.md) 写出这样的查询并从标准输入读取答复。读取期间它把终端置于原始模式，因此答复不会被回显，并且会丢弃在它发出查询之前就在等待的按键。[`std/clip`](/book/standard_library/clip.md) 用它从剪贴板粘贴。

查询是字符串或二进制值，答复以二进制返回，因为它可能包含任意字节。用 [`decode`](/commands/docs/decode.md) 把它转成字符串。`--prefix`（`-p`）和 `--terminator`（`-t`）描述答复的形状。前缀会逐字节检查并移除，读取在终止符处停止，终止符也会被移除。`--keep`（`-k`）会把两者都留在结果中。这里终端报告光标位于第 12 行、第 40 列：

```nu
term query (ansi cursor_position) --prefix (ansi csi) --terminator R | decode | split row ';' | into int | {row: $in.0, column: $in.1}
# => ╭────────┬────╮
# => │ row    │ 12 │
# => │ column │ 40 │
# => ╰────────┴────╯
```

有几件事可能出错：

- 不理解该查询的终端永不答复，`term query` 会一直等待。按 Ctrl+C。带 `--terminator` 时，那是 "Operation interrupted" 错误；不带它时，`term query` 总是读取到 Ctrl+C 并返回它读到的一切，且不报错。
- 当答复不以 `--prefix` 开头时，错误是 "Input did not begin with expected sequence"。不带 `--prefix` 再运行查询可查看终端发送了什么。
- 自定义补全器无法从终端读取，`term query` 在那里会报 "Interactive input is unavailable in this context"。完全没有终端时（例如 cron 任务或在 Unix 上与终端分离的 [MCP 服务器](./mcp.md)），它会报 I/O 错误。

## 读取用户输入

[`input`](/commands/docs/input.md) 显示可选的提示，读取用户输入直到回车，并作为字符串返回。退格删除最后一个字符。Ctrl+C 会以 "Operation interrupted" 错误中止 `input`，其他 Ctrl 和 Alt 组合键被忽略。

```nu
let name = input "Name: "
```

这些标志会改变它的读取方式：

- `--suppress-output`（`-s`）不显示用户输入的内容，用于密码或令牌。
- `--numchar`（`-n`）在读到该字节数后停止，不等待回车，因此 `input -n 1` 读取单个 ASCII 键。该数字至少为 1。与 `-s` 组合可在不显示的情况下读取一个键。
- `--bytes-until-any`（`-u`）也会在你给出的字符串中出现的第一个字符处停止，并把该字符排除在外。在 `input -u ",;"` 之后，输入 `ab,` 返回 `ab`。回车仍会结束输入，结果是字符串。停止列表请使用 ASCII 字符。
- `--default`（`-d`）是用户不输入任何内容直接回车时返回的值。带提示时，`input` 会把它显示在提示之后，例如 `Name:  (default: guest)`。

`--reedline` 用与 Nushell 提示符相同的行编辑器读取该行，因此用户可以移动光标并编辑文本。在此模式下，通过管道输入 `input` 的字符串列表会成为可用方向上键逐步翻阅的历史，`--default` 会填好这一行供编辑，Ctrl+D 返回 `null`。`-s`、`-n` 和 `-u` 都不起作用。

```nu
[red green blue] | input --reedline "Color: "
```

`--history-file` 把该历史保存在文本文件中，每行一个条目。`input` 在开始时读取它，并把新行以及通过管道输入的字符串保存进去。文件不存在时会创建它。`--max-history` 设置历史容纳多少条目，默认 1000，文件会被裁剪到该数量。这两个标志各自都会自行开启 `--reedline`。

没有终端时（例如 cron 任务或在 Unix 上与终端分离的 [MCP 服务器](./mcp.md)），`input` 会报 I/O 错误（`nu::shell::io::uncategorized_error`）。在[自定义补全器](./custom_completions.md) 中，它报 "Interactive input is unavailable in this context"。要让用户从列表中挑选，使用 [`input list`](/commands/docs/input_list.md)（参见[选择列表](./tui.md)）；要读取带修饰键的单次按键，使用 [`input listen`](/commands/docs/input_listen.md)。

## 清屏

[`clear`](/commands/docs/clear.md) 把光标移到左上角并清屏。它还会清空终端的回滚缓冲区，因此你无法向上滚动查看之前的输出。`--keep-scrollback`（`-k`）保留回滚缓冲区。

`clear` 不返回任何东西。它把转义序列直接写到 Nushell 的标准输出，因此 `clear | ignore` 和 `let x = (clear)` 仍会清屏，而当脚本输出被重定向到文件时，这些序列会进入文件。

## 把列表排成网格

[`grid`](/commands/docs/grid.md) 像其他 shell 中的 `ls` 那样把列表排成列。条目先从上到下，再从左到右。网格使用 `term size` 给出的宽度，除非你设置 `--width`（`-w`），`--separator`（`-s`）会把默认分隔符 `│`（两侧各带一个空格）替换掉：

```nu
seq 1 12 | grid --width 30
# => 1 │ 3 │ 5 │ 7 │ 9  │ 11
# => 2 │ 4 │ 6 │ 8 │ 10 │ 12
[a b c d e f g h i j k l] | grid --width 20 --separator "  "
# => a  c  e  g  i  k
# => b  d  f  h  j  l
```

结果是一个以换行符结尾的单一字符串，因此你可以保存它，或像[别名](./aliases.md) 中的 `lsg` 命令那样用 `str trim` 去掉换行符。当某个条目比网格还宽时，`grid` 会报例如 "Couldn't fit grid into 10 columns" 的错误。

对于记录列表，`grid` 显示 `name` 列，因此 `ls | grid` 列出文件名。没有 `name` 列的记录会整个显示，例如 `{a: 1, b: 2}`。传入列名或单元格路径可显示别的，例如 `grid size`。此时每条记录都需要该列，否则 `grid` 报 "Cannot find column"。其他值会被转成文本，因此嵌套列表显示为 `[1, 2]`。输入必须是列表。范围会报 "Command does not support range input"，或者当 Nushell 只在运行时才发现时报 "Input type not supported"，单个字符串也以同样方式失败，因此要先把范围转成列表，就像上面 `seq 1 12` 所做的。

`--color`（`-c`）像 `ls` 给文件名着色那样给每个条目着色，使用 [`LS_COLORS`](./coloring_and_theming.md)。它把每个条目当作相对于当前目录的路径，并且在[颜色被关闭](./coloring_and_theming.md) 时不做任何事。`--icons`（`-i`）在每个条目前放一个文件类型图标，这需要终端装有 [Nerd Font](https://www.nerdfonts.com/) 字体。

## 超链接

[`ansi link`](/commands/docs/ansi_link.md) 把文本包在 OSC 8 转义序列中，多数现代终端会把它显示为可点击的链接。输入字符串是链接目标，可见文本是目标本身，或你给出的 `--text`（`-t`）。不支持 OSC 8 的终端只显示文本。

```nu
"https://www.nushell.sh" | ansi link --text Nushell | str replace --all "\e" '\e'
# => \e]8;;https://www.nushell.sh\e\Nushell\e]8;;\e\
```

转义序列会计入字符串长度。对该链接，`str length` 给出 43，而经过 [`ansi strip`](/commands/docs/ansi_strip.md) 后为 7。

字符串列表会变成链接列表。对于表格或记录，指定存放目标的列，例如 `$sites | ansi link url`。`--text` 会给每个链接相同的文本，因此要从另一列取文本，请对每一行调用 `ansi link`。在支持 OSC 8 的终端中，`url` 列随后会显示可点击的名称：

```nu
[[name url]; [Nushell https://www.nushell.sh] [Reedline https://github.com/nushell/reedline]]
| update url {|row| $row.url | ansi link --text $row.name }
# => ╭───┬──────────┬──────────╮
# => │ # │   name   │   url    │
# => ├───┼──────────┼──────────┤
# => │ 0 │ Nushell  │ Nushell  │
# => │ 1 │ Reedline │ Reedline │
# => ╰───┴──────────┴──────────╯
```

不是字符串的值（例如你所指定列中的 int）是类型不匹配错误。不带列名传入的记录或表格同样如此。缺少某列是 "Cannot find column" 错误。`ls` 不用 `ansi link` 也能让文件名可点击；参见 [`ls.clickable_links`](./config_reference.md)。

## 缩短转义序列

带颜色的输出常常携带多于所需的转义序列：一个 reset 紧接另一个 reset，或在某些文本使用之前又重新设置一次颜色。[`ansi opt`](/commands/docs/ansi_opt.md) 会移除不起作用的序列，并把其余序列写成最短形式，使文本在终端中看起来一样而占用更少字节。这在存储彩色输出或通过慢速连接发送时很有帮助。它不认识的序列原样通过。

```nu
let colored = [error warn info] | each { $"(ansi reset)(ansi red_bold)($in)(ansi reset)" } | str join " "
$colored | ansi opt --stats | select input output saved fell_back
# => ╭───────────┬───────╮
# => │ input     │ 60 B  │
# => │ output    │ 46 B  │
# => │ saved     │ 14 B  │
# => │ fell_back │ false │
# => ╰───────────┴───────╯
```

字符串作为字符串返回，二进制作为二进制返回。外部命令的输出会以流的方式逐段缩短，例如 `^ls --color=always | ansi opt`。整个字符串或二进制绝不会变大。当缩短后的形式反而更长时，`ansi opt` 原样返回输入，`--stats` 报告 `fell_back: true`。流则没有这种保证。

结果可能依赖颜色从一行延续到下一行。请把它整体写到终端；用 `lines` 拆分可能丢失颜色。

三个标志改变它的缩短方式：

- `--compat`（`-c`）避免旧终端可能拒绝的简写，例如空参数（`\e[;31m` 变成 `\e[0;31m`）或以 BEL 结束的字符串。
- `--visual` 去掉看不见的颜色，例如空格的前景色。某些复制或录制终端输出的工具会保留那些颜色，这样做会丢掉它们。
- `--rep` 把一串相同字符写成该字符加上一个 REP 序列，因此 `"──────────" | ansi opt --rep --show` 给出 `─\e[9b`。不支持 REP 的终端会丢掉重复的字符。

`--visual` 和 `--rep` 一起使用时输出最小。

除了缩短后的文本，还有六个标志各返回一份「改了什么」的视图。一次只能用一个；用两个会报 "Incompatible parameters" 错误。

- `--show` 返回缩短后的文本，每个转义字符写作 `\e`。
- `--stats`（`-s`）返回一个记录，含各项大小、节省百分比、缩短前后的序列数量、`fell_back`、按序列种类划分的字节 `breakdown`，以及所做出的 `changes` 连同各自节省的字节数。
- `--diff` 返回一个表格，两段文本之间序列发生变化的每一处占一行：`from`、`to` 和 `saved`。
- `--explain` 返回一个表格，每个输入序列占一行：它的含义、`outcome`、`output` 和 `why`。结果有 `kept`、`rewritten`、`folded`（等到文本需要时，作为后续序列的一部分写出）、`merged`（与相邻的移动或模式变更合并）、`no effect`、`superseded`（在起作用之前被后续序列替换）和 `barrier`（原样复制，此后 `ansi opt` 不再对终端状态作任何假设）。
- `--hotspot` 为每行返回一行，含缩短前后花费的转义字节，以及按成本渐深着色着的文本。
- `--html` 返回一个汇总所有视图的 HTML 页面。当输入来自以 `open --raw` 打开的文件时，页面以文件名作为标题。
