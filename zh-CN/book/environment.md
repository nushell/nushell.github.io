# 环境

Shell 中的一个常见任务是控制外部应用程序将使用的环境。这通常是自动完成的，因为环境会被打包，并在外部应用程序启动时一并交给它。不过有时，我们希望更精确地控制某个应用程序能看到哪些环境变量。

你可以通过 `$env` 变量查看当前的环境变量：

```nu
$env | table -e
# => ╭──────────────────────┬───────────────────────────────────────────────────────────────────────────╮
# => │ ENV_CONVERSIONS      │ {record 0 fields}                                                         │
# => │ HOME                 │ /Users/jelle                                                              │
# => │ LSCOLORS             │ GxFxCxDxBxegedabagaced                                                    │
# => │                      │ ╭───┬──────────────────────────────────────────────────────────────╮      │
# => │ NU_LIB_DIRS          │ │ 0 │ /Users/jelle/Library/Application Support/nushell/scripts     │      │
# => │                      │ │ 1 │ /Users/jelle/Library/Application Support/nushell/completions │      │
# => │                      │ ╰───┴──────────────────────────────────────────────────────────────╯      │
# => │ NU_PLUGIN_DIRS       │ [list 0 items]                                                            │
# => │ NU_VERSION           │ 0.116.0                                                                   │
# => │                      │ ╭───┬──────────╮                                                          │
# => │ PATH                 │ │ 0 │ /usr/bin │                                                          │
# => │                      │ │ 1 │ /bin     │                                                          │
# => │                      │ ╰───┴──────────╯                                                          │
# => │ ...                  │ ...                                                                       │
# => ╰──────────────────────┴───────────────────────────────────────────────────────────────────────────╯
```

在 Nushell 中，环境变量可以是任意值、具有任意类型。你可以用 `describe` 命令查看环境变量的类型，例如：`$env.PROMPT_COMMAND | describe`。

