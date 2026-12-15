# 处理数字

算术[运算符](operators.md)涵盖了大多数日常数学运算。本页介绍 [`math`](/commands/docs/math.md) 命令，它们用于汇总列表和表格、或对每个数字应用某个函数；以及 [`random`](/commands/docs/random.md) 命令，用于生成随机数、随机字符串、随机字节和 UUID。各数字类型的规则（例如字面量、溢出、除法和舍入）见语言指南的 [Integer](/lang-guide/chapters/types/basic_types/int.md)、[Float](/lang-guide/chapters/types/basic_types/float.md)、[Duration](/lang-guide/chapters/types/basic_types/duration.md) 和 [Filesize](/lang-guide/chapters/types/basic_types/filesize.md) 页面。

## `math` 命令

单独使用 `math` 只会打印其子命令列表。它们分为两组：

- 聚合类把列表、范围或表格的每一列归约成一个值。包括 `math sum`、`math avg`、`math max`、`math min`、`math median`、`math mode`、`math product`、`math stddev` 和 `math variance`。
- 逐元素函数变换每个数字并保持输入的形状。包括 `math abs`、`math sqrt`、`math cbrt`、`math exp`、`math ln`、`math log`、三角函数与双曲函数，以及舍入命令 `math round`、`math floor` 和 `math ceil`。

