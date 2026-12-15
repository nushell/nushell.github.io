# 运行系统(外部)命令

Nu 提供了一组可以在不同操作系统上使用的命令（"内部"命令），这种一致性在创建跨平台代码时很有帮助。但有时，你可能想运行一个与内部 Nu 命令同名的外部命令。例如，要运行外部的 [`ls`](/commands/docs/ls.md) 或 [`date`](/commands/docs/date.md) 命令，可以在前面加上脱字符（^）符号。加上脱字符前缀会调用在用户 `PATH` 中找到的外部命令（例如 `/bin/ls`），而不是 Nu 内部的 [`ls`](/commands/docs/ls.md) 命令。

Nu 内部命令:

```nu
ls
```

外部命令(通常是 `/usr/bin/ls`):

```nu
^ls
```

::: note
在 Windows 上，`ls` 默认是 PowerShell 的 _别名_，因此 `^ls` 不会找到匹配的系统 _命令_。
:::

## Nushell 如何查找命令

不带符号时，Nushell 首先在自己的定义中查找该名称：别名、自定义命令和内置命令。与内置命令同名的自定义命令或别名会遮蔽该内置命令。只有当没有任何定义使用该名称时，Nushell 才运行外部命令，并在 `PATH` 上查找它。如果那里也没有匹配项，调用就会失败，错误的帮助行会提示你可能想输入的内容：

```nu
lsx
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ lsx
# =>    · ─┬─
# =>    ·  ╰── Command `lsx` not found
# =>    ╰────
# =>   help: Did you mean `ls`?
```

除了相似的名称，帮助行还可能指出一个把该名称作为其单词或搜索词之一的命令（`sqrt` 会提示 `math sqrt`）、指向一个含有同名命令但尚未导入的模块，或者说明当前目录中同名的文件不可执行。[`command_not_found` 钩子](./hooks.md)可以用你自己的消息替换它。

## 用 `%` 运行内置命令

百分号（`%`）符号的作用与脱字符相反：它总是运行 Nushell 的内置命令，即使存在同名的自定义命令或别名把它遮蔽了：

```nu
def echo [...args] { "custom echo" }
echo hello
# => custom echo
%echo hello
# => hello
```

`%` 调用只会解析到内置命令。它仍然能找到被 [`hide`](/commands/docs/hide.md) 隐藏的内置命令，并且绝不会回退到外部命令或自定义命令。如果没有同名的内置命令，Nushell 会报错：

```nu
%lss
# => Error: nu::parser::error
# =>
# =>   × percent sigil requires a built-in command
# =>    ╭─[repl_entry #1:1:2]
# =>  1 │ %lss
# =>    ·  ─┬─
# =>    ·   ╰── unknown built-in command
# =>    ╰────
# =>   help: remove `%` to use normal resolution, or use `^` to run an external command explicitly
```

