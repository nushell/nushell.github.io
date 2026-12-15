# 运算符

Nushell 支持以下运算符，用于常见的数学、逻辑和字符串操作：

| 运算符             | 说明                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| `+`                | 加                                                                               |
| `-`                | 减                                                                               |
| `*`                | 乘                                                                               |
| `/`                | 除                                                                               |
| `//`               | 向下取整除法                                                                     |
| `mod`              | 取模                                                                             |
| `**`               | 幂运算（power）                                                                  |
| `==`               | 等于                                                                             |
| `!=`               | 不等于                                                                           |
| `<`                | 小于                                                                             |
| `<=`               | 小于等于                                                                         |
| `>`                | 大于                                                                             |
| `>=`               | 大于等于                                                                         |
| `older-than`       | 某个日期时间早于另一个日期时间，或早于现在减去某时长                             |
| `newer-than`       | 某个日期时间晚于另一个日期时间，或晚于现在减去某时长                             |
| `=~` 或 `like`     | 正则匹配 / 字符串包含另一个                                                      |
| `!~` 或 `not-like` | 反向正则匹配 / 字符串*不*包含另一个                                              |
| `in`               | 值在列表中、是字符串的子串、或键在记录中                                        |
| `not-in`           | 值不在列表中、不是子串、或不是记录中的键                                        |
| `has`              | 列表含有该值、字符串包含另一个、或记录含有该键                                  |
| `not-has`          | 列表不含该值、字符串不包含另一个、或记录缺少该键                                |
| `not`              | 逻辑非                                                                           |
| `and`              | 两个布尔表达式的与（短路求值）                                                   |
| `or`               | 两个布尔表达式的或（短路求值）                                                   |
| `xor`              | 两个布尔表达式的异或                                                             |
| `bit-or`           | 按位或                                                                           |
| `bit-xor`          | 按位异或                                                                         |
| `bit-and`          | 按位与                                                                           |
| `bit-shl`          | 按位左移                                                                         |
| `bit-shr`          | 按位右移                                                                         |
| `starts-with`      | 字符串以某内容开始                                                               |
| `not-starts-with`  | 字符串不以某内容开始                                                             |
| `ends-with`        | 字符串以某内容结尾                                                               |
| `not-ends-with`    | 字符串不以某内容结尾                                                             |
| `++`               | 连接两个列表、两个字符串或两个二进制值                                           |