要把环境变量发送给外部应用程序，需要将值转换为字符串。有关其工作原理，请参阅[环境变量转换](#环境变量转换)。

环境最初由 Nu 的[配置文件](configuration.md)以及运行 Nu 时所在的环境共同创建。

## 设置环境变量

设置环境变量有多种方式：

### $env.VAR 赋值

使用 `$env.VAR = "val"` 是最直接的方法

```nu
$env.FOO = 'BAR'
```

因此，例如要扩展 `PATH` 变量，可以这样做。

```nu
$env.PATH = ($env.PATH | prepend '/path/you/want/to/add')
# or, with a Windows path:
# $env.PATH = ($env.PATH | prepend 'C:\path\you\want\to\add')
```

这里我们把文件夹前置到路径中已有的文件夹之前，因此它的优先级最高。
如果想让它优先级最低，可以改用 [`append`](/commands/docs/append.md) 命令。

### [`load-env`](/commands/docs/load-env.md)

如果你要设置多个环境变量，可以用 [`load-env`](/commands/docs/load-env.md) 创建一个由名称/值对组成的表格，并一次性加载多个变量：

```nu
load-env { "BOB": "FOO", "JAY": "BAR" }
```

`load-env` 也接受记录作为管道输入，适合输出一条记录的命令，例如 `direnv export json | from json | load-env`。参见 [Direnv](/zh-CN/cookbook/direnv.md)。

每个字符串值都会经过 `$env.ENV_CONVERSIONS` 中对应的 `from_string` 转换，字符串形式的 `PATH` 会变成列表。参见[环境变量转换](#环境变量转换)。`--no-convert` 会原样设置给定的值。若某次转换失败，`load-env` 不会设置任何变量，除非记录中含有 `ENV_CONVERSIONS` 键。

有三种键比较特殊。`config` 键会像给 `$env.config` 赋值那样，立即把其中的设置应用到 `$env.config`。`PWD`、`FILE_PWD` 和 `CURRENT_FILE` 会以错误被拒绝。参见[自动变量](#自动变量)。`ENV_CONVERSIONS` 键会改变处理顺序：`load-env` 先按原样设置记录中的每个值，然后像给 `$env.ENV_CONVERSIONS` 赋值那样，对所有字符串变量运行新的转换。因此一条记录可以同时携带某个转换和它要转换的变量：

```nu
load-env { ENV_CONVERSIONS: { FOO: { from_string: { split row '-' } } }, FOO: 'a-b' }
$env.FOO
# => ╭───┬───╮
# => │ 0 │ a │
# => │ 1 │ b │
# => ╰───┴───╯
```

当其中某个转换失败时，`load-env` 会报告错误，但记录中的值仍保持已设置状态。[`with-env`](/commands/docs/with-env.md) 对 `ENV_CONVERSIONS` 键的处理方式相同。

### 单次生效的环境变量

这类变量只在执行某个代码块的期间临时生效。
详情参见[一次性环境变量](environment.md#一次性环境变量)。

### 调用用 [`def --env`](/commands/docs/def.md) 定义的命令

详情参见[在自定义命令中定义环境](custom_commands.md#在自定义命令中更改环境)。

### 使用模块的导出

详情参见[模块](modules.md)。

## 读取环境变量

单个环境变量是存储在 `$env` 变量中的记录的字段，可以用 `$env.VARIABLE` 读取：

```nu
$env.FOO
# => BAR
```

有时，你可能想访问一个可能未设置的环境变量。可以考虑使用[可选操作符](navigating_structured_data.md)来避免报错：

```nu
$env.NOT_SET | describe
# => Error: nu::shell::column_not_found
# =>
# =>   × Cannot find column 'NOT_SET'
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ $env.NOT_SET | describe
# =>    · ──────┬─────┬
# =>    ·       │     ╰── value originates here
# =>    ·       ╰── column 'NOT_SET' is missing in one or more values
# =>    ╰────
# =>   help: If some rows have this column, try using 'NOT_SET?' for optional access, or pre-fill using the `default` command

$env.NOT_SET? | describe
# => nothing

$env.NOT_SET? | default "BAR"
# => BAR
```

或者，也可以用 `in` 检查某个环境变量是否存在：

```nu
$env.FOO
# => BAR

if "FOO" in $env {
    echo $env.FOO
}
# => BAR
```

### 大小写敏感性

Nushell 的 `$env` 不区分大小写，与操作系统无关。尽管 `$env` 的行为大体像记录，但它的特殊之处在于读取或更新时会忽略大小写。这意味着，例如 `$env.PATH`、`$env.Path` 或 `$env.path` 都可以使用，且在任何操作系统上效果完全相同：

```nu
$env.FOO = 'BAR'
$env.foo
# => BAR
```

这只适用于用单元格路径直接访问 `$env` 的情况，例如 `$env.foo`。当 `$env` 作为值使用时（例如被管道传入某个命令，或与 `in` 操作符一起使用），它是一个键区分大小写的普通记录。因此，若想以区分大小写的方式读取 `$env`，请使用 `$env | get FOO`（`$env | get foo` 会报错）或 `"FOO" in $env`。

当你用不同的拼写更新变量时，无论用 `$env.foo = ...` 还是 [`load-env`](/commands/docs/load-env.md)，Nushell 都会修改已有的变量并保留它原来的拼写。外部命令看到的就是这个拼写：

```nu
$env.FOO = 'a'
$env.foo = 'b'
^printenv FOO
# => b
```

## 作用域

当你在闭包或自定义命令中设置环境变量时（除非该命令用 `def --env` 定义），它只在该作用域内可用（即该闭包或命令，以及其中嵌套的任何代码块）。

下面是一个演示环境变量作用域的小例子：

```nu
$env.FOO = "BAR"
do {
    $env.FOO = "BAZ"
    $env.FOO == "BAZ"
}
# => true
$env.FOO == "BAR"
# => true
```

[`if`](/commands/docs/if.md)、[`for`](/commands/docs/for.md)、[`while`](/commands/docs/while.md)、[`loop`](/commands/docs/loop.md) 和 [`match`](/commands/docs/match.md) 等控制流关键字的代码块不是闭包，因此在其中所做的环境更改会在代码块结束后继续保留：

```nu
if true { $env.FOO = "BAZ" }
$env.FOO
# => BAZ
```

另请参阅：[在自定义命令中更改环境](./custom_commands.html)。

## 更改目录

Shell 中的常见任务是用 [`cd`](/commands/docs/cd.md) 命令更改目录。在 Nushell 中，[`cd`](/commands/docs/cd.md) 通过更改 `PWD` 环境变量来工作。因此，它遵循与其他环境变量相同的规则（例如作用域）。不过你不能自己给 `PWD` 赋值，请改用 `cd`。

在更改 `PWD` 之前，`cd` 会把旧目录保存在 `OLDPWD` 中，`cd -` 可以返回该目录。提示符处的自动 cd 也会设置 `OLDPWD`。参见 [`$env.OLDPWD`](./special_variables.md)。

## 自动变量

Nushell 会自己设置三个环境变量：

- `PWD` 保存当前目录。[`cd`](/commands/docs/cd.md) 会更改它。
- `FILE_PWD` 保存正在运行的脚本、模块或被加载文件的所在目录。
- `CURRENT_FILE` 保存该文件的完整路径。

Nushell 会拒绝任何设置或隐藏它们的尝试，无论通过 `$env.PWD = ...`、[`load-env`](/commands/docs/load-env.md)、[`with-env`](/commands/docs/with-env.md)、`PWD=... cmd` 前缀，还是 [`hide-env`](/commands/docs/hide-env.md)。检查不区分大小写，因此 `$env.pwd = ...` 同样会失败：

```nu
$env.PWD = '/tmp'
# => Error: nu::compile::automatic_env_var_set_manually
# =>
# =>   × 'PWD' cannot be changed manually.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ $env.PWD = '/tmp'
# =>    · ────┬───
# =>    ·     ╰── cannot change 'PWD' manually
# =>    ╰────
# =>   help: The environment variable 'PWD' is set automatically by Nushell and
# =>         cannot be changed manually.
```

像这样的赋值在任何代码运行之前就会失败，报 `nu::compile` 错误；相关命令则在运行时失败，报 `nu::shell::automatic_env_var_set_manually`。若想在解析期把文件的路径或目录作为常量使用，请用 [`path self`](/commands/docs/path_self.md)。

Nushell 启动时会把 `PWD` 设置为其进程启动时的目录；继承来的、指向不同目录的 `PWD` 变量会被替换。外部命令始终在 `$env.PWD` 中启动。

关于 `FILE_PWD` 和 `CURRENT_FILE` 具体在何时设置，参见 [`$env.CURRENT_FILE`](./special_variables.md)。

## 一次性环境变量

受 Bash 等 Shell 启发，Nushell 提供了一种设置一次性环境变量的常用简写：

```nu
FOO=BAR $env.FOO
# => BAR
```

也可以用 [`with-env`](/commands/docs/with-env.md) 更明确地做同样的事：

```nu
with-env { FOO: BAR } { $env.FOO }
# => BAR
```

[`with-env`](/commands/docs/with-env.md) 命令会临时把环境变量设为给定的值（这里是把变量 "FOO" 设为值 "BAR"）。完成后，[代码块](types_of_data.md#代码块)会在设置了这个新环境变量的情况下运行。

简写形式可以带多个变量，每个都有自己的前缀：

```nu
A=1 B=2 ^env | lines | where $it =~ '^(A|B)='
# => ╭───┬─────╮
# => │ 0 │ A=1 │
# => │ 1 │ B=2 │
# => ╰───┴─────╯
```

名称必须以字母或 `_` 开头，其余部分可以是字母、数字和 `_`。像 `MY-VAR=1` 这样的词不是简写，因此 Nushell 会把它当作外部命令运行，并报告找不到 `MY-VAR=1`。

`=` 后面的值是字符串，除非它以 `$` 开头：

- 裸词或带引号的字符串设置的是字符串。`FOO=1` 设置字符串 `1`，`FOO='a b'` 设置 `a b`。
- `=` 后面什么都不写时，如 `FOO= cmd`，值为空字符串。
- 变量、诸如 `$record.field` 的单元格路径，或 `$"..."` 插值会带上自身类型来设置值，因此当 `$n` 保存的是整数时，`N=$n` 会设置整数。
- 括号表达式不起作用。在 `FOO=(1 + 1) cmd` 中，Nushell 会把 `FOO=2` 当作命令名运行，并不会设置 `FOO`。请先把结果保存到变量中，或者改用 `with-env`。

```nu
let n = 5
N=$n $env.N | describe
# => int
FOO=1 $env.FOO | describe
# => string
```

Nushell 会在设置任何变量之前先计算出所有的值，因此在 `A=1 B=$env.A cmd` 中，`B` 的值读不到新的 `A`。

这些变量只作用于紧随其后的那一条命令。管道中的下一条命令看不到它们，下一行也看不到：

```nu
FOO=bar $env.FOO | $"($in), ($env.FOO? | default unset)"
# => bar, unset
```

后面没有命令的简写（例如单独一个 `FOO=bar`）会报 `Unknown command` 错误。若要在本次会话余下时间内设置变量，请用 `$env.FOO = 'bar'` 赋值。

配置存放在 `$env.config` 中，因此 `with-env` 可以在一个代码块内更改它。代码块结束后，配置恢复原状。请像这里的 `table` 那样，在代码块内部绘制输出。代码块返回的值会在代码块结束后绘制，此时使用的是外部的配置：

```nu
with-env { config: ($env.config | upsert float_precision 5) } { [3.14159265] | table }
# => ╭───┬─────────╮
# => │ 0 │ 3.14159 │
# => ╰───┴─────────╯
[3.14159265]
# => ╭───┬──────╮
# => │ 0 │ 3.14 │
# => ╰───┴──────╯
```

两种形式都会按 `load-env` 的方式转换它们设置的值。字符串值会经过 `$env.ENV_CONVERSIONS` 中对应的 `from_string` 转换，字符串形式的 `PATH` 会变成列表：

```nu
PATH=/opt/bin:/usr/bin $env.PATH
# => ╭───┬──────────╮
# => │ 0 │ /opt/bin │
# => │ 1 │ /usr/bin │
# => ╰───┴──────────╯
```

要原样设置给定的值，请使用 `with-env --no-convert`。

## 永久性环境变量

你也可以在启动时设置环境变量，使它们在 Nushell 运行期间一直可用。为此，请在 [Nu 配置文件](configuration.md)中设置环境变量。

例如：

```nu
# In config.nu
$env.FOO = 'BAR'
```

## 环境变量转换

你可以设置 `ENV_CONVERSIONS` 环境变量，在其他环境变量的字符串与值之间进行转换。
Nushell 自身会在启动时、加载任何配置文件之前，把 `PATH`（Windows 上为 `Path`）环境变量从字符串转换为列表，因此它不需要在 `ENV_CONVERSIONS` 中有条目（后者默认是一个空记录）。
当你给 `$env.ENV_CONVERSIONS` 赋值时，其中指定的任何现有字符串环境变量都会立即按照其 `from_string` 字段被转换为任意类型的值。
外部工具要求环境变量是字符串，因此任何非字符串的环境变量都需要先转换。
值 -> 字符串的转换由 `ENV_CONVERSIONS` 的 `to_string` 字段设置，并在每次运行外部命令时执行。

让我们用一个例子来说明转换。把以下内容放进 `config.nu`：

```nu
$env.ENV_CONVERSIONS = {
    FOO : {
        from_string: { |s| $s | split row '-' }
        to_string: { |v| $v | str join '-' }
    }
}
```

现在，当 Nushell 在其环境中 `FOO` 被设为 `'a-b-c'` 的情况下启动（例如运行 `with-env { FOO: 'a-b-c' } { nu }`）时，`config.nu` 会给 `$env.ENV_CONVERSIONS` 赋值，从而在新实例中把 `FOO` 转换为列表。

因为只要给 `$env.ENV_CONVERSIONS` 赋值就会发生转换，你也可以在当前的会话中试一试：

```nu
$env.FOO = 'a-b-c'
$env.ENV_CONVERSIONS = $env.ENV_CONVERSIONS  # re-apply the conversions to the existing variables
$env.FOO
# => ╭───┬───╮
# => │ 0 │ a │
# => │ 1 │ b │
# => │ 2 │ c │
# => ╰───┴───╯
```

可以看到 `$env.FOO` 现在是一个列表。
你也可以手动测试这个转换：

```nu
do $env.ENV_CONVERSIONS.FOO.from_string 'a-b-c'
# => ╭───┬───╮
# => │ 0 │ a │
# => │ 1 │ b │
# => │ 2 │ c │
# => ╰───┴───╯
```

现在，要测试列表 -> 字符串的转换，运行：

```nu
nu -c '$env.FOO'
# => a-b-c
```

因为 `nu` 是外部程序，Nushell 根据 `ENV_CONVERSIONS.FOO.to_string` 把 `[ a b c ]` 列表转换后传给了 `nu` 进程。
用 `nu -c` 运行命令不会加载配置文件，因此 `FOO` 的环境转换缺失，它被显示为一个普通字符串——这样我们就能验证转换是否成功。
你也可以用 `do $env.ENV_CONVERSIONS.FOO.to_string [a b c]` 手动执行这一步。

_(重要！字符串 -> 值的转换只会发生在给 `$env.ENV_CONVERSIONS` 赋值时已经存在的变量上，例如从父进程继承来的那些。此后你用 `$env.FOO = ...` 以字符串形式设置的变量会保持为字符串。要转换它，请在给 `ENV_CONVERSIONS` 赋值之前先设置它，或者再次把 `$env.ENV_CONVERSIONS` 赋给它自己。如上所述，[`load-env`](/commands/docs/load-env.md)、[`with-env`](/commands/docs/with-env.md) 和 `FOO=bar cmd` 没有这个限制。)_

`ENV_CONVERSIONS` 中每个键的拼写都要与变量的拼写一致。

如果在给 `$env.ENV_CONVERSIONS` 赋值时某个 `from_string` 闭包失败，赋值会报告该错误。新记录仍会被保存，而该变量保持其字符串值。

### 标准库中的路径列表转换

对于保存目录列表的变量（如 `PATH`），标准库提供了现成的闭包。`std/config` 中的 `config env-conversions` 返回一个只含 `path` 一项的记录。它的 `from_string` 按 [`char esep`](/commands/docs/char.md)（`:`，Windows 上为 `;`）拆分字符串，并用 `path expand --no-symlink` 展开每一项。它的 `to_string` 以同样方式展开各项，再用 `char esep` 连接。把它合并进 `ENV_CONVERSIONS`，并使用你想转换的每个变量的名称作为键：

```nu
use std/config
$env.ENV_CONVERSIONS = $env.ENV_CONVERSIONS | merge {
    XDG_DATA_DIRS: (config env-conversions).path
}
$env.XDG_DATA_DIRS
# => ╭───┬──────────────────╮
# => │ 0 │ /usr/local/share │
# => │ 1 │ /usr/share       │
# => ╰───┴──────────────────╯
```

### 外部命令接收的内容

外部命令会得到它运行那一刻 `$env` 中的变量（被隐藏的除外），每个值都被转换为字符串：

- 在 `ENV_CONVERSIONS` 中有 `to_string` 闭包的值会变成该闭包的结果。
- `PATH`（Windows 上为 `Path`）作为列表会按 [`$env.PATH`](./special_variables.md) 中所述连接。
- 字符串和 glob 原样传递。
- 布尔值、整数和浮点数变成其文本形式，例如 `true` 和 `42`。
- 日期变成 RFC 3339 文本，例如 `2026-03-01T14:30:00.000Z`。
- 含有效 UTF-8 的二进制值会变成该文本。

任何其他值都会被略过且不报错：记录（因此 `$env.config` 永远不会传给外部命令）、`PATH` 之外的列表、文件大小、时长、闭包、范围、`null`，以及不是有效 UTF-8 的二进制值。要传递其中某一种，请在 `ENV_CONVERSIONS` 中为它提供 `to_string` 闭包，或者自己转换。

```nu
with-env {X_BOOL: true, X_INT: 42, X_DATE: 2026-03-01T14:30:00Z, X_LIST: [a b], X_SIZE: 1kb, X_REC: {a: 1}} {
    ^env | lines | where $it starts-with X_ | sort
}
# => ╭───┬─────────────────────────────────╮
# => │ 0 │ X_BOOL=true                     │
# => │ 1 │ X_DATE=2026-03-01T14:30:00.000Z │
# => │ 2 │ X_INT=42                        │
# => ╰───┴─────────────────────────────────╯
```

## 删除环境变量

可以用 [`hide-env`](/commands/docs/hide-env.md) 删除环境变量：

```nu
$env.FOO = 'BAR'
hide-env FOO
```

`hide-env` 可以一次接受多个名称，例如 `hide-env FOO BAR`。未设置的名称会报错：

```nu
hide-env NOT_SET
# => Error: nu::shell::env_variable_not_found
# =>
# =>   × Environment variable 'NOT_SET' not found
# =>    ╭─[repl_entry #1:1:10]
# =>  1 │ hide-env NOT_SET
# =>    ·          ───┬───
# =>    ·             ╰── environment variable not found
# =>    ╰────
```

Nushell 按顺序隐藏这些名称，并在遇到第一个未设置的名称时停止，因此 `hide-env FOO NOT_SET` 仍会隐藏 `FOO`。加上 `--ignore-errors`（`-i`）后，未设置的名称会被跳过而不报错。被隐藏的变量也不会出现在外部命令的环境中，即使是 Nushell 继承来的变量。

隐藏同样具有作用域，这既让你可以临时删除某个环境变量，也防止你从子作用域内修改父环境：

```nu
$env.FOO = 'BAR'
do {
  hide-env FOO
  # $env.FOO does not exist
}
$env.FOO
# => BAR
```