与 `^` 一样，`%` 符号也接受存放在变量里的命令名，例如 `%$cmd`。当某个可执行文件与内置命令同名时，[补全菜单](./line_editor.md#补全菜单)会同时列出 `^name` 和 `%name`，以便你选择。

对于 `%$cmd` 或 `%($cmd)`，解析器无法判断你指的是哪个内置命令，于是它会把调用转换为 [`run-internal`](/commands/docs/run-internal.md)，并把名称作为第一个参数。`run-internal` 会在该行运行时查找名称，并在那时依据该命令的签名检查参数：

```nu
let cmd = "str length"
"hello" | %$cmd --grapheme-clusters
# => 5
```

`%$cmd --help` 会像直接调用那样打印该内置命令的帮助。由于查找发生在运行时，某些错误也发生在运行时。Nushell 只在调用运行时、在该行之前的命令都执行完之后，才报告未知标志，例如 `%$cmd --nope`。不是内置命令的名称（包括你自己某个命令的名称）会报 `nu::shell::command_not_found` 错误。该值必须是单个字符串。与 `^$cmd` 不同，列表不会追加参数，`%$cmd` 遇到列表会报 `nu::shell::cant_convert` 错误。

你也可以直接调用 `run-internal`，例如 `run-internal echo hi`。此时它只传递位置参数并展开给该命令。Nushell 会把标志当作 `run-internal` 自身的标志读取，而它没有任何标志，因此 `run-internal ls --all` 是解析错误。需要标志时请使用 `%$cmd`。

## 传递参数

外部参数由 Nushell 语法分隔，而不是由带引号字符串里的空格分隔。给字符串加引号可以把其中的空格保留在同一个参数内：

```nu
git commit -m "Update external command documentation"
```

下面的例子使用 `printf '[%s]\n'`，它把收到的每个参数各自用方括号打印在一行上，以准确展示外部命令收到了什么。

### 单词内部带引号

以裸词开头的参数可以包含带引号的部分。Nushell 会去掉引号并把各部分连接成一个参数，就像 POSIX Shell 那样。双引号部分会处理诸如 `\t` 的转义，单引号部分则按原样采用：

```nu
^printf '[%s]\n' --foo="bar baz" "a""b" --tab="a\tb" --raw='a\tb'
# => [--foo=bar baz]
# => [ab]
# => [--tab=a	b]
# => [--raw=a\tb]
```

原始字符串（`r#'...'#`）在裸词内部不被识别。请把原始字符串作为整个参数使用。

Nushell 在调用外部命令时并不赋予 `--` 特殊含义。它会原样传到命令，其后的一切也一样。

Nushell 会在裸词内部求值括号子表达式和插值字符串（`$"..."`），但不会求值单独的变量。请写 `--n=($n)`，而不是 `--n=$n`：

```nu
let n = 5
^printf '[%s]\n' --n=($n) --n=$n -$n --i=$"v($n)" pre(1 + 1)post
# => [--n=5]
# => [--n=$n]
# => [-$n]
# => [--i=v5]
# => [pre2post]
```

### 非字符串的值

Nushell 会把变量或子表达式中的值转换为文本。整数、浮点数和布尔值会变成 [`into string`](/commands/docs/into_string.md) 给出的相同文本，因此 `3.0` 会变成 `3`。日期会变成带毫秒的 RFC 3339 文本，二进制数据则按其字节传递。看起来像值的裸词，例如 `1kb` 或 `null`，只是文本，会按你输入的样子传递：

```nu
^printf '[%s]\n' 3 (10 / 4) true (2024-01-01T10:20:30+02:00) 1kb null
# => [3]
# => [2.5]
# => [true]
# => [2024-01-01T10:20:30.000+02:00]
# => [1kb]
# => [null]
```

记录、范围、闭包、文件大小、时长和 `null` 无法转换，因此 `let size = 1kb; ^printf '[%s]\n' $size` 会报 `cant_convert` 错误。请先自己转换该值，例如用 `($size | into string)`。

### 展开列表

Nushell 不会自动把列表转换为外部参数，直接传入列表会产生错误。请使用展开运算符（`...`）把列表的每个元素作为独立参数传入：

```nu
let paths = ["file one.txt" "file two.txt"]
git add ...$paths
```

这里 `git` 会收到两个路径参数，每个路径中的空格仍然是该参数的一部分。更多示例和完整的展开规则，请参阅[命令调用中的展开运算符](operators.md#在命令调用中)。

Nushell 会按上一节的规则转换每一项，因此由数字组成的列表可用，而列表中的记录会报错。它从不会把展开的字符串当作通配符展开，即使与裸词文本相同：

```nu
^printf '[%s]\n' *.md ...['*.md']
# => [notes.md]
# => [readme.md]
# => [*.md]
```

展开一个保存 `null` 的变量不会传入任何内容，因此 `...$extra` 可以代表可选参数。记录不能展开到外部命令中。当 `$options` 是记录时，`...$options` 会报 "Unknown flag" 错误，而像 `...{a: 1}` 这样的字面量会作为文本 `...{a: 1}` 传递。

### 在运行时选择命令

脱字符也可以运行名称或路径存放在变量中的可执行文件：

```nu
let program = "git"
^$program status
```

子表达式同样可用，例如 `^($program) status`。当值是列表时，其第一项是命令，其余项则是排在你输入的参数之前的参数：

```nu
let cmd = [printf '[%s]\n' first]
^$cmd second
# => [first]
# => [second]
```

在裸命令名中，开头的 `~` 会展开为你的主目录，`...` 及更多连续的点会展开为父目录，因此 `^~/bin/tool` 和 `.../scripts/build.sh` 都能用。引号中或变量中的名称按原样使用，因此 `^'~/bin/tool'` 会查找一个名字字面为 `~` 的目录。

关于支持的字符串形式，请参阅[字符串作为外部命令](working_with_strings.md#字符串作为外部命令)。[`extern` 声明](externs.md#结构化输出)可以为已知的外部命令添加类型检查和补全，其 [`@structured`](externs.md#结构化输出) 属性还能把命令的输出转换为数据。调用它时同样遵循这里描述的参数规则。

## Windows 额外说明

在 Windows 上运行外部命令时，
Nushell 会把一些 `CMD.EXE` 内部命令转发给 cmd，而不是尝试运行外部命令。
[从 CMD.EXE 迁移](coming_from_cmd.md)包含了这些命令的列表并更详细地描述了这种行为。

Nushell 无法安全地把每个参数都传给这些被转发的命令。含换行符或 `%` 的参数会报错。含双引号的参数也会报错，除非它仅有的双引号是包围整个参数的一对，这种情况下会原样传递。当参数含空格或 `<`、`>`、`&`、`|`、`^` 之一时，Nushell 会用双引号把该参数包起来。

要查找你输入时省略了扩展名的命令，Nushell 会尝试它在启动时继承的 `PATHEXT` 中列出的扩展名。[`$env.PATHEXT`](./special_variables.md) 给出了详细说明。`.ps1` 脚本会用 `powershell.exe -File` 运行。一个带有你在启动 Nushell 之前加入 `PATHEXT` 的扩展名、且已用 `assoc` 和 `ftype` 关联到某个程序的文件，会通过 `cmd.exe /D /C` 运行，以便该关联生效。