[`math sum`](/commands/docs/math_sum.md) 和 [`math avg`](/commands/docs/math_avg.md) 在[汇总与比较列表](/lang-guide/chapters/filters/summarizing_lists.md#math-sum-and-math-avg)中介绍，舍入命令在[舍入](/lang-guide/chapters/types/basic_types/float.md#rounding)一节中介绍。本页介绍其余部分。

每个 `math` 命令都从管道取得输入。命令名后面的词都是列名（单元格路径），只有 `math log` 所取的底数例外。`math exp`、`math ln` 以及三角函数和双曲函数完全不接受参数，因此 `math ln 0` 会报 "Extra positional argument" 错误。`math sqrt -1` 会因 "unknown flag" 失败，因为 Nushell 把那里的 `-1` 当作标志。`math sqrt 16` 把 `16` 当作行号，与任何没有输入的 `math` 命令一样会失败：

```nu
math sqrt 16
# => Error: nu::shell::pipeline_mismatch
# =>
# =>   × Pipeline empty.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ math sqrt 16
# =>    · ────┬────
# =>    ·     ╰── no input value was piped in
# =>    ╰────
16 | math sqrt
# => 4.0
```

除了 `math exp`、`math ln` 以及三角函数和双曲函数之外，所有 `math` 命令都能在 Nushell 解析代码时运行，因此可以在 `const` 定义中使用它们。其余命令在那里会报 "Not a const command" 错误。

```nu
const LIMIT = ([3 8 1] | math max)
$LIMIT
# => 8
```

### 各命令接受什么

| 命令                                      | 整数和浮点数的结果               | 时长和文件大小               | 范围 | 记录、表格和列名 | 空列表 |
| ----------------------------------------- | -------------------------------- | ---------------------------- | ---- | ---------------- | ------ |
| `math max`、`math min`                    | 元素本身                         | 元素本身                     | 是   | 是               | 报错   |
| `math median`                             | 中间元素，或两个中间元素的平均值 | 同类型                       | 是   | 是               | 报错   |
| `math mode`                               | 元素组成的列表                   | 元素组成的列表               | 否   | 是               | `[]`   |
| `math product`                            | 整数，只要有任何浮点数则为浮点   | 不接受                       | 是   | 是               | 报错   |
| `math stddev`                             | 浮点                             | 同类型                       | 是   | 是               | 报错   |
| `math variance`                           | 浮点                             | 浮点，以平方字节或平方纳秒计 | 是   | 是               | 报错   |
| `math abs`                                | 同类型                           | 同类型                       | 是   | 仅记录           | `[]`   |
| `math sqrt`、`math cbrt`、`math log`      | 浮点                             | 不接受                       | 是   | 仅记录           | `[]`   |
| `math exp`、`math ln`、三角函数和双曲函数 | 浮点                             | 不接受                       | 否   | 否               | `[]`   |

范围必须有终点。`1.. | math max` 和 `1.. | math sqrt` 会报 "Range must be bounded" 错误。

### 列表、表格和记录

聚合类处理表格和记录的方式与 [`math sum`](/lang-guide/chapters/filters/summarizing_lists.md#math-sum-and-math-avg) 相同：

- 表格给出一条记录，每列一个结果。
- 记录给出每个字段一个结果。持有列表的字段被归约成一个值，其他任何字段都被当作单元素列表。
- 单独的单个数字是类型错误，`math avg` 除外。

命令后面的列名把工作限定在这些列上。对于表格，结果只包含指定的列。对于记录，指定的字段被归约，其余字段保持不变。不存在的列会报 `column_not_found` 错误。

```nu
let files = [[name size]; [a.txt 1kB] [c.txt 3kB] [b.txt 2kB]]
$files | math max
# => ╭──────┬────────╮
# => │ name │ c.txt  │
# => │ size │ 3.0 kB │
# => ╰──────┴────────╯
$files | math median size
# => ╭──────┬────────╮
# => │ size │ 2.0 kB │
# => ╰──────┴────────╯
{north: [3 9 4], south: [7 2]} | math max north | to nuon
# => {north: 9, south: [7, 2]}
```

逐元素函数把列表变成结果列表，空列表变成空列表。`math abs`、`math sqrt`、`math cbrt` 和 `math log` 对范围同样处理，并且也接受记录。它们变换每个字段，以及持有列表的字段中的每个数字。列名把它们限定在这些字段上：

```nu
{a: -1, b: [-2 -3]} | math abs | to nuon
# => {a: 1, b: [2, 3]}
{a: -1, b: [-2 -3]} | math abs a | to nuon
# => {a: 1, b: [-2, -3]}
```

它们不接受表格。请用 [`update`](/commands/docs/update.md) 把函数应用到某一列：

```nu
[[item change]; [a -3] [b 2]] | update change { math abs }
# => ╭───┬──────┬────────╮
# => │ # │ item │ change │
# => ├───┼──────┼────────┤
# => │ 0 │ a    │      3 │
# => │ 1 │ b    │      2 │
# => ╰───┴──────┴────────╯
```

当列表中某个数字超出逐元素函数的取值范围时，整个命令失败，错误信息会指向那个数字：

```nu
[4 -1 9] | math sqrt
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:4]
# =>  1 │ [4 -1 9] | math sqrt
# =>    ·    ─┬      ────┬────
# =>    ·     │          ╰── Can't square root a negative number
# =>    ·     ╰── value originates from here
# =>    ╰────
```

### `math max` 和 `math min`

[`math max`](/commands/docs/math_max.md) 和 [`math min`](/commands/docs/math_min.md) 原样返回最大或最小的元素，因此类型不变：`[1 2.5] | math max` 是 `2.5`，一组时长的最大值仍是时长。它们按 [`sort`](/commands/docs/sort.md) 的方式比较值。这让它们也能处理字符串和日期，以及带文本列的表格，而 `math sum` 会拒绝这些：

```nu
[banana apple cherry] | math max
# => cherry
[2024-03-01 2023-12-25 2024-01-15] | math min | format date "%F"
# => 2023-12-25
```

有些比较不那么直观：

- 不同类型的元素按类型排序，与 `sort` 一致。字符串、时长或 `null` 都算作大于任何数字，所以 `[1 a] | math max` 是 `a`，`[1 null 3] | math max` 是 `null`。
- 相等的整数和浮点数保留先出现的那个：`[1 1.0] | math max` 是整数 `1`。
- `NaN` 不与任何值比较。它是第一个元素时胜出，否则被跳过，所以 `[NaN 1 3] | math max` 是 `NaN`，而 `[1 NaN 3] | math max` 是 `3`。

空列表会报错：

```nu
[] | math max
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ [] | math max
# =>    · ─┬   ────┬───
# =>    ·  │       ╰── Empty input
# =>    ·  ╰── value originates from here
# =>    ╰────
```

### `math median`

[`math median`](/commands/docs/math_median.md) 对元素排序后返回中间那个。元素个数为偶数时，返回两个中间元素的平均值：对整数得到浮点数，对时长和文件大小则保持类型：

```nu
[3 8 9] | math median
# => 8
[3 8 9 12] | math median
# => 8.5
[1sec 2min 30sec] | math median
# => 30sec
```

元素必须是数字、时长或文件大小，且列表中不能把数字与这两种单位混用。`NaN` 元素会被排除，因此只包含 `NaN` 的列表与空列表一样报 "Empty input" 错误。

### `math mode`

[`math mode`](/commands/docs/math_mode.md) 返回出现次数最多的值组成的已排序列表。所有并列最高频次的值都在列表里，所以没有重复值的列表会完整且有序地返回：

```nu
[1 2 2 3 3] | math mode | to nuon
# => [2, 3]
[3 1 2] | math mode | to nuon
# => [1, 2, 3]
```

即使数值相等，整数和浮点数也算不同的值，所以 `[1 1.0 1] | math mode` 是 `[1]`。`NaN` 元素会被忽略。

### `math product`

[`math product`](/commands/docs/math_product.md) 把元素相乘。所有元素都是整数时结果为整数，否则为浮点。放不进 64 位的整数结果会报错，与 `*` 一样：

```nu
1..5 | math product
# => 120
[9223372036854775807 2] | math product
# => Error: nu::shell::operator_overflow
# =>
# =>   × Operator overflow.
# =>    ╭─[repl_entry #1:1:27]
# =>  1 │ [9223372036854775807 2] | math product
# =>    ·                           ──────┬─────
# =>    ·                                 ╰── multiply operation overflowed
# =>    ╰────
# =>   help: Consider using floating point values for increased range by promoting
# =>         operand with 'into float'. Note: float has reduced precision!
```

### `math stddev` 和 `math variance`

[`math stddev`](/commands/docs/math_stddev.md) 和 [`math variance`](/commands/docs/math_variance.md) 计算总体标准差和总体方差，即除以元素个数。使用 `--sample`（`-s`）时除以个数减一，这通常是列表为更大集合的样本时的选择。样本版本至少需要两个元素：

```nu
[2 4 4 4 5 5 7 9] | math stddev
# => 2.0
[2 4 4 4 5 5 7 9] | math stddev --sample
# => 2.138089935299395
[5] | math stddev --sample
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ [5] | math stddev --sample
# =>    · ─┬─   ─────┬─────
# =>    ·  │         ╰── Sample variance requires at least 2 values
# =>    ·  ╰── value originates from here
# =>    ╰────
```

对数字，两者都返回浮点数。对时长和文件大小，`math stddev` 返回相同类型，并舍入到整纳秒或整字节。`math variance` 做不到这一点，因为 Nushell 没有平方字节或平方纳秒的类型。它返回一个以这些基本单位计数的浮点数：

```nu
[2kB 4kB] | math stddev
# => 1.0 kB
[2kB 4kB] | math variance
# => 1000000.0
```

混用数字、时长和文件大小的列表会报错。

### `math abs`

[`math abs`](/commands/docs/math_abs.md) 返回绝对值并保持类型，所以整数仍是整数，时长仍是时长：

```nu
[-1.5 -2 3] | math abs | to nuon
# => [1.5, 2, 3]
[-1sec 2sec] | math abs
# => ╭───┬──────╮
# => │ 0 │ 1sec │
# => │ 1 │ 2sec │
# => ╰───┴──────╯
```

最小的整数 `-9223372036854775808` 在 64 位中没有对应的正值，因此它的绝对值是 `operator_overflow` 错误。最小的时长和文件大小同理。

### 方根、幂和对数

[`math sqrt`](/commands/docs/math_sqrt.md)、[`math cbrt`](/commands/docs/math_cbrt.md)、[`math exp`](/commands/docs/math_exp.md)、[`math ln`](/commands/docs/math_ln.md) 和 [`math log`](/commands/docs/math_log.md) 即使输入是整数也返回浮点数。其他幂运算请用 `**` 运算符，例如 `2 ** 10`。

- `math sqrt` 对负数报错，而 `math cbrt` 接受负数：`-27 | math cbrt` 是 `-3.0`。
- `math exp` 计算 e 的输入次幂。结果大到浮点无法容纳时是 `inf`，所以 `710 | math exp` 是 `inf`。
- `math ln` 是自然对数，`math log` 以参数作为底数。两者都要求输入大于 0。底数必须是大于 0、有限且不等于 1 的数。

```nu
[1 10 100] | math log 10 | to nuon
# => [0.0, 1.0, 2.0]
0 | math ln
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 0 | math ln
# =>    · ┬   ───┬───
# =>    · │      ╰── 'ln' undefined for values outside the open interval (0, Inf).
# =>    · ╰── value originates from here
# =>    ╰────
10 | math log 1
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:6]
# =>  1 │ 10 | math log 1
# =>    ·      ────┬─── ┬
# =>    ·          │    ╰── value originates from here
# =>    ·          ╰── Base has to be a finite number greater than 0 and not equal to 1
# =>    ╰────
```

执行 `use std/math` 后，常量 e 是 `$math.E`。它和其他常量见 [`std/math`](/book/standard_library/math.md)。

### 三角函数和双曲函数

| 命令                                                                                                                                                                                 | 输入           | 说明                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- | -------------------------------------------------- |
| [`math sin`](/commands/docs/math_sin.md)、[`math cos`](/commands/docs/math_cos.md)、[`math tan`](/commands/docs/math_tan.md)                                                         | 任意数字，弧度 | `--degrees`（`-d`）把输入按角度解读                |
| [`math arcsin`](/commands/docs/math_arcsin.md)、[`math arccos`](/commands/docs/math_arccos.md)                                                                                       | -1 到 1        | `--degrees`（`-d`）返回角度                        |
| [`math arctan`](/commands/docs/math_arctan.md)                                                                                                                                       | 任意数字       | `--degrees`（`-d`）返回角度                        |
| [`math sinh`](/commands/docs/math_sinh.md)、[`math cosh`](/commands/docs/math_cosh.md)、[`math tanh`](/commands/docs/math_tanh.md)、[`math arcsinh`](/commands/docs/math_arcsinh.md) | 任意数字       | 输入很大时 `math cosh` 和 `math sinh` 溢出为 `inf` |
| [`math arccosh`](/commands/docs/math_arccosh.md)                                                                                                                                     | 1 及以上       |                                                    |
| [`math arctanh`](/commands/docs/math_arctanh.md)                                                                                                                                     | -1 到 1        | `1` 和 `-1` 给出 `inf` 和 `-inf`                   |

这些命令只接受数字或数字列表，不接受范围、记录或列名。输入超出表中范围会报错。

```nu
[0 30 90] | math sin --degrees | to nuon
# => [0.0, 0.49999999999999994, 1.0]
1 | math arctan --degrees
# => 45.0
2 | math arcsin
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 2 | math arcsin
# =>    · ┬   ─────┬─────
# =>    · │        ╰── 'arcsin' undefined for values outside the closed interval [-1, 1].
# =>    · ╰── value originates from here
# =>    ╰────
```

浮点数无法精确表示 π，因此本应为 0 的结果会变成一个极小的数。同样，`90 | math tan --degrees` 是 `16331239353195370.0`，而不是报错或 `inf`。比较之前请先用 `math round --precision` 对结果舍入：

```nu
use std/math
$math.PI | math sin
# => 0.00000000000000012246467991473532
```

## 随机值

每个 [`random`](/commands/docs/random.md) 子命令返回一个新值。它们都不读取管道输入，所以要在 [`each`](/commands/docs/each.md) 里调用才能获得多个值。生成器由操作系统播种，没有任何命令或标志可以设置种子，因此结果无法在多次运行之间复现。单独使用 `random` 只会打印其子命令。

另外三个命令也会产生随机结果：

- [`shuffle`](/commands/docs/shuffle.md) 以随机顺序返回列表的元素。
- [`std/random`](/book/standard_library/random.md) 模块中的 `random dice` 用于掷骰子。
- [`std-rfc/random`](/book/standard_library/std_rfc.md#std-rfc-random) 模块中的 `random choice` 从列表中随机挑选元素。

用 `use std/random` 和 `use std-rfc/random` 导入（不带 `*`）时，这两个模块命令都保留自己的 `random` 前缀，与内置命令并列。

### `random int` 和 `random float`

[`random int`](/commands/docs/random_int.md) 和 [`random float`](/commands/docs/random_float.md) 接受一个可选的范围。用 `..` 书写的范围可以返回任一端点，用 `..<` 书写的范围则不含终点：

```nu
1..1000 | each { random int 1..3 } | uniq | sort | to nuon
# => [1, 2, 3]
1..1000 | each { random int 1..<3 } | uniq | sort | to nuon
# => [1, 2]
```

- 不带范围时，`random int` 返回 0 到最大整数之间的整数，`random float` 返回 0 到但不含 1 的浮点数。
- 没有终点的范围会一直到最大整数或最大浮点数；没有起点的范围（如 `..10`）从 0 开始。
- 倒数的范围（如 `5..1`）是 `invalid_range` 错误。
- `random int` 拒绝像 `1.0..2.0` 这样的浮点范围，报 "float range" 错误。`random float` 接受整数范围。

以负数开头的范围要放在括号里，否则 Nushell 会把它当作标志：

```nu
random int -5..5
# => Error: nu::parser::unknown_flag
# =>
# =>   × The `random int` command doesn't have flag `-5`.
# =>    ╭─[repl_entry #1:1:13]
# =>  1 │ random int -5..5
# =>    ·             ┬
# =>    ·             ╰── unknown flag
# =>    ╰────
# =>   help: Use `--help` to see available flags
random int (-5..5) | describe
# => int
```

### `random bool`

[`random bool`](/commands/docs/random_bool.md) 以相等概率返回 `true` 或 `false`。`--bias`（`-b`）设置 `true` 的概率，取值 0 到 1，因此 `--bias 0` 总是返回 `false`，`--bias 1` 总是返回 `true`。其他值会报错：

```nu
random bool --bias 1.5
# => Error: nu::shell::invalid_probability
# =>
# =>   × Invalid Probability.
# =>    ╭─[repl_entry #1:1:13]
# =>  1 │ random bool --bias 1.5
# =>    ·             ─────┬────
# =>    ·                  ╰── invalid probability: must be between 0 and 1
# =>    ╰────
```

### `random chars` 和 `random binary`

[`random chars`](/commands/docs/random_chars.md) 返回由 ASCII 字母和数字组成的字符串，默认 25 个字符，除非用 `--length`（`-l`）另行指定。[`random binary`](/commands/docs/random_binary.md) 返回随机字节，并以字节数作为参数。两种长度都可以是整数或文件大小，因此 `1kB` 表示 1000，`1KiB` 表示 1024：

```nu
random chars | str length
# => 25
random chars --length 1KiB | str length
# => 1024
random binary 16 | length
# => 16
```

两个命令都产生流，所以 `random binary 1GB | save noise.bin` 会分块写入字节，而不是把 1 GB 全部放在内存里。长度为 0 得到空字符串或空二进制值，负长度是 `invalid_value` 错误。

### `random pass`

[`random pass`](/commands/docs/random_pass.md) 用大写字母、小写字母、数字以及这些符号生成密码：``!@#$%^&*()_+-=[]{}|;':",.<>/?`~``。

- `--chars`（`-c`）设置长度，最多 128，默认 12。长度为 0 或超过 128 会报错。密码总是至少包含它所用每类字符中的一个，因此绝不会短于所用类别的数量。
- `--no-uppercase`（`-u`）、`--no-lowercase`（`-l`）、`--no-numbers`（`-n`）和 `--no-symbols`（`-s`）各排除一类字符。把四类全部排除会报错。

```nu
random pass | str length
# => 12
random pass -c 0
# => Error: nu::shell::error
# =>
# =>   × Password generation failed
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ random pass -c 0
# =>    · ─────┬─────
# =>    ·      ╰── Password length must be greater than 0
# =>    ╰────
```

### `random uuid`

[`random uuid`](/commands/docs/random_uuid.md) 以字符串形式返回 UUID。`--version`（`-v`）选择生成方式：

| 版本      | 生成依据                                                             | 必需标志                                    |
| --------- | -------------------------------------------------------------------- | ------------------------------------------- |
| 4（默认） | 随机位                                                               | 无                                          |
| 7         | 当前时间（毫秒），再接随机位，因此排序后会按生成顺序排列，精确到毫秒 | 无                                          |
| 1         | 当前时间和一个 MAC 地址                                              | `--mac`（`-m`），格式为 `XX:XX:XX:XX:XX:XX` |
| 3 和 5    | 命名空间与名称的哈希（3 用 MD5，5 用 SHA-1）                         | `--namespace`（`-n`）和 `--name`（`-s`）    |

版本 3 和 5 并不随机。相同的命名空间和名称总是给出相同的 UUID，这使它们适合作为稳定 ID。命名空间可以是 `dns`、`url`、`oid` 或 `x500`（大小写不限），也可以是自定义 UUID：

```nu
random uuid -v 5 -n dns -s nushell.sh
# => 5f919cf0-bcef-592a-bfac-35635e121876
```

缺少必需标志会报 `missing_parameter` 错误。版本不使用的标志（例如版本 4 配 `--name`）会报 `incompatible_parameters` 错误。版本 2 和 6 不受支持。
