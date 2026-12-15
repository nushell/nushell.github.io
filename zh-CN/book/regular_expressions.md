# 正则表达式

Nushell 命令与运算符（例如 `=~`、`str replace --regex`、`parse --regex` 和 `split row --regex`）中的正则表达式由 [`fancy-regex`](https://docs.rs/fancy-regex) crate 处理。它支持 Rust 的 [`regex`](https://docs.rs/regex/latest/regex/#syntax) crate 的语法，并额外增加了前后查找（look-around）和反向引用等功能。若想了解更多，请查阅该 crate 的文档。

模式请用单引号或原始字符串书写。在双引号字符串中，Nushell 会先把每个反斜杠当作自身的转义来解析，因此 `"\d"` 是解析错误。

## 模式中的标志

模式可以在开头开启标志：`(?i)` 忽略大小写，`(?m)` 让 `^` 和 `$` 匹配每一行的开头和结尾，而不是整段文本的开头和结尾，`(?s)` 让 `.` 匹配换行符。它们可以组合使用，例如 `(?im)`。

```nu
'Nushell' =~ '(?i)^nu'
# => true
'NUSHELL' =~ '^nu'
# => false
```

## 按字面匹配文本

当模式的一部分来自变量时，其中的 `.`、`+` 等字符仍然会作为正则语法起作用。这里 `.txt` 匹配任意字符后跟 `txt`，于是 `atxt` 也会被匹配：

```nu
let ext = '.txt'
['a.txt' 'atxt' 'b.txt.bak'] | where $it =~ $'($ext)$'
# => ╭───┬───────╮
# => │ 0 │ a.txt │
# => │ 1 │ atxt  │
# => ╰───┴───────╯
```

[`str escape-regex`](/commands/docs/str_escape-regex.md) 会在模式中每个有特殊含义的字符前加上反斜杠：`\ . + * ? ( ) [ ] { } | ^ $ #`。转义后的文本只匹配它本身，而模式的其余部分照常工作：

```nu
['a.txt' 'atxt' 'b.txt.bak'] | where $it =~ $'($ext | str escape-regex)$'
# => ╭───┬───────╮
# => │ 0 │ a.txt │
# => ╰───┴───────╯
'1+1=2' | str escape-regex
# => 1\+1=2
```

只有在 Nushell 读取正则的地方才需要它，例如 `=~` 和 `!~` 运算符，以及 `str replace`、`parse`、`split row`、`split column`、`split list` 和 [`find`](/commands/docs/find.md) 的 `--regex` 形式。不带 `--regex` 时，这些命令本就匹配纯文本，[`str contains`](/commands/docs/str_contains.md) 也是如此。给定字符串列表时，`str escape-regex` 会逐个转义。对于表格或记录，需指定要转义的列，参见[列表、记录和表格](working_with_strings.md)。

## 用 `str replace` 替换

使用 `--regex` 时，[`str replace`](/commands/docs/str_replace.md) 会把要查找的文本当作正则表达式，替换内容可以引用捕获组。`$1`、`$2` 等插入编号组，`$name` 插入以 `(?<name>...)` 命名的组：

```nu
'2024-01-15' | str replace --regex '(\d+)-(\d+)-(\d+)' '$3/$2/$1'
# => 15/01/2024
'2024-01-15' | str replace --regex '(?<y>\d+)-(?<m>\d+)-(?<d>\d+)' '${d}th of $m'
# => 15th of 01
```

组引用会取走 `$` 后面所有的字母、数字和下划线。在第二个例子中，`$dth` 会表示名为 `dth` 的组。没有同名组，因此它会插入空内容。当引用后面还有更多文本时，使用花括号，例如 `${d}` 或 `${1}`。写 `$$` 表示字面的 `$`。`--no-expand`（`-n`）会关闭上述全部行为，按原样插入替换内容：

```nu
'cost: 5' | str replace --regex '(\d+)' '$$$1'
# => cost: $5
'cost: 5' | str replace --regex --no-expand '(\d+)' '$1'
# => cost: $1
```

`--multiline`（`-m`）隐含 `--regex` 并加上 `(?m)` 标志，使 `^` 和 `$` 匹配每一行。不用它时，`^` 只匹配整段文本的开头：

```nu
"a\nb" | str replace --all --regex '^' '> '
# => > a
# => b
"a\nb" | str replace --all --multiline '^' '> '
# => > a
# => > b
```

当替换内容是闭包时，它会对每个匹配运行一次。整个匹配是它的输入 `$in`，捕获组按顺序作为它的参数传入。未参与匹配的组为 `null`。闭包必须返回字符串：

```nu
'2024-01-15' | str replace --regex '(\d+)-(\d+)-(\d+)' {|y, m, d| $'($d).($m).($y)' }
# => 15.01.2024
```

闭包声明的参数可以少于组数，但不能多于组数。没有组来填充的参数会报 "Missing parameter" 错误。

## `parse` 中的捕获组

[`parse --regex`](/commands/docs/parse.md) 为每个捕获组生成一列。具名组用自己的名字命名该列。未命名组命名为 `capture` 加上它在所有组中的位置（从 0 开始）：

```nu
'ab12' | parse --regex '([a-z]+)(\d+)'
# => ╭───┬──────────┬──────────╮
# => │ # │ capture0 │ capture1 │
# => ├───┼──────────┼──────────┤
# => │ 0 │ ab       │ 12       │
# => ╰───┴──────────┴──────────╯
'ab12' | parse --regex '(?<letters>[a-z]+)(\d+)'
# => ╭───┬─────────┬──────────╮
# => │ # │ letters │ capture1 │
# => ├───┼─────────┼──────────┤
# => │ 0 │ ab      │ 12       │
# => ╰───┴─────────┴──────────╯
```

字符串中的每个匹配会成为一行，未参与某次匹配的组在该行中为 `null`。对于不需要成为列的分组，使用非捕获组 `(?:...)`。

前后查找和反向引用会让正则引擎回溯，写得不好的模式在某些输入上可能耗时极长。引擎会在设定的回溯步数后停止，默认 1,000,000 步，此时 `parse` 会报 "Max limit for backtracking count exceeded"。`--backtrack` 可设置不同的上限：调高可让慢模式跑完，调低则让它更早失败。

## 按模式拆分

[`split row --regex`](/commands/docs/split_row.md) 和 [`split column --regex`](/commands/docs/split_column.md) 会在模式匹配的每一处拆分。参见[拆分字符串](working_with_strings.md)。
