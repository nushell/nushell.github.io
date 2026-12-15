# 处理字符串

和大多数语言一样，字符串是表示文本的 0 个或多个字符的集合，可以包括文件名、文件路径、列名以及更多。字符串非常普遍，以至于 Nushell 提供了多种字符串格式来匹配你的用例：

## 字符串格式一览

| 字符串格式                    | 示例                    | 转义字符         | 说明                                                      |
| ----------------------------- | ----------------------- | ---------------- | --------------------------------------------------------- |
| [单引号字符串](#单引号字符串) | `'[^\n]+'`              | 无               | 内部的 `'` 只能成对出现，并原样保留：`'a''b'` 就是 `a''b` |
| [双引号字符串](#双引号字符串) | `"The\nEnd"`            | C 风格反斜杠转义 | 所有字面反斜杠都必须转义                                  |
| [原始字符串](#原始字符串)     | `r#'Raw string'#`       | 无               | 可以包含单引号                                            |
| [裸词字符串](#裸词字符串)     | `ozymandias`            | 无               | 只能包含"单词"字符；不能在命令位置使用                    |
| [反引号字符串](#反引号字符串) | <code>\`[^\n]+\`</code> | 无               | 可以包含空格的裸字符串。不能包含不匹配的反引号            |
| [单引号插值](#字符串插值)     | `$'Captain ($name)'`    | 无               | 内部的 `'` 只能成对出现，同上。不能有未匹配的 `()`        |
| [双引号插值](#字符串插值)     | `$"Captain ($name)"`    | C 风格反斜杠转义 | 所有字面反斜杠和 `()` 都必须转义                          |

## 单引号字符串

Nushell 中最简单的字符串是单引号字符串。它使用 `'` 字符来包裹文本。下面是 `hello world` 作为单引号字符串的写法：

```nu
'hello world'
# => hello world
'The
end'
# => The
# => end
```

单引号字符串不会对给定的文本做任何处理，因此非常适合容纳各种文本数据。单引号字符串可以跨多行，换行会成为字符串的一部分。

单引号字符串内无法对 `'` 转义。内部的单引号只能成对使用，而且仅当单词以 `'` 结尾时有效，正如[引号内的引号](#引号字符串中的引号)所述。Nushell 会原样保留它们，所以 `''` 不像 SQL 中那样被读作一个引号：

```nu
'it''s'
# => it''s
```

对于含有单个 `'` 的文本，例如 `don't`，请使用双引号字符串、反引号字符串或[原始字符串](#原始字符串)。

## 双引号字符串

对于更复杂的字符串，Nushell 还提供双引号字符串。它使用 `"` 字符来包裹文本，并支持用 `\` 字符在文本中转义字符。

例如，我们可以用转义字符和双引号字符串写出 hello，换行，再写 world：

```nu
"hello\nworld"
# => hello
# => world
```

双引号字符串也可以跨多行，每一行都支持转义：

```nu
"first line
second\tline"
# => first line
# => second\tline
```

转义字符让你可以快速添加一个原本难以输入的字符。

Nushell 目前支持以下转义字符：

- `\"` - 双引号字符
- `\'` - 单引号字符
- `\\` - 反斜杠
- `\/` - 正斜杠
- `\0` - 空字符（`NUL`）
- `\a` - 响铃（alert）
- `\b` - 退格
- `\e` - 转义字符，用于 ANSI 转义序列
- `\f` - 换页符
- `\r` - 回车符
- `\n` - 换行符（line feed）
- `\t` - 制表符
- `\xHH` - 单个字节，其中 HH 恰好是 2 位十六进制数字（结果字符串仍必须是有效的 UTF-8）
- `\u{X...}` - 单个 Unicode 字符，其中 X... 为 1-6 位十六进制数字（0-9、A-F、a-f），表示不超过 `10FFFF` 的码点
- `\(`, `\)`, `\{`, `\}`, `\$`, `\^`, `\#`, `\|`, `\~` - 字符本身
- `\` 后跟一个空格 - 一个空格，所以 `"a\ b"` 是 `a b`

未识别的转义序列（例如 `\q`）是解析错误，格式错误的序列（例如只有一位十六进制数字的 `\x4` 或 `\u{110000}`）也是。紧靠结束引号前的反斜杠会转义该引号，所以 `"logs\"` 不是完整的字符串，Nushell 会报告分隔符未闭合。对于以反斜杠结尾的文本，请写 `"logs\\"`。[语言指南](/lang-guide/chapters/strings_and_text.md#escape-errors)展示了每种情况的错误。特殊字符也可以用 [`char`](/commands/docs/char.md) 命令创建，例如在[字符串插值](#字符串插值)中写 `(char nul)`。参见[特殊字符](#特殊字符)。

## 原始字符串

原始字符串的行为与单引号字符串相同，区别在于原始字符串还可以包含单引号。这是可能的，因为原始字符串由起始的 `r#'` 和结束的 `'#` 包围。这种语法对 Rust 用户来说应该很熟悉。

```nu
r#'Raw strings can contain 'quoted' text.'#
# => Raw strings can contain 'quoted' text.
```

可以在原始字符串的开始和结束处添加额外的 `#` 符号，以包围字符串中比 `'` 符号旁少一个的相同数量的 `#` 符号。这可以用来嵌套原始字符串：

```nu
r###'r##'This is an example of a raw string.'##'###
# => r##'This is an example of a raw string.'##
```

## 引号字符串中的引号

Nushell 在引号外的空白处把一行拆成单词。当一个单词以 `'` 或 `"` 开头时，字符串从该引号一直延伸到单词中同种类型的最后一个引号，中间的任何同类引号都属于字符串本身。这就是为什么 `'it''s'` 保留了两个引号，也是为什么只要单词内部引号外没有空格，内部的双引号就可以不转义：

```nu
"[{a: "b"}]"
# => [{a: "b"}]
```

最后一个引号之后的文本是错误：

```nu
'a'b
# => Error: nu::parser::extra_token_after_closing_delimiter
# =>
# =>   × Invalid characters after closing delimiter
# =>    ╭─[repl_entry #1:1:4]
# =>  1 │ 'a'b
# =>    ·    ┬
# =>    ·    ╰── invalid characters
# =>    ╰────
# =>   help: Remove these characters, or check that a delimiter closed too early
# =>         above.
```

内部引号外的空格会结束单词，所以 `"a "b c" d"` 会在 `b` 处以同样的方式失败，值中含空格的 JSON 也是如此，例如 `"{"k": "a b"}"`。请改为转义内部引号，如 `"a \"b c\" d"`，或使用另一种引号，如 `'{"k": "a b"}'`，或原始字符串。

这条规则也会捕获看起来像运算符的单词。`'a'..'z'` 不是字母范围，而是单个字符串 `a'..'z`。

记录字面量后面也不能附加文本。`{a: 1}x` 会产生同样的"Invalid characters after closing delimiter"错误，指向 `x`。

## 裸词字符串

和其他 shell 语言一样（但与大多数其他编程语言不同），由单个"词"组成的字符串也可以不加任何引号：

```nu
print hello
# => hello
[hello] | describe
# => list<string>
```

但要小心——如果你在命令行上直接使用裸词（即不在数据结构中或不用作命令参数），或在圆括号 `(` `)` 内使用，它会被解释为外部命令：

```nu
hello
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #5:1:1]
# =>  1 │ hello
# =>    · ──┬──
# =>    ·   ╰── Command `hello` not found
# =>    ╰────
# =>   help: `hello` is neither a Nushell built-in or a known external command
```

此外，许多裸词在 nu 中有特殊含义，因此不会被解释为字符串：

```nu
true | describe
# => bool
[true] | describe
# => list<bool>
[trueX] | describe
# => list<string>
trueX | describe
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #5:1:1]
# =>  1 │ trueX | describe
# =>    · ──┬──
# =>    ·   ╰── Command `trueX` not found
# =>    ╰────
# =>   help: `trueX` is neither a Nushell built-in or a known external command
```

`true` 和 `false` 并非仅有的例子。一个裸词若是其他类型的有效字面量，就会得到该类型：数字、时长、文件大小、日期、范围、`null`、二进制数据和单元格路径。只有不符合以上任何类型的词才是字符串：

```nu
[42 1.5 10sec 2kb 2024-01-02 1..3 null 0x[ff] $.name hello] | each { describe } | to nuon
# => [int, float, duration, filesize, datetime, range, nothing, binary, cell-path, string]
```

当你想要文本时，请给单词加引号，如 `["2kb" "null"]`。语言指南的[裸词](/lang-guide/chapters/strings_and_text.md#bare-word)一节解释了命令参数的类型如何改变这一点，并列出结束裸词的字符。

因此，虽然裸字符串在非正式的命令行使用中很方便，但当你用 nu 进行更正式的编程时，通常应该使用引号。

## 反引号字符串

裸词字符串本质上不能包含空格或引号。作为替代方案，Nushell 还提供了使用 <code>`</code> 字符的反引号字符串。在大多数情况下，它们的行为应与裸词字符串相同。

例如，与裸词一样，位于表达式第一个位置的反引号字符串会被解释为*命令*或*路径*。例如：

```nu
# Run the external ls binary found on the path
`ls`
```

在提示符下单独输入一个反引号包裹的路径会切换到该目录。例如，如果存在，下面这会切换到 "my dir" 子目录：

```nu
`./my dir`
```

而下面这会向上移动一个目录：

```nu
`..`
```

反引号字符串对于将通配符与包含空格的文件或目录组合很有用：

```nu
ls `./my dir/*`
```

反引号字符串不能在字符串本身中包含*不匹配的*反引号。例如：

`````nu
echo ````
# => ``
`````

相反，<code>echo \`\`\`</code> 是一个未终止的字符串，会在 CLI 中另起一行。

和裸词一样，反引号字符串没有转义，所以其中的反斜杠是普通文本。与[带括号的裸词](#裸词中的插值)不同，它也不会被插值，并且不存在 <code>$\`...\`</code> 形式。它可以跨多行。

```nu
let n = 3
echo `a\nb file($n).txt`
# => a\nb file($n).txt
```

传递给 `path` 类型的命令参数时，反引号字符串会像裸词一样被展开。开头的 `~` 会变成你的主目录，`...` 会变成 `../..`。单引号或双引号字符串则按原样传递：

```nu
def show [p: path] { $p }
[(show `.../my dir`) (show ".../my dir")] | to nuon
# => ["../../my dir", ".../my dir"]
```

## 字符串作为外部命令

你可以在任何字符串（包括变量）前面加上 `^` 符号，让 Nushell 像执行外部命令一样执行该字符串：

```nu
^'C:\Program Files\exiftool.exe'

let foo = 'C:\Program Files\exiftool.exe'
^$foo
```

你也可以使用 [`run-external`](/commands/docs/run-external.md) 命令来实现此目的。`^cmd arg` 和命名外部命令的普通 `cmd arg` 都会运行 `run-external cmd arg`。当命令行存储在列表中时，自己调用它会很有帮助。如果第一个参数是列表，则它的第一项是程序，其余项排在剩余参数之前：

```nu
let cmd = [echo hello]
run-external $cmd world
# => hello world
```

参数的展开方式与 `^cmd` 相同。包含通配符字符的裸词，例如 `*.txt`，会变成匹配的文件名，若没有匹配则原样保留。以 `~` 或 `...` 开头的裸词会变成路径。带引号的字符串原样传递。第一个参数之后的列表变量是错误，请用 `...$list` 展开它。

因为所有外部命令都要经过 `run-external`，一个同名的自定义命令会改变每个外部命令的运行方式。下面这个会在运行前打印每条命令行：

```nu
def --wrapped run-external [...args] {
    print --stderr $"+ ($args | str join ' ')"
    %run-external ...$args
}
^echo hello
# => + echo hello
# => hello
```

在包装器内部，以 `%run-external` 调用内置命令，见[用 `%` 运行内置命令](running_externals.md)。那里的 `^cmd` 调用本身也是外部调用，所以包装器会不断调用自己，直到 Nushell 以 `recursion_limit_reached` 错误阻止它。

## 为字符串追加和前置内容

有多种方法可以前置或追加字符串。如果你想在每个字符串的开头添加一些东西，闭包是一个不错的选择：

```nu
['foo', 'bar'] | each {|s| '~/' ++ $s} # ~/foo, ~/bar
['foo', 'bar'] | each {|s| '~/' + $s} # ~/foo, ~/bar
```

你也可以用正则表达式替换字符串的开头或结尾：

```nu
['foo', 'bar'] | str replace -r '^' '~/' # ~/foo, ~/bar
['foo', 'bar'] | str replace -r '$' '~/' # foo~/, bar~/
```

如果你想把列表合并成一个字符串，那么 `str join` 是你的朋友：

```nu
"hello" | append "world!" | str join " " # hello world!
```

你也可以使用 reduce：

```nu
1..10 | reduce -f "" {|elt, acc| $acc + ($elt | into string) + " + "} # 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 +
```

不过对于字符串来说，尤其是当你不必对字符串进行操作时，使用 `str join` 通常更容易也更正确（注意上面例子中末尾多余的 +）。

最后你也可以使用字符串插值，但它足够复杂，会在下面单独的小节中介绍。

### 拼接字符串

[`str join`](/commands/docs/str_join.md) 接受任意类型的项，并把每一项转换为文本，方式与[字符串插值](#值如何写入字符串)大体相同。`null` 项会变成空字符串，所以它周围的分隔符会保留：

```nu
[1 2.0 1500b 90sec null true] | str join ', '
# => 1, 2.0, 1.5 kB, 1min 30sec, , true
```

有两种情况与插值不同。日期以 RFC 2822 形式书写，不带"(... ago)"部分，嵌套列表或记录的项用换行而不是逗号分隔。拼接前请对嵌套数据运行 [`to nuon`](/commands/docs/to_nuon.md)。

没有分隔符时，各项直接连接，所以 `[1 2] | str join` 是 `12`。输入若是单个字符串，则原样返回。

## 字符串插值

更复杂的字符串用例还需要一种新的字符串形式：字符串插值。这是一种从原始文本和执行表达式的结果中构建文本的方法。字符串插值把这些结果组合在一起，返回一个新的字符串。

字符串插值使用 `$" "` 和 `$' '` 作为包裹插值文本的方式。

例如，假设我们有一个叫 `$name` 的变量，想问候这个变量中包含的人：

```nu
let name = "Alice"
$"greetings, ($name)"
# => greetings, Alice
```

通过用 `()` 包裹表达式，我们可以运行它们并用结果帮助生成字符串。

字符串插值有单引号 `$' '` 和双引号 `$" "` 两种形式，分别对应单引号和双引号字符串：单引号字符串插值不支持转义字符，而双引号字符串插值支持。

引号规则同样沿用。内部的单引号成对保留，就像单引号字符串那样，所以 `$'it''s'` 是 `it''s`。两种形式都可以跨多行，`( )` 内的代码也可以：

```nu
let name = "Nu"
$"Hello,
($name)!"
# => Hello,
# => Nu!
```

双引号插值字符串支持转义括号，因此 `(` 和 `)` 字符可以在字符串中使用，而 Nushell 不会试图计算它们之间出现的内容：

```nu
$"2 + 2 is (2 + 2) \(you guessed it!)"
# => 2 + 2 is 4 (you guessed it!)
```

`( )` 内的代码是普通的 Nushell 代码，不属于外层字符串。其中的引号不会结束插值字符串，你无需转义，就像在字符串外书写一样。这也包括另一个插值字符串：

```nu
$"(["x" "y"] | str join ", ")"
# => x, y
$"a ($"b (1 + 1)")"
# => a b 2
```

括号内带引号字符串中的一个 `)` 也不会闭合括号：`$"a (")") c"` 是 `a ) c`。在括号内转义引号是错误的，因为 `\"` 在字符串外不是有效的 Nushell 代码：

```nu
$"a (\"b\") c"
# => Error: nu::parser::unclosed_delimiter
# =>
# =>   × Unclosed delimiter.
# =>    ╭─[repl_entry #1:1:14]
# =>  1 │ $"a (\"b\") c"
# =>    ·     ┬        ┬
# =>    ·     │        ╰── expected `)` here
# =>    ·     ╰── unclosed — opens here (need `)`)
# =>    ╰────
# =>   help: Add a matching `)` to close this delimiter, or check that an earlier
# =>         closer closed the wrong block.
```

### 值如何写入字符串

非字符串的值会在出现的位置被转换为文本：

```nu
let item = {name: "Nu", tags: [shell data], size: 1500b, note: null}
$"tags: ($item.tags), note: [($item.note)], size: ($item.size)"
# => tags: [shell, data], note: [], size: 1.5 kB
$"($item)"
# => {name: Nu, tags: [shell, data], size: 1.5 kB, note: }
$"(1.0) (90sec) (0x[01 ff]) ([[a b]; [1 2]])"
# => 1.0 1min 30sec [1, 255] [{a: 1, b: 2}]
```

- `null` 变成空字符串。
- 列表和记录用方括号和花括号书写，其中的字符串不加引号，表格则写成记录列表。结果看起来像 NUON，但往往不是有效的 NUON。当文本需要被读回时，请使用 [`to nuon`](/commands/docs/to_nuon.md) 或 [`to json`](/commands/docs/to_json.md)。
- 文件大小和时长的形式与表格中相同，且文件大小遵循你的 `$env.config.filesize` 设置。
- 浮点数保留小数点：`1.0`，而不是 `1`。
- 二进制数据写成字节值的列表。用 [`decode`](/commands/docs/decode.md) 把字节转换为文本。
- 日期以 RFC 2822 形式书写，后面跟着距今多久，例如 `Thu, 2 Jan 2020 03:04:05 +0000 (6 years ago)`。如果设置了 `$env.config.datetime_format.normal`，则改用该格式。
- 闭包写成 `closure_` 后跟一个内部 ID 数字。

[`into string`](#转换为字符串) 和 [`str join`](#拼接字符串) 对其中一些值的写法不同。

插值字符串可以在解析时求值，但如果其中包含格式取决于你的配置的值，而你的 `config.nu` 尚未加载，它们将使用默认配置。因此，如果你的 `config.nu` 里有下面这样的内容，即使你的配置指定所有文件大小都用 `MB`，`x` 也会是 `"2.0 kB"`（日期时间同样会使用默认配置）。

```nu
const x = $"(2kb)"
```

### 裸词中的插值

包含 `(` 的[裸词](#裸词字符串)无需 `$"..."` 就会被插值。用它来写由变量构建的文件名和其他参数：

```nu
let n = 3
echo file($n).txt
# => file3.txt
[v($n) ($n)-beta] | to nuon
# => ["v3", "3-beta"]
```

它遵循裸词的规则：

- 它只在 Nushell 期望值的地方有效，例如命令参数、列表项或记录值。在管道开头或 `let x =` 之后，像 `v($n)` 这样的词是命令名，所以 Nushell 会尝试运行名为 `v3` 的外部命令。以 `(` 开头的词，如 `($n)-beta`，在两个位置都有效。
- 没有转义。与单引号插值一样，`v\($n)` 是 `v\3`。
- 它不能附加到带引号的字符串上。`"v"($n)` 会产生[上文](#引号字符串中的引号)的"Invalid characters after closing delimiter"错误。
- 变量需要括号。Nushell 会把 `$n-beta` 整个读作一个变量名，并以"expected valid variable name"拒绝它。
- 在接收通配符的命令参数中，例如 `ls` 或 `rm`，结果是一个通配符模式：`ls ($n)*.txt` 会列出名字以 `3` 开头、以 `.txt` 结尾的文件。参见[将字符串转换为通配符](moving_around.md)。

## 分割字符串

[`split row`](/commands/docs/split_row.md) 命令根据分隔符把一个字符串创建为列表。

```nu
"red,green,blue" | split row ","
# => ╭───┬───────╮
# => │ 0 │ red   │
# => │ 1 │ green │
# => │ 2 │ blue  │
# => ╰───┴───────╯
```

给定一个字符串列表时，`split row` 会拆分每一个并返回一个包含所有碎片的单一扁平列表。两个相邻的分隔符会产生一个空字符串，所以 `'a,,b'` 会拆成 `a`、`""` 和 `b`。使用 `--regex` 时，分隔符是[正则表达式](./regular_expressions.md)。`--number` 限制得到的碎片数量，最后一个碎片保留字符串的其余部分。加上 `--right` 则改为从末尾计数，让第一个碎片保留其余部分：

```nu
['a,b' 'c,d,e'] | split row ',' | to nuon
# => [a, b, c, d, e]
'one1two22three' | split row --regex '\d+' | to nuon
# => [one, two, three]
'a,b,c,d' | split row ',' --number 2 | to nuon
# => [a, "b,c,d"]
'a,b,c,d' | split row ',' --number 2 --right | to nuon
# => ["a,b,c", d]
```

[`split column`](/commands/docs/split_column.md) 命令根据分隔符把一个字符串创建为表格。它会为表格套用通用的列名。

```nu
"red,green,blue" | split column ","
# => ╭───┬─────────┬─────────┬─────────╮
# => │ # │ column0 │ column1 │ column2 │
# => ├───┼─────────┼─────────┼─────────┤
# => │ 0 │ red     │ green   │ blue    │
# => ╰───┴─────────┴─────────┴─────────╯
```

要自己命名列，请在分隔符之后列出名称。超出最后一个名称的碎片会被丢弃，所以请给每个碎片一个名称：

```nu
'2024-01-15' | split column '-' year month day
# => ╭───┬──────┬───────┬─────╮
# => │ # │ year │ month │ day │
# => ├───┼──────┼───────┼─────┤
# => │ 0 │ 2024 │ 01    │ 15  │
# => ╰───┴──────┴───────┴─────╯
'2024-01-15' | split column '-' year month
# => ╭───┬──────┬───────╮
# => │ # │ year │ month │
# => ├───┼──────┼───────┤
# => │ 0 │ 2024 │ 01    │
# => ╰───┴──────┴───────╯
```

重复使用同一名称是错误（"Record field or table column used twice"）。`--regex`、`--number` 和 `--right` 的用法与 `split row` 相同，而 `--number` 是保留同时出现在最后一个值中的分隔符的方法：

```nu
'query=a=1&b=2' | split column '=' key value --number 2
# => ╭───┬───────┬─────────╮
# => │ # │  key  │  value  │
# => ├───┼───────┼─────────┤
# => │ 0 │ query │ a=1&b=2 │
# => ╰───┴───────┴─────────╯
```

两个相邻的分隔符会产生一个空列。`--collapse-empty` 会丢弃这些列，后面的碎片左移填补空缺：

```nu
'red,,blue' | split column ',' --collapse-empty
# => ╭───┬─────────┬─────────╮
# => │ # │ column0 │ column1 │
# => ├───┼─────────┼─────────┤
# => │ 0 │ red     │ blue    │
# => ╰───┴─────────┴─────────╯
```

字符串列表会为每个字符串给出一行。碎片较少的字符串会产生一行，且不含有多余的列。

最后，[`split chars`](/commands/docs/split_chars.md) 命令会把字符串拆成字符列表。

```nu
'aeiou' | split chars
# => ╭───┬───╮
# => │ 0 │ a │
# => │ 1 │ e │
# => │ 2 │ i │
# => │ 3 │ o │
# => │ 4 │ u │
# => ╰───┴───╯
```

默认情况下 `split chars` 按 Unicode 码点拆分（`--code-points`）。有些字符由多个码点组成，例如 `e` 后跟一个组合尖音符，默认会把音标与字母拆开。`--grapheme-clusters` 会把每个可见字符保留在一个碎片中：

```nu
"cafe\u{301}s" | split chars | length
# => 6
"cafe\u{301}s" | split chars --grapheme-clusters
# => ╭───┬───╮
# => │ 0 │ c │
# => │ 1 │ a │
# => │ 2 │ f │
# => │ 3 │ é │
# => │ 4 │ s │
# => ╰───┴───╯
```

给定一个字符串列表时，`split chars` 返回列表的列表，每个字符串一个，所以 `['ab' 'cd'] | split chars` 是 `[[a, b], [c, d]]`。

## [`str`](/commands/docs/str.md) 命令

许多字符串函数是 [`str`](/commands/docs/str.md) 命令的子命令。你可以用 `help str` 获得完整列表。

例如，你可以用 [`str contains`](/commands/docs/str_contains.md) 检查一个字符串是否包含某个特定的子字符串：

```nu
"hello world" | str contains "o wo"
# => true
```

（为了简洁，你可能也更喜欢 `=~` 运算符（见下文）。）

### 列表、记录和表格

大多数 `str` 子命令也接受字符串列表，并对每一项生效：

```nu
['hello' 'abc'] | str contains 'l'
# => ╭───┬───────╮
# => │ 0 │ true  │
# => │ 1 │ false │
# => ╰───┴───────╯
```

列表必须只包含字符串。像 `['a' 1]` 这样的列表会产生"Input type not supported"错误。[`str join`](#拼接字符串) 不同，因为它把整个列表合并成一个字符串。

对于记录或表格，在命令自身的参数之后命名要修改的字段或列。这些名称是单元格路径，所以像 `meta.city` 这样的嵌套字段也有效。其他一切原样通过：

```nu
[[name city]; ['  Ann ' ' Oslo '] [' Bo' 'Lima  ']] | str trim name
# => ╭───┬──────┬────────╮
# => │ # │ name │  city  │
# => ├───┼──────┼────────┤
# => │ 0 │ Ann  │  Oslo  │
# => │ 1 │ Bo   │ Lima   │
# => ╰───┴──────┴────────╯
{name: 'Ann', city: 'Oslo'} | str contains 'n' name city
# => ╭──────┬───────╮
# => │ name │ true  │
# => │ city │ false │
# => ╰──────┴───────╯
```

这对 [`str contains`](/commands/docs/str_contains.md)、[`str index-of`](/commands/docs/str_index-of.md)、[`str replace`](/commands/docs/str_replace.md)、[`str reverse`](/commands/docs/str_reverse.md)、[`str substring`](/commands/docs/str_substring.md)、[`str trim`](/commands/docs/str_trim.md)、[`into string`](/commands/docs/into_string.md)、[改变大小写](#改变大小写)中的命令、[`str starts-with`](/commands/docs/str_starts-with.md)、[`str ends-with`](/commands/docs/str_ends-with.md) 和 [`str escape-regex`](/commands/docs/str_escape-regex.md) 都同样适用。除 `str trim` 外，对它们而言没有任何名称的记录或表格都是错误。被命名的列必须包含字符串，`into string` 除外，它会转换在那里找到的任何普通值。列中的列表、记录或二进制值会产生 `cant_convert` 错误。给定记录或表格且不带名称时，`str trim` 会修剪任意深度下找到的每个字符串，其他值保持不变：

```nu
{name: ' Ann ', meta: {city: ' Oslo '}, tags: [' a '], age: 30} | str trim | to nuon
# => {name: Ann, meta: {city: Oslo}, tags: [a], age: 30}
```

有几个 `str` 命令不同。[`str distance`](#按相似度比较字符串) 接受带名称的记录或表格，但不接受列表。[`str expand`](#展开花括号) 接受列表但不接受名称，而 [`str stats`](#统计单词和字符) 只接受单个字符串。

### 修剪字符串

你可以用 [`str trim`](/commands/docs/str_trim.md) 命令修剪字符串的两侧。默认情况下，[`str trim`](/commands/docs/str_trim.md) 命令会修剪字符串两边的空白。例如：

```nu
'       My   string   ' | str trim
# => My   string
```

你可以用 `--right` 和 `--left` 选项指定修剪发生在哪一侧（`-r` 和 `-l` 分别是对应的短形式选项）。

要修剪特定字符，使用 `--char <Character>` 或 `-c <Character>` 指定要修剪的字符。它只接受恰好一个字符。更长的值，例如 `--char 'xx'`，会产生"Trim only works with single character"错误。要去掉更长的前缀或后缀，请使用带正则表达式的 [`str replace`](#替换文本)，例如 `'^(ab)+'`。

下面是一个传入了所有选项的例子：

```nu
'=== Nu shell ===' | str trim -r -c '='
# => === Nu shell
```

### 子字符串

子字符串是字符串的切片，有起点和终点。下面是一个使用子字符串的例子：

```nu
'Hello World!' | str index-of 'o'
# => 4
'Hello World!' | str index-of 'r'
# => 8
'Hello World!' | str substring 4..8
# => o Wor
```

[`str index-of`](/commands/docs/str_index-of.md) 在文本不存在时返回 `-1`。`--end` 查找最后一个而不是第一个匹配。`--range` 把搜索限制在字符串的一部分，结果仍从整个字符串的开头计数：

```nu
'Hello World!' | str index-of 'z'
# => -1
'Hello World!' | str index-of 'o' --end
# => 7
'Hello World!' | str index-of 'o' --range 5..
# => 7
```

[`str substring`](/commands/docs/str_substring.md) 接受[范围](./types_of_data.md#区间)。用 `..` 书写的范围包含其终点，用 `..<` 书写的不包含。任一端都可以留空。负索引从字符串末尾往回数，所以 `-1` 是最后一个字符。当负数位于范围开头时请用括号包裹，否则 Nushell 会把 `-6..` 读作标志：

```nu
'Hello World!' | str substring 4..<8
# => o Wo
'Hello World!' | str substring 6..
# => World!
'Hello World!' | str substring (-6)..(-2)
# => World
'Hello World!' | str substring 1..-2
# => ello World
```

超出字符串的终点会停在末尾，起点超出末尾或晚于自身终点的范围会给出空字符串。

这两个命令默认按 UTF-8 字节计数（`--utf-8-bytes`），所以像 `ï` 这样的字符算作 2。使用 `--grapheme-clusters` 时改为按可见字符计数。把字符切成两半的字节范围会给出替换字符 `�`：

```nu
'naïve' | str substring 0..2
# => na�
'naïve' | str substring --grapheme-clusters 0..2
# => naï
'naïve' | str index-of -g 'v'
# => 3
```

`str index-of` 中的 `--range` 始终按字节计数，即使使用 `--grapheme-clusters`，落在字符内部的边界是错误。

### 字符串填充

通过 [`fill`](/commands/docs/fill.md) 命令，你可以为字符串添加填充。填充会向字符串中添加字符，直到达到某个长度。例如：

```nu
'1234' | fill -a right -c '0' -w 10
# => 0000001234
'1234' | fill -a left -c '0' -w 10 | str length
# => 10
```

不带 `--alignment` 时文本在左侧，不带 `--character` 时填充为空格。`--width` 默认为 1，这会让任何非空字符串保持不变，所以一定要给出宽度。已经和 `--width` 一样宽或更宽的文本会原样返回，不会被截断：

```nu
'Nushell' | fill -w 3
# => Nushell
```

`--alignment` 接受 `left`（`l`）、`right`（`r`）、`center`（`c`，或 `middle`/`m`）和 `centerright`（`cr`，或 `middleright`/`mr`），字母大小写不限。当填充无法均分时，`center` 把多出的字符放在右侧，`centerright` 放在左侧：

```nu
'ab' | fill -w 7 -a center -c '*'
# => **ab***
'ab' | fill -w 7 -a centerright -c '*'
# => ***ab**
```

`fill` 也会填充整数、浮点数和文件大小，它们会先被转换为文本，并且它会填充列表的每一项。文件大小按字节数书写，负数的负号会落在填充之后，所以 `-42 | fill -a r -c '0' -w 5` 是 `00-42`：

```nu
[7 42 512] | fill -a r -c '0' -w 4
# => ╭───┬──────╮
# => │ 0 │ 0007 │
# => │ 1 │ 0042 │
# => │ 2 │ 0512 │
# => ╰───┴──────╯
1kb | fill -a r -w 6
# =>   1000
```

宽度按可见字符计数，[`ansi`](#字符串着色) 颜色码不计入。请给 `--character` 一个单一字符。

### 反转字符串

这可以通过 [`str reverse`](/commands/docs/str_reverse.md) 命令轻松完成。

```nu
'Nushell' | str reverse
# => llehsuN
['Nushell' 'is' 'cool'] | str reverse
# => ╭───┬─────────╮
# => │ 0 │ llehsuN │
# => │ 1 │ si      │
# => │ 2 │ looc    │
# => ╰───┴─────────╯
```

`str reverse` 反转的是 Unicode 码点，而不是可见字符。组合音标会落到不同的字母上。要让每个字符保持完整，请用 [`split chars --grapheme-clusters`](#分割字符串) 拆分，反转列表后再拼接：

```nu
"cafe\u{301}s" | str reverse
# => śefac
"cafe\u{301}s" | split chars -g | reverse | str join
# => séfac
```

### 替换文本

[`str replace`](/commands/docs/str_replace.md) 只替换第一个匹配，除非你加上 `--all`：

```nu
'a-b-c' | str replace '-' '+'
# => a+b-c
'a-b-c' | str replace --all '-' '+'
# => a+b+c
```

要查找的文本是纯文本。使用 `--regex` 或 `--multiline` 时，它是[正则表达式](/book/regular_expressions.md#replacing-with-str-replace)，替换内容可以引用捕获组。

替换内容也可以是计算新文本的闭包。使用 `--regex` 时，它为每个匹配运行一次，匹配文本作为 `$in`。它必须返回一个字符串：

```nu
'price: 10, tax: 2' | str replace --all --regex '\d+' { $in | into int | $in * 2 | into string }
# => price: 20, tax: 4
```

不使用 `--regex` 时，每个匹配都是相同的文本，所以闭包只运行一次，其结果替换所有匹配。

### 改变大小写

[`str uppercase`](/commands/docs/str_uppercase.md) 和 [`str lowercase`](/commands/docs/str_lowercase.md) 改变每个字母。它们遵循 Unicode 的大小写规则，因此一个字母可以变成两个，就像 `ß` 那样。[`str capitalize`](/commands/docs/str_capitalize.md) 只把第一个字符大写，其余保持原样：

```nu
'straße' | str uppercase
# => STRASSE
'hello WORLD' | str capitalize
# => Hello WORLD
```

当第一个字符没有大写形式时（例如空格或数字），`str capitalize` 不做任何改变。

[`str upcase`](/commands/docs/str_upcase.md) 和 [`str downcase`](/commands/docs/str_downcase.md) 是 `str uppercase` 和 `str lowercase` 的旧名称。它们在 0.114.0 中被弃用，但仍然可用，在会话中首次使用时会给出警告。

另有六个命令按命名约定重写字符串：

| 命令                                                                     | `'fooBar baz_qux'` 变为 |
| ------------------------------------------------------------------------ | ----------------------- |
| [`str camel-case`](/commands/docs/str_camel-case.md)                     | `fooBarBazQux`          |
| [`str pascal-case`](/commands/docs/str_pascal-case.md)                   | `FooBarBazQux`          |
| [`str snake-case`](/commands/docs/str_snake-case.md)                     | `foo_bar_baz_qux`       |
| [`str kebab-case`](/commands/docs/str_kebab-case.md)                     | `foo-bar-baz-qux`       |
| [`str screaming-snake-case`](/commands/docs/str_screaming-snake-case.md) | `FOO_BAR_BAZ_QUX`       |
| [`str title-case`](/commands/docs/str_title-case.md)                     | `Foo Bar Baz Qux`       |

它们都先把文本拆成单词。单词在空格、下划线、连字符或任何其他标点处结束，标点会被丢弃。小写字母后跟大写字母的地方也是一个单词的结束。连续的大写算作一个单词，所以缩写词会失去大写，数字则留在它前面的单词中：

```nu
['user ID' 'XMLHttpRequest' 'Hello, World!' 'version 2.0.1'] | each {|s| {text: $s, camel: ($s | str camel-case), snake: ($s | str snake-case), title: ($s | str title-case)} }
# => ╭───┬────────────────┬────────────────┬──────────────────┬──────────────────╮
# => │ # │      text      │     camel      │      snake       │      title       │
# => ├───┼────────────────┼────────────────┼──────────────────┼──────────────────┤
# => │ 0 │ user ID        │ userId         │ user_id          │ User Id          │
# => │ 1 │ XMLHttpRequest │ xmlHttpRequest │ xml_http_request │ Xml Http Request │
# => │ 2 │ Hello, World!  │ helloWorld     │ hello_world      │ Hello World      │
# => │ 3 │ version 2.0.1  │ version201     │ version_2_0_1    │ Version 2 0 1    │
# => ╰───┴────────────────┴────────────────┴──────────────────┴──────────────────╯
```

所以 `str title-case` 并不是对每个单词执行 `str capitalize`。它还会把每个单词的其余部分小写，`'hello WORLD'` 会变成 `Hello World`。

这些命令改变的是值，而不是记录的键或表格的列名。要重命名键或列，请把其中一个传给 [`rename --block`](/commands/docs/rename.md)：

```nu
{'First Name': 'Ann', zipCode: '0815'} | rename --block { str snake-case }
# => ╭────────────┬──────╮
# => │ first_name │ Ann  │
# => │ zip_code   │ 0815 │
# => ╰────────────┴──────╯
```

`str uppercase`、`str lowercase` 和 `str capitalize` 可以在解析时运行，因此可在 [`const`](/commands/docs/const.md) 声明中使用。这六个命名约定命令则不能。

### 展开花括号

[`str expand`](/commands/docs/str_expand.md) 把花括号模式转换为字符串列表，很像 Bash 在命令行上展开 `{a,b}`：

```nu
'src/{main,lib}.rs' | str expand
# => ╭───┬─────────────╮
# => │ 0 │ src/main.rs │
# => │ 1 │ src/lib.rs  │
# => ╰───┴─────────────╯
```

在花括号内，列出用逗号分隔的备选项，或写一个数字范围如 `{1..3}`。花括号周围的文本会加到每个结果上。多个花括号组给出所有组合，一个组也可以包含另一个组。空的备选项只留下周围的文本：

```nu
'img{1..3}.png' | str expand | to nuon
# => ["img1.png", "img2.png", "img3.png"]
'{a,b}{1,2}' | str expand | to nuon
# => ["a1", "a2", "b1", "b2"]
'log{,.1,.2}' | str expand | to nuon
# => [log, "log.1", "log.2"]
```

逗号之间的所有内容都算数，包括空格，所以 `'{a, b}'` 的第二个结果是前面带空格的 `b`。结果始终是字符串，即使是数字范围。

范围按 1 递增，两个界限都必须是 0 或更大的整数。递减的范围，如 `{3..1}`，给出空列表。步长如 `{1..10..2}` 会产生"Extra Range Operator"错误，字母（`{a..c}`）或负号（`{-1..2}`）会产生"Range Can not Have Text"错误。当任一界限有前导零时，每个数字都会补零到较长界限的宽度：

```nu
'v{8..10}' | str expand | to nuon
# => ["v8", "v9", "v10"]
'v{08..10}' | str expand | to nuon
# => ["v08", "v09", "v10"]
```

反斜杠让下一个字符变成普通文本。`\,` 是不分隔备选项的逗号，`\{` 和 `\}` 是不开始或结束组的花括号，`\\` 是一个反斜杠。这会妨碍 Windows 路径，所以 `--path` 会在展开前把每个反斜杠加倍，从而把它们全部保留在结果中：

```nu
'C:\Users\{ann,bo}' | str expand --path | to nuon
# => ["C:\\Users\\ann", "C:\\Users\\bo"]
```

不使用 `--path` 时，该模式中的 `\{` 是普通花括号，因此只剩一个 `}`，模式会因花括号不平衡而报"Format Not Supported"错误。别处多出的 `}` 是"Extra Closing Brace"错误。完全没有花括号的文本是"No Braces"错误，空字符串是"Pipeline empty"错误。

`str expand` 不查看文件系统，所以它可以命名尚不存在的文件和目录。把列表展开到接受多个参数的命令中：

```nu
mkdir ...('out/{a,b}/{x,y}' | str expand)
```

[`glob`](/commands/docs/glob.md) 也理解 `{a,b}`，但它只返回存在的路径。给定字符串列表时，`str expand` 返回列表的列表，每个字符串一个。像 `{1..1000000000}` 这样的大范围会花费很长时间和大量内存来构建。按 Ctrl+C 停止它。

### 统计单词和字符

[`str stats`](/commands/docs/str_stats.md) 统计一个字符串的行数、单词数和字符数，就像 Unix 的 `wc` 命令：

```nu
"It's a well-known fact.\nSee page 42.\n" | str stats
# => ╭───────────────┬────╮
# => │ lines         │ 2  │
# => │ words         │ 8  │
# => │ bytes         │ 37 │
# => │ chars         │ 37 │
# => │ graphemes     │ 37 │
# => │ unicode-width │ 37 │
# => ╰───────────────┴────╯
```

- `lines` 统计行结束符，若最后一个之后还有文本则加一。因此末尾的换行不会增加空行，空字符串有 0 行。`\n`、`\r\n` 和单独的 `\r` 都结束一行，换页符、下一行字符 `\u{85}` 以及 Unicode 行分隔符和段分隔符 `\u{2028}`、`\u{2029}` 也一样。
- `words` 遵循 Unicode 的单词边界规则。标点不算，连字符拆分单词，而单词内的撇号不拆分，所以示例把 `well` 和 `known` 分别计数，`It's` 算一次，`42` 算一个单词。在中文或日文文本中，每个表意文字是一个单词。
- `bytes`、`chars` 和 `graphemes` 分别统计 UTF-8 字节、码点和可见字符。这是 [`str length`](/commands/docs/str_length.md) 的三种单位，见[语言指南](/lang-guide/chapters/types/basic_types/string.md)。
- `unicode-width` 是文本占据的终端列数。中文和日文字符各占两列，组合音标不占列：

```nu
"日本語 cafe\u{301}" | str stats
# => ╭───────────────┬────╮
# => │ lines         │ 1  │
# => │ words         │ 4  │
# => │ bytes         │ 16 │
# => │ chars         │ 9  │
# => │ graphemes     │ 8  │
# => │ unicode-width │ 11 │
# => ╰───────────────┴────╯
```

`str stats` 只接受一个字符串。字符串列表是错误，请改为对每一项运行，如 `open notes.txt | lines | each { str stats }`。用 `open` 读取的文件按原样计数。外部命令的输出在到达 `str stats` 之前会丢失一个末尾换行，如[管道](pipelines.md)所述，所以 `^cat notes.txt | str stats` 可能比 `open notes.txt | str stats` 少报一个字节。完全没有输入时，`str stats` 会以"Pipeline empty"失败。

## 解析字符串

通过 [`parse`](/commands/docs/parse.md) 命令，你可以把一个字符串解析成若干列。例如：

```nu
'Nushell 0.80' | parse '{shell} {version}'
# => ╭───┬─────────┬─────────╮
# => │ # │  shell  │ version │
# => ├───┼─────────┼─────────┤
# => │ 0 │ Nushell │ 0.80    │
# => ╰───┴─────────┴─────────╯
'where all data is structured!' | parse --regex '(?P<subject>\w*\s?\w+) is (?P<adjective>\w+)'
# => ╭───┬──────────┬────────────╮
# => │ # │ subject  │ adjective  │
# => ├───┼──────────┼────────────┤
# => │ 0 │ all data │ structured │
# => ╰───┴──────────┴────────────╯
```

不使用 `--regex` 时，Nushell 会替你把模式转成正则表达式。花括号外的文本按原样匹配，所以 `.` 只匹配一个点。模式必须匹配整个字符串，每个字符串最多给出一行。每个 `{name}` 占位符匹配尽可能少的文本，只有最后一个会取走字符串的其余部分。使用 `--regex` 时，字符串中的每个匹配都成为一行：

```nu
'a=1, b=2' | parse '{key}={value}'
# => ╭───┬─────┬────────╮
# => │ # │ key │ value  │
# => ├───┼─────┼────────┤
# => │ 0 │ a   │ 1, b=2 │
# => ╰───┴─────┴────────╯
'a=1, b=2' | parse --regex '(?<key>\w+)=(?<value>\w+)'
# => ╭───┬─────┬───────╮
# => │ # │ key │ value │
# => ├───┼─────┼───────┤
# => │ 0 │ a   │ 1     │
# => │ 1 │ b   │ 2     │
# => ╰───┴─────┴───────╯
```

`{_}` 占位符匹配文本但不生成列。写 `{{` 表示字面量 `{`。没有闭合 `}` 的 `{` 会产生"Found opening `{` without an associated closing `}`"错误。

```nu
'Nushell 0.117.0 stable' | parse '{name} {_} {channel}'
# => ╭───┬─────────┬─────────╮
# => │ # │  name   │ channel │
# => ├───┼─────────┼─────────┤
# => │ 0 │ Nushell │ stable  │
# => ╰───┴─────────┴─────────╯
```

给定列表时，`parse` 会解析每个字符串并跳过不匹配的，所以它也可以当作过滤器：

```nu
['size=10' 'oops' 'color=red'] | parse '{key}={value}'
# => ╭───┬───────┬───────╮
# => │ # │  key  │ value │
# => ├───┼───────┼───────┤
# => │ 0 │ size  │ 10    │
# => │ 1 │ color │ red   │
# => ╰───┴───────┴───────╯
```

关于 `parse --regex` 如何命名未命名组以及它的 `--backtrack` 限制，参见[正则表达式](/book/regular_expressions.md#capture-groups-in-parse)。

如果已知某个字符串包含逗号分隔、制表符分隔或多空格分隔的数据，你可以使用 [`from csv`](/commands/docs/from_csv.md)、[`from tsv`](/commands/docs/from_tsv.md) 或 [`from ssv`](/commands/docs/from_ssv.md)：

```nu
"acronym,long\nAPL,A Programming Language" | from csv
# => ╭───┬─────────┬────────────────────────╮
# => │ # │ acronym │          long          │
# => ├───┼─────────┼────────────────────────┤
# => │ 0 │ APL     │ A Programming Language │
# => ╰───┴─────────┴────────────────────────╯
"name  duration\nonestop.mid  4:06" | from ssv
# => ╭───┬─────────────┬──────────╮
# => │ # │    name     │ duration │
# => ├───┼─────────────┼──────────┤
# => │ 0 │ onestop.mid │ 4:06     │
# => ╰───┴─────────────┴──────────╯
"rank\tsuit\nJack\tSpades\nAce\tClubs" | from tsv
# => ╭───┬──────┬────────╮
# => │ # │ rank │  suit  │
# => ├───┼──────┼────────┤
# => │ 0 │ Jack │ Spades │
# => │ 1 │ Ace  │ Clubs  │
# => ╰───┴──────┴────────╯
```

### `from csv` 和 `from tsv` 的选项

`from csv` 把每个字段都读作字符串，所以像 `007`、`1E5` 或 `NaN` 这样的值会原样保留。`--infer` 会在字段可解析为数字时把它转成 int 或 float。其余字段仍为字符串，包括 `true` 和日期：

```nu
"id,price,active,since\n007,2.50,true,2024-01-02" | from csv | describe
# => table<id: string, price: string, active: string, since: string> (stream)
"id,price,active,since\n007,2.50,true,2024-01-02" | from csv --infer | describe
# => table<id: int, price: float, active: string, since: string> (stream)
"id,price\n007,2.50" | from csv --infer
# => ╭───┬────┬───────╮
# => │ # │ id │ price │
# => ├───┼────┼───────┤
# => │ 0 │  7 │  2.50 │
# => ╰───┴────┴───────╯
```

要只转换部分列，请对它们运行 [`into int`](/commands/docs/into_int.md)、[`into float`](/commands/docs/into_float.md) 或 [`detect type`](/commands/docs/detect_type.md)，如 `from csv | update id { into int }`。`--no-infer` 已弃用：它要求使用默认行为，并在首次使用时警告。

其他选项描述文本的格式：

- `--separator` 设置列分隔符。它接受一个 ASCII 字符，或四位十六进制数字命名的一个字符，例如 `001f` 表示单元分隔符。
- `--comment` 指定标记注释的字符。以它开头的行会被跳过。
- `--noheaders` 把第一行当作数据。此时列被命名为 `column0`、`column1` 等。
- `--quote` 改变 `"` 这个引号字符。引号内的分隔符属于字段的一部分。默认情况下，引号内字段中的引号写成两次（`"say ""hi"""`）。`--escape` 则指定一个用来转义它的字符，例如用 `\` 得到 `"say \"hi\""`。
- `--trim` 去除标题名（`headers`）、字段（`fields`）或两者（`all`）周围的空白。默认是 `none`。修剪发生在 `--infer` 的数字转换之前，所以写成 ` 3` 的字段只有用 `--infer --trim fields` 才会变成 int `3`。
- `--flexible` 允许字段数不同的行。不用它时，这样的行是错误（"found record with 3 fields, but the previous record has 2 fields"）。多出的字段会得到按位置命名的列，较短的行则缺少那些列。

```nu
"# exported 2024-01-02\nname;qty\napple; 3\npear; 10" | from csv --separator ';' --comment '#' --trim all
# => ╭───┬───────┬─────╮
# => │ # │ name  │ qty │
# => ├───┼───────┼─────┤
# => │ 0 │ apple │   3 │
# => │ 1 │ pear  │  10 │
# => ╰───┴───────┴─────╯
"a,b\n1,2,3\n4" | from csv --flexible | to nuon
# => [{a: "1", b: "2", "column2": "3"}, {a: "4"}]
```

`from tsv` 接受相同的选项，但 `--separator` 除外，因为它的分隔符始终是制表符。

### `from ssv` 的选项

`from ssv` 在每行出现至少两个连续空格的地方拆分，因此单个空格可以出现在值内部。`--minimum-spaces` 可改变这个数字。它不转换任何字段，所以数字仍是字符串。`--noheaders` 的用法与 `from csv` 相同。

当某列有空单元格时，空单元格之后的值会左移到错误的列中。`--aligned-columns` 用第一行中每个标题的位置来决定列的起点：

```nu
"NAME  PORTS  STATUS\nweb   80     up\ndb           down" | from ssv --aligned-columns
# => ╭───┬──────┬───────┬────────╮
# => │ # │ NAME │ PORTS │ STATUS │
# => ├───┼──────┼───────┼────────┤
# => │ 0 │ web  │ 80    │ up     │
# => │ 1 │ db   │       │ down   │
# => ╰───┴──────┴───────┴────────╯
```

不使用 `--aligned-columns` 时，`down` 会落到 `PORTS` 列，第二行就没有 `STATUS`。

## 字符串比较

除了标准的 `==` 和 `!=` 运算符外，还有几个专门用于字符串相互比较的运算符。

熟悉 Bash 和 Perl 的人会认出这些正则表达式比较运算符：

```nu
'APL' =~ '^\w{0,3}$'
# => true
'FORTRAN' !~ '^\w{0,3}$'
# => true
```

还有两个运算符用于更简单的比较：

```nu
'JavaScript' starts-with 'Java'
# => true
'OCaml' ends-with 'Caml'
# => true
```

`str starts-with` 和 `str ends-with` 命令做同样的测试。与运算符不同，它们对列表中的每个字符串以及你在表格或记录中命名的列生效，`--ignore-case`（`-i`）会忽略字母大小写。这使用 Unicode 大小写折叠，所以 `ß` 匹配 `SS`：

```nu
['README.md' 'main.rs' 'NOTES.MD'] | str ends-with --ignore-case '.md'
# => ╭───┬───────╮
# => │ 0 │ true  │
# => │ 1 │ false │
# => │ 2 │ true  │
# => ╰───┴───────╯
'Straße' | str ends-with --ignore-case 'SSE'
# => true
```

运算符始终区分大小写，并且两侧都需要字符串。它们也有否定形式 `not-starts-with` 和 `not-ends-with`。

### 按相似度比较字符串

[`str distance`](/commands/docs/str_distance.md) 衡量两个字符串有多大差异。它返回 Levenshtein 编辑距离，即把一个字符串变成另一个所需插入、删除或替换的字符数。它按码点计数且区分大小写，交换两个相邻字符算作两次编辑：

```nu
'nushell' | str distance 'nutshell'
# => 1
'Nu' | str distance 'nu'
# => 1
'ab' | str distance 'ba'
# => 2
```

按距离排序可以找到与拼错单词最接近的匹配：

```nu
[commit checkout cherry-pick clone status] | sort-by { str distance 'cheokut' } | first
# => checkout
```

对于表格或记录，在字符串之后命名列，如 `str distance 'nushell' name`，每个被命名的值都会被替换为它的距离。字符串列表是输入类型错误，所以请用 [`each`](/commands/docs/each.md)，或像 `sort-by` 示例中那样用闭包。

## 字符串转换

有多种方法可以在字符串和其他类型之间来回转换。

### 转换为字符串

1. 使用 [`into string`](/commands/docs/into_string.md)。例如 `123 | into string`
2. 使用字符串插值。例如 `$'(123)'`

两者并不总是给出相同的文本。`into string` 会去掉整数浮点数的 `.0`，并把日期写成 `Thu Jan  2 03:04:05 2020` 的形式，没有时区也没有"(... ago)"部分。文件大小和时长的写法与[插值](#值如何写入字符串)中相同：

```nu
[1.0 3.14159 1500b 90sec] | into string | to nuon
# => ["1", "3.14159", "1.5 kB", "1min 30sec"]
$"(1.0)"
# => 1.0
```

`--decimals` 把浮点数四舍五入到该位数，并在小数点后用零填充整数。半数远离零舍入。`--group-digits` 添加千位分隔符。分隔符和小数点都来自系统区域设置，所以下面的输出是英文区域的结果。使用 `--group-digits` 时，文件大小按字节数书写：

```nu
3.14159 | into string --decimals 2
# => 3.14
7 | into string --decimals 2
# => 7.00
1234567 | into string --group-digits
# => 1,234,567
1500000b | into string --group-digits
# => 1,500,000
```

`into string` 不解码二进制数据。它会失败并提示使用 [`decode`](/commands/docs/decode.md)，如 `0x[48 69] | decode utf-8`，会给出 `Hi`。记录也是错误，其提示指向 [`to nuon`](/commands/docs/to_nuon.md)。列表逐项转换，对于表格或记录，你命名要转换的列，如[列表、记录和表格](#列表、记录和表格)所述。

列表内或你转换的列中的 `null` 会变成空字符串。单独的 `null` 不被接受，所以 `null | into string` 是类型错误。范围会变成每个数字一个字符串的列表。非有限浮点数写成 `NaN`、`inf` 和 `-inf`：

```nu
[1 null 2] | into string | to nuon
# => ["1", "", "2"]
1..3 | into string | to nuon
# => ["1", "2", "3"]
[NaN inf -inf] | into string | to nuon
# => ["NaN", "inf", "-inf"]
```

`--decimals` 接受 0 到 65535 的数字。负数是类型错误，更大的数是 `Incorrect value` 错误。

外部命令的输出以字节流形式到达 `into string`。`into string` 只是把流标记为文本，不解码也不检查字节。因此不是有效 UTF-8 的输出会在之后失败，当流被收集为单个值时产生 `Non-UTF8 string` 错误。对于其他编码的文本，请改用 [`decode`](/commands/docs/decode.md)，如 `^cat notes.txt | decode iso-8859-1`。

[`format`](/commands/docs/format.md) 命令汇集了更多把值转换为文本的方法。单独使用时它只打印帮助。它的子命令有：用于日期的 [`format date`](/commands/docs/format_date.md)、用于按你选定的单位书写值的 [`format duration`](/commands/docs/format_duration.md) 和 [`format filesize`](/commands/docs/format_filesize.md)、用于数字或二进制值各二进制位的 [`format bits`](/commands/docs/format_bits.md)、用于按表格每一行填充诸如 `'{name}: {size}'` 模式的 [`format pattern`](/commands/docs/format_pattern.md)，以及 `format number`。

[`format number`](/commands/docs/format_number.md) 同时用多种表示法书写一个数字，并返回一个字符串记录。用单元格路径取出你需要的那个：

```nu
255 | format number
# => ╭──────────┬────────────╮
# => │ debug    │ 255        │
# => │ display  │ 255        │
# => │ binary   │ 0b11111111 │
# => │ lowerexp │ 2.55e2     │
# => │ upperexp │ 2.55E2     │
# => │ lowerhex │ 0xff       │
# => │ upperhex │ 0xFF       │
# => │ octal    │ 0o377      │
# => ╰──────────┴────────────╯
255 | format number --no-prefix | get lowerhex
# => ff
```

`--no-prefix`（`-n`）去掉二进制、十六进制和八进制形式前面的 `0b`、`0x` 和 `0o`。负整数写成 64 位二进制补码数，所以 `-1 | format number | get lowerhex` 是 `0xffffffffffffffff`。对于浮点数，这三种形式显示的是其 IEEE 754 编码的位，而不是值。`debug` 和 `display` 只对浮点数有区别。`debug` 保留整数的 `.0`，并对极大和极小的值切换到指数表示法，而 `display` 写出所有数字：

```nu
1.0 | format number | select debug display lowerexp lowerhex
# => ╭──────────┬────────────────────╮
# => │ debug    │ 1.0                │
# => │ display  │ 1                  │
# => │ lowerexp │ 1e0                │
# => │ lowerhex │ 0x3ff0000000000000 │
# => ╰──────────┴────────────────────╯
```

输入必须是一个 int 或 float。文件大小、字符串或列表是输入类型错误。对于列表，请用 `each`，如 `[10 255] | each { format number | get upperhex }`，会给出 `0xA` 和 `0xFF`。要把十六进制文本读回 int，请使用 `into int --radix 16`。

### 从字符串转换

1. 使用 [`into <type>`](/commands/docs/into.md)。例如 `'123' | into int`

## 特殊字符

[`char`](/commands/docs/char.md) 命令按名称返回一个字符，例如 `char newline` 或 `char tab`。`char --list` 显示每个名称及其码点和别名（`nl` 是 `newline` 的别名）。有几个名称取决于操作系统，这使它们在随处运行的脚本中很有用：

- `char path_sep`（别名 `psep` 和 `separator`）分隔文件路径的各部分：Windows 上是 `\`，其他地方是 `/`。
- `char esep`（别名 `env_sep`）分隔 `PATH` 之类的列表变量的条目：Windows 上是 `;`，其他地方是 `:`。
- `char eol`（别名 `lsep` 和 `line_sep`）是行结束符：Windows 上是 `\r\n`，其他地方是 `\n`。`char newline` 始终是 `\n`。

```nu
"/usr/bin:/bin" | split row (char esep)
# => ╭───┬──────────╮
# => │ 0 │ /usr/bin │
# => │ 1 │ /bin     │
# => ╰───┴──────────╯
```

示例展示的是 Linux 和 macOS 上的输出。

`char --unicode`（`-u`）接受十六进制码点而不是名称，`char --integer`（`-i`）以数字接受码点。两者都接受多个码点并拼接成一个字符串，这就是你构造由多个码点组成字符的方法。对于只含数字的十六进制码点（如 `'41'`）请加引号，因为裸 `41` 会被读作 int 而被拒绝：

```nu
char --unicode '41' '42'
# => AB
char --integer 72 105
# => Hi
char -u '1F468' '200D' '1F467' | str length --grapheme-clusters
# => 1
```

不使用 `-u` 或 `-i` 时，`char` 只使用它的第一个参数，其余名称被忽略。

## 字符串着色

你可以通过 [`ansi`](/commands/docs/ansi.md) 命令给字符串着色。例如：

```nu
$'(ansi purple_bold)This text is a bold purple!(ansi reset)'
```

`ansi purple_bold` 使文本紫色加粗
`ansi reset` 将着色重置为默认值。

::: tip
你应该总是用 `ansi reset` 来结束着色的字符串
:::

`ansi --list` 显示 `ansi` 接受的每个名称，及其短名称和转义序列（用 `\e` 表示转义字符）。除了颜色和样式，列表中还有控制终端的名称，例如清屏或隐藏光标：

```nu
ansi --list | where name in [clear_screen cursor_home cursor_off cursor_on] | select name short_name code
# => ╭───┬──────────────┬────────────┬─────────╮
# => │ # │     name     │ short_name │  code   │
# => ├───┼──────────────┼────────────┼─────────┤
# => │ 0 │ clear_screen │            │ \e[J    │
# => │ 1 │ cursor_off   │            │ \e[?25l │
# => │ 2 │ cursor_on    │            │ \e[?25h │
# => │ 3 │ cursor_home  │ home       │ \e[H    │
# => ╰───┴──────────────┴────────────┴─────────╯
```

对于没有名称的序列，`ansi --escape` 在你给出的代码前加上转义字符和 `[`。它也接受带有 `fg`（前景）、`bg`（背景）和 `attr`（属性，如 `b` 表示粗体或 `u` 表示下划线）的记录，并据此构造序列。颜色可以是名称或 `#rrggbb` 十六进制码，其他任何键都是错误。下面两者都产生粗体红色：

```nu
(ansi --escape '1;31m') == "\e[1;31m"
# => true
(ansi --escape {fg: red, attr: b}) == "\e[1;31m"
# => true
```

这个记录与[着色与主题](coloring_and_theming.md)中描述的颜色设置格式相同。

`ansi --osc` 对操作系统命令做同样的事，这类命令以转义字符和 `]` 开头，可完成设置窗口标题之类的操作。`ansi --osc` 不会结束命令，所以要自己加上 `(ansi st)`（字符串终止符）：

```nu
print $"(ansi --osc '2;build finished')(ansi st)"
```