括号可用于分组，以指定求值顺序，也可用于调用命令并在表达式中使用其结果。参见下文的[子表达式](#子表达式)。

[《语言指南》的运算符章节](/lang-guide/chapters/operators.md)列出了每个运算符接受的类型，以及其边界情况和错误。

## 运算顺序

要了解运算符的优先级，可以运行命令：`help operators | sort-by precedence -r`。

按优先级从高到低排列，本文详述的运算如下：

- 括号（`()`）
- 幂运算（`**`）
- 乘（`*`）、除（`/`）、整数/向下取整除法（`//`）和取模（`mod`）
- 加（`+`）和减（`-`）
- 位移（`bit-shl`、`bit-shr`）
- 比较运算（`==`、`!=`、`<`、`>`、`<=`、`>=`、`older-than`、`newer-than`）、成员判断（`in`、`not-in`、`has`、`not-has`、`starts-with`、`not-starts-with`、`ends-with`、`not-ends-with`）、正则匹配（`=~`、`!~`、`like`、`not-like`）和连接（`++`）
- 按位与（`bit-and`）
- 按位异或（`bit-xor`）
- 按位或（`bit-or`）
- 逻辑非（`not`）
- 逻辑与（`and`）
- 逻辑异或（`xor`）
- 逻辑或（`or`）
- 赋值运算

```nu
3 * (1 + 2)
# => 9
```

同一级别的运算符从左到右结合，所以 `10 - 2 + 3` 是 `11`。只有 `**` 从右到左结合，所以 `2 ** 3 ** 2` 是 `2 ** 9`，也就是 `512`。[《语言指南》](/lang-guide/chapters/operators.md#precedence)给出了 `help operators` 显示的数值优先级。

## 取负

直接写在变量或括号表达式前面的 `-` 会对它取负。这对数字、时长和文件大小都有效：

```nu
let x = 5
-$x
# => -5
-(1 + $x)
# => -6
let d = 2sec
-$d
# => -2sec
```

`-` 必须紧贴值。带空格的 `- $x` 是一个解析错误（"expected operator"）。对其他类型（如字符串或 bool）取负是解析错误，并带有提示 "Only numbers, durations and filesizes can be negated."。当解析器无法知道类型时（例如声明为 `any` 的变量），错误会在该行运行时才出现。

取负比所有二元运算符（包括 `**`）结合得更紧，所以 `-$x ** 2` 是 `25`。要得到 `-25`，请写成 `-($x ** 2)`。

在命令调用中，Nushell 会把以 `-` 开头的词读作标志。`echo -$x` 会失败并报 "The `echo` command doesn't have flag `-$`"，所以要把取负放进括号：`echo (-$x)`。外部命令会把 `-$x` 当作字面文本 `-$x`，所以那里也要用 `^echo (-$x)`。

## 子表达式

括号内的管道是一个子表达式。Nushell 会运行它，并把它的值放在括号所在的位置，这样命令的输出就能参与表达式：

```nu
([1 2 3] | math sum) * 2
# => 12
```

子表达式可以包含用 `;` 分隔的多个管道。它的值是最后一个管道的值：

```nu
(print "one"; 2 + 3)
# => one
# => 5
```

括号内的换行不会结束管道。Nushell 把它当作空格，因此长管道可以跨多行，参见[多行管道](/book/pipelines.md)。这也意味着，一个在一行写 `print a`、下一行写 `print b` 的子表达式，会运行带三个参数的单个 `print`。请用 `;` 来分隔管道。

单元格路径可以跟在右括号后面，用来从结果中取出某个字段或某一项：

```nu
let files = [[name size]; [a.txt 1kb] [b.txt 5kb]]
($files | where size > 2kb).name
# => ╭───┬───────╮
# => │ 0 │ b.txt │
# => ╰───┴───────╯
([a b c] | reverse).0
# => c
```

在未加引号的词内部，子表达式会被插值到该词中。这对外部命令的参数同样有效：

```nu
^echo foo(1 + 2)
# => foo3
```

规则参见[裸词中的插值](/book/working_with_strings.md)。

## 命令参数中的运算符

Nushell 根据管道每个部分的第一个词来决定如何读取它。当那个词是一个值时，整个部分就是表达式，运算符在其中生效。这里的值是指：

- 数字或其他字面量，例如 `10kb`、`2hr`、`2026-01-01`、`0x[ff]` 或 `1..5`
- 带引号或原始字符串
- 变量，例如 `$x`
- 任何以 `(`、`[`、`{` 或 `-` 开头的东西
- `true`、`false`、`null` 或 `not` 这几个词之一

其他一切都是命令名，其后的词就是该命令的参数。参数列表中的运算符只是又一个参数。`echo 1 + 2` 把 `1`、`+` 和 `2` 传给 `echo`，后者把它们作为列表返回；而没有余量接纳多余参数的命令会报 `extra_positional` 失败。把表达式放进括号即可传递其结果：

```nu
echo 1 + 2
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ + │
# => │ 2 │ 2 │
# => ╰───┴───╯
echo (1 + 2)
# => 3
```

有些关键字和命令会把整个表达式当作一个参数，所以运算符在那里无需括号即可生效。这包括 `if` 和 `while` 的条件、`let`、`mut` 和 `const` 中 `=` 后面的值，以及 [`where`](/commands/docs/where.md) 和 `all`、`any`、`take while` 这类过滤器的行条件。

列表项与命令参数的规则相同，所以 `[1 + 1]` 是含三个项的列表，而 `[(1 + 1)]` 是 `[2]`。`if` 和 `match` 也会返回值，但运算符不能直接跟在它们后面。请写成 `(if $x { 1 } else { 2 }) + 1`。

表达式在行尾结束。以运算符结尾的行，例如 `let x = 1 +`，会报 `incomplete_math_expression` 失败，而不会延续到下一行。把表达式包在括号里即可跨行拆分：

```nu
let x = (1 +
  2)
$x
# => 3
```

## 类型

并非所有运算都适用于所有数据类型。
如果你尝试对不兼容的数据类型执行运算，会看到一条错误信息，它会解释哪里出了问题：
```nu
"spam" - 1
# => Error: nu::parser::operator_unsupported_type
# =>
# =>   × The '-' operator does not work on values of type 'string'.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "spam" - 1
# =>    · ───┬── ┬
# =>    ·    │   ╰── does not support 'string'
# =>    ·    ╰── string
# =>    ╰────
```

这些规则有时可能显得有点严格，但另一方面，意外副作用也会更少。

`null` 是这类错误的常见来源，例如来自可选单元格路径 `$row.size?`。用 `<`、`<=`、`>` 和 `>=` 比较会返回 `null`，`==` 和 `!=` 返回 `bool`，而大多数其他运算符会失败。`where` 指南的[行条件](/lang-guide/chapters/filters/where-filter.md#row-conditions)一节列出了每个运算符的规则。

例如，`++` 只连接两个同类的值：两个列表、两个字符串或两个二进制值。要向列表中添加单个项，请把该项包成列表，或使用 [`append`](/commands/docs/append.md)：

```nu
[1 2] ++ 3
# => Error: nu::parser::operator_unsupported_type
# =>
# =>   × The '++' operator does not work on values of type 'int'.
# =>    ╭─[repl_entry #2:1:7]
# =>  1 │ [1 2] ++ 3
# =>    ·       ─┬ ┬
# =>    ·        │ ╰── int
# =>    ·        ╰── does not support 'int'
# =>    ╰────
# =>   help: if you meant to append a value to a list or a record to a table, use the `append` command or wrap the value in a list. For example: `$list ++ $value` should be `$list ++ [$value]` or `$list
# =>         | append $value`.

[1 2] ++ [3]
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => │ 2 │ 3 │
# => ╰───┴───╯
```

## 比较日期时间

`older-than` 和 `newer-than` 把左侧的日期时间与右侧的某个时间点作比较。当右侧是时长时，该时间点就是"现在往前推这么久"，因此 `$date older-than 2wk` 询问的是 `$date` 是否是两周多以前。当右侧是日期时间时，`older-than` 等同于 `<`，`newer-than` 等同于 `>`。

```nu
2020-01-01 older-than 2wk
# => true
2020-01-01 newer-than 2wk
# => false
2020-01-01 older-than 2021-01-01
# => true
```

两种比较都是严格的，所以一个日期时间既不会比自身更旧，也不会比自身更新。Nushell 在每次表达式运行时都读取时钟，就像对 `(date now) - 2wk` 那样。可在 [`where`](/commands/docs/where.md) 条件中使用它们：

```nu
[[name modified]; [old.txt 2020-01-01] [new.txt 2099-01-01]] | where modified older-than 1wk | get name
# => ╭───┬─────────╮
# => │ 0 │ old.txt │
# => ╰───┴─────────╯
```

日期时间必须在左侧，时长必须是时长值，而不是像 `"2wk"` 这样的字符串。当任一侧为 `null` 时，结果为 `null`，与 `<` 一样。

`<`、`<=`、`>` 和 `>=` 不接受日期时间与时长的组合。`$date < 2wk` 是一个错误，其帮助指向 `older-than`，而 `$date > 2wk` 指向 `newer-than`。对于 `<=` 和 `>=`，帮助建议从当前时间减去时长，例如 `$date <= (date now) - 2wk`，因为 `older-than` 和 `newer-than` 从不匹配恰好那个时间点。

## 正则表达式 / 字符串包含运算符

`=~` 和 `!~` 运算符提供了一种便捷的方式来计算[正则表达式](https://cheatography.com/davechild/cheat-sheets/regular-expressions/)。你并不需要懂正则表达式才能使用它们——它们也是检查一个字符串是否包含另一个字符串的简便方法。

- `string =~ pattern`：如果 `string` 中包含匹配 `pattern` 的内容则返回 **true**，否则返回 **false**。
- `string !~ pattern`：如果 `string` 中包含匹配 `pattern` 的内容则返回 **false**，否则返回 **true**。

例如：

```nu
"foobarbaz" =~ "bar" # returns true
"foobarbaz" !~ "bar" # returns false
ls | where name =~ ^nu # returns all files whose names start with "nu"
```

这两个运算符都使用 [`fancy-regex`](https://docs.rs/fancy-regex) crate，它在 Rust `regex` crate 的语法之上增加了环视和反向引用。语法参见[正则表达式](./regular_expressions.md)。

`like` 和 `not-like` 是 `=~` 和 `!~` 的另一种叫法。它们同样接受正则表达式。SQL 的 `%` 通配符在其中没有特殊含义，所以 `"abc" like "a%"` 是 `false`。

两侧都必须是字符串。`int`、`glob` 或 `null` 操作数都是类型错误。不是有效正则表达式的模式会在该行运行时失败：

```nu
"foo" =~ "("
# => Error: nu::shell::invalid_value
# =>
# =>   × Invalid value
# =>    ╭─[repl_entry #1:1:10]
# =>  1 │ "foo" =~ "("
# =>    ·          ─┬─
# =>    ·           ╰── expected a valid regular expression, but got '(' (Parsing error at position 1: Opening parenthesis without closing parenthesis)
# =>    ╰────
```

## 大小写敏感性

运算符作用于字符串时通常是区分大小写的。有几种方法可以进行不区分大小写的操作：

1. 在正则表达式运算符中，指定 `(?i)` 不区分大小写模式修饰符：

```nu
"FOO" =~ "foo" # returns false
"FOO" =~ "(?i)foo" # returns true
```

2. 使用 [`str contains`](/commands/docs/str_contains.md) 命令的 `--ignore-case` 标志：

```nu
"FOO" | str contains --ignore-case "foo"
```

3. 比较前先用 [`str lowercase`](/commands/docs/str_lowercase.md) 把字符串转换成小写：

```nu
("FOO" | str lowercase) == ("Foo" | str lowercase)
```

[`str lowercase`](/commands/docs/str_lowercase.md) 也会把列表中的每个字符串都转成小写。对于表格或记录，指定要转换的列名，其余列保持不变：

```nu
["FOO" "Bar"] | str lowercase
# => ╭───┬─────╮
# => │ 0 │ foo │
# => │ 1 │ bar │
# => ╰───┴─────╯
[[name kind]; [FOO BAR]] | str lowercase name
# => ╭───┬──────┬──────╮
# => │ # │ name │ kind │
# => ├───┼──────┼──────┤
# => │ 0 │ foo  │ BAR  │
# => ╰───┴──────┴──────╯
```

它取代了在 0.114.0 中被弃用的 `str downcase`。

## 展开运算符

Nushell 有一个用于展开列表和记录的展开运算符（`...`）。如果你用过 JavaScript，可能对它并不陌生。有些语言用 `*` 作为它们的展开/splat 运算符。它可以在需要多个值或多个键值对的地方展开列表或记录。

有三个地方可以使用展开运算符：

- [在列表字面量中](#在列表字面量中)
- [在记录字面量中](#在记录字面量中)
- [在命令调用中](#在命令调用中)

### 在列表字面量中

假设你有多个列表想要拼接在一起，但你还想在中间插入一些单独的值。这可以用 `append` 和 `prepend` 完成，但展开运算符能让你更轻松地做到。

```nu
let dogs = [Spot, Teddy, Tommy]
let cats = ["Mr. Humphrey Montgomery", Kitten]
[
  ...$dogs
  Polly
  ...($cats | each { |elt| $"($elt) \(cat\)" })
  ...[Porky Bessie]
  ...Nemo
]
# => ╭───┬───────────────────────────────╮
# => │ 0 │ Spot                          │
# => │ 1 │ Teddy                         │
# => │ 2 │ Tommy                         │
# => │ 3 │ Polly                         │
# => │ 4 │ Mr. Humphrey Montgomery (cat) │
# => │ 5 │ Kitten (cat)                  │
# => │ 6 │ Porky                         │
# => │ 7 │ Bessie                        │
# => │ 8 │ ...Nemo                       │
# => ╰───┴───────────────────────────────╯
```

下面是用 `append` 写的等价版本：
```nu
$dogs |
  append Polly |
  append ($cats | each { |elt| $"($elt) \(cat\)" }) |
  append [Porky Bessie] |
  append ...Nemo
```

请注意，每次调用 `append` 都会创建一个新列表，也就是说在第二个例子里会创建 3 个不必要的中间列表。使用展开运算符则不会如此，所以如果你要一遍又一遍地拼接大量大型列表，使用 `...` 可能会有（非常轻微的）性能优势。

你可能已经注意到，上面结果列表的最后一项是 `"...Nemo"`。这是因为在列表字面量内部，它只能用于展开列表，不能用于展开字符串。因此，在列表字面量内部，它只能用在变量（`...$foo`）、子表达式（`...(foo)`）和列表字面量（`...[foo]`）之前。

如果 `...` 与后面的表达式之间有任何空白，它也不会被识别为展开运算符：

```nu
[ ... [] ]
# => ╭───┬────────────────╮
# => │ 0 │ ...            │
# => │ 1 │ [list 0 items] │
# => ╰───┴────────────────╯
```

这主要是为了让 `...` 在 `mv ... $dir` 这样的命令中不会被误认为是展开运算符。

被展开的值必须是列表。区间不是列表，所以 `[...(1..3)]` 会报 `cannot_spread_as_list` 失败。请先把区间转换成列表，例如用 `(1..3 | each { $in })`。唯一的例外是 `null`，它展开为"什么都没有"：

```nu
let x = null
[1 ...$x 2]
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => ╰───┴───╯
```

展开不能用在[表格字面量](/lang-guide/chapters/types/basic_types/table.md#table-literal-syntax)中，无论是表头还是行都不行。`[[...$cols]; [1 2]]` 会报 "Cannot spread in a table row"。

### 在记录字面量中

假设你有一个包含若干配置信息的记录，你想往这个记录里添加更多字段：

```nu
let settings = { path: /tmp, limit: 5 }
```

你可以用展开运算符创建一个新记录，它包含 `$settings` 的所有字段，再加上一些新内容。你可以在单个记录字面量中展开多个记录。

```nu
{
  ...$settings,
  users: [alice bob],
  ...{ url: example.com },
  ...(sys mem)
}
# => ╭────────────┬───────────────╮
# => │ path       │ /tmp          │
# => │ limit      │ 5             │
# => │            │ ╭───┬───────╮ │
# => │ users      │ │ 0 │ alice │ │
# => │            │ │ 1 │ bob   │ │
# => │            │ ╰───┴───────╯ │
# => │ url        │ example.com   │
# => │ total      │ 8.3 GB        │
# => │ free       │ 2.6 GB        │
# => │ used       │ 5.7 GB        │
# => │ available  │ 2.6 GB        │
# => │ swap total │ 2.1 GB        │
# => │ swap free  │ 18.0 MB       │
# => │ swap used  │ 2.1 GB        │
# => ╰────────────┴───────────────╯
```

与列表类似，在记录字面量内部，展开运算符只能用在变量（`...$foo`）、子表达式（`...(foo)`）和记录字面量（`...{foo:bar}`）之前。这里同样，`...` 与后面的表达式之间不能有空白，否则它不会被识别为展开运算符。

一个键在记录字面量中只能出现一次，这也包括展开带入的键。后面的字段不会覆盖前面的字段，而是会报错：

```nu
let settings = { path: /tmp, limit: 5 }
{ ...$settings, limit: 10 }
# => Error: nu::shell::column_defined_twice
# =>
# =>   × Record field or table column used twice: limit
# =>    ╭─[repl_entry #1:2:3]
# =>  1 │ let settings = { path: /tmp, limit: 5 }
# =>  2 │ { ...$settings, limit: 10 }
# =>    ·   ──────┬─────  ────┬────
# =>    ·         │           ╰── field redefined here
# =>    ·         ╰── field first defined here
# =>    ╰────
# =>   help: A record literal can't contain the same key twice, including keys
# =>         brought in with `...`. To replace a field, use `merge` or `update`.
```

要替换字段，请使用 [`merge`](/commands/docs/merge.md) 或 [`update`](/commands/docs/update.md)：

```nu
$settings | merge { limit: 10 }
# => ╭───────┬──────╮
# => │ path  │ /tmp │
# => │ limit │ 10   │
# => ╰───────┴──────╯
```

与列表字面量中一样，持有 `null` 的变量会展开为"什么都没有"。

### 在命令调用中

你也可以把参数展开传给命令。列表可以展开传给具有剩余位置参数的命令或外部命令，而记录可以展开传给[命名标志](#将记录展开为标志)。

下面是一个具有剩余位置参数的自定义命令示例：

```nu
def foo [ --flag req opt? ...args ] {
  { flag: $flag, req: $req, opt: $opt, args: $args } | to nuon
}
```

它有一个标志（`--flag`）、一个必需的位置参数（`req`）、一个可选的位置参数（`opt?`）和剩余位置参数（`args`）。

如果你有一个参数列表要传给 `args`，可以像[在列表字面量中](#在列表字面量中)展开列表那样展开它。同样的规则适用：展开运算符只能识别在变量、子表达式和列表字面量之前，且中间不允许有空白。

```nu
foo "bar" "baz" ...[1 2 3] # With ..., the numbers are treated as separate arguments
# => {flag: false, req: bar, opt: baz, args: [1, 2, 3]}
foo "bar" "baz" [1 2 3] # Without ..., [1 2 3] is treated as a single argument
# => {flag: false, req: bar, opt: baz, args: [[1, 2, 3]]}
```

一个更有用的用法是：另一个命令也有剩余位置参数，你想让它把参数转发给 `foo`：

```nu
def bar [ ...args ] { foo --flag "bar" "baz" ...$args }
bar 1 2 3
# => {flag: true, req: bar, opt: baz, args: [1, 2, 3]}
```

你可以在单次调用中展开多个列表，也可以在中间插入单独的参数：

```nu
foo "bar" "baz" 1 ...[2 3] 4 5 ...(6..9 | take 2) last
# => {flag: false, req: bar, opt: baz, args: [1, 2, 3, 4, 5, 6, 7, last]}
```

标志/命名参数可以放在展开的参数之后，就像它们可以放在常规剩余参数之后一样：

```nu
foo "bar" "baz" 1 ...[2 3] --flag 4
# => {flag: true, req: bar, opt: baz, args: [1, 2, 3, 4]}
```

如果展开的参数出现在可选位置参数之前，那么该可选参数被视为省略：

```nu
foo "bar" ...[1 2] "not opt" # The null means no argument was given for opt
# => {flag: false, req: bar, opt: null, args: [1, 2, "not opt"]}
```

持有 `null` 的变量会展开为完全没有参数：

```nu
let none = null
foo "bar" "baz" ...$none
# => {flag: false, req: bar, opt: baz, args: []}
```

把列表展开给一个没有剩余位置参数的 Nushell 命令是解析错误：

```nu
def greet [name] { $"hi ($name)" }
greet ...[Ann]
# => Error: nu::parser::unexpected_spread_arg
# =>
# =>   × This command does not have a ...rest parameter
# =>    ╭─[repl_entry #1:2:7]
# =>  1 │ def greet [name] { $"hi ($name)" }
# =>  2 │ greet ...[Ann]
# =>    ·       ────┬───
# =>    ·           ╰── unexpected spread argument
# =>    ╰────
# =>   help: To spread arguments, the command needs to define a multi-positional
# =>         parameter in its signature, such as ...rest
```

#### 将记录展开为标志

可以把一个记录展开到命令调用中，用来传递命名标志。每个字段名就是一个标志名（不带前导的 `--`），它的值就是该标志的值。对于 `--flag` 这样的开关标志，`true` 会启用它，而 `false` 或 `null` 则不启用。这对内置命令和自定义命令都适用：

```nu
foo ...{ flag: true } "bar"
# => {flag: true, req: bar, opt: null, args: []}

let sort_options = { reverse: true }
[3 1 2] | sort ...$sort_options
# => ╭───┬───╮
# => │ 0 │ 3 │
# => │ 1 │ 2 │
# => │ 2 │ 1 │
# => ╰───┴───╯
```

字段的值会按标志的类型进行校验，如果某个字段匹配不上命令的任何标志，就会报错。更多示例（包括需要取值的标志如何处理 `null`）参见[自定义命令](/book/custom_commands.md)。
