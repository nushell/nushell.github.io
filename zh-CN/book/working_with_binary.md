# 处理二进制数据

图像、归档文件、校验和以及某些程序输出都是原始字节而非文本。Nushell 用 `binary` 类型保存字节。[`bytes`](/commands/docs/bytes.md) 命令搜索和编辑字节，[`bits`](/commands/docs/bits.md) 命令做按位运算，[`hash`](/commands/docs/hash.md) 命令计算校验和。字面量语法、[`into binary`](/commands/docs/into_binary.md) 为每种类型产生的字节，以及接受二进制值的运算符，都在[语言指南的二进制条目](/lang-guide/chapters/types/basic_types/binary.md)中。

## 获取二进制数据

二进制字面量以十六进制、八进制或二进制数字列出字节，例如 `0x[89 50 4e 47]`。详情见[二进制字面量](/lang-guide/chapters/types/basic_types/binary.md#additional-language-notes)。

### 文件与外部命令

[`open`](/commands/docs/open.md) 会把扩展名不匹配任何 `from` 命令的文件读作原始字节，而 `open --raw` 对任何文件都这样做。参见[以原始模式打开](./loading_data.md#以原始模式打开)。外部命令的输出也以同样方式到达。无论哪种，管道中承载的都是字节流，还不是值。当 Nushell 收集这个流时，若字节是有效 UTF-8 就变成字符串，否则变成二进制值。在下面的示例中，`notes.txt` 保存着 `hello` 和一个换行共 6 个字节，`logo.png` 是一张 PNG 图像：

```nu
[(open --raw notes.txt | collect | describe) (open --raw logo.png | collect | describe)] | to nuon
# => [string, binary]
```

所以文本文件收集为字符串，而下面那些只接受二进制的命令会拒绝它。在它们前面加上 `into binary`。无论字节是什么，它都会把流标记为二进制：

```nu
open --raw notes.txt | bytes length
# => Error: nu::shell::only_supports_this_input_type
# =>
# =>   × Input type not supported.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ open --raw notes.txt | bytes length
# =>    · ──┬─                   ──────┬─────
# =>    ·   │                          ╰── only binary input data is supported
# =>    ·   ╰── input type: string
# =>    ╰────
open --raw notes.txt | into binary | bytes length
# => 6
^printf hi | into binary | to nuon
# => 0x[6869]
```

[`complete`](/commands/docs/complete.md) 对外部命令的输出遵循同样的规则。输出是有效 UTF-8 时其 `stdout` 字段是字符串，不是时则是二进制，如[使用 `complete` 命令](./stdout_stderr_exit_codes.md#使用-complete-命令)所述。

### 转换其他值

`into binary` 也会转换值。字符串变成它的 UTF-8 字节。整数、浮点数、布尔值、时长和文件大小变成 8 字节的数字，[字节布局](/lang-guide/chapters/types/basic_types/binary.md#converting-with-into-binary)取决于 `--endian` 和 `--compact`。要得到另一种字符编码下字符串的字节，请使用 [`encode`](/commands/docs/encode.md)。以文本形式（十六进制或 base64）写出的二进制数据，可以用 [`decode hex`](/commands/docs/decode_hex.md) 或 [`decode base64`](/commands/docs/decode_base64.md) 读回：

```nu
"é" | into binary | to nuon
# => 0x[C3A9]
"é" | encode windows-1252 | to nuon
# => 0x[E9]
"4869" | decode hex | to nuon
# => 0x[4869]
```

[`bytes build`](/commands/docs/bytes_build.md) 从字节数字和其他二进制值组装出一个值。参见[构建与拼接](#构建与拼接)。

## 二进制值的显示形式

单独的二进制值以十六进制视图打印。第一行给出长度。之后的每一行包含其第一个字节的偏移量、最多十六个字节的十六进制表示，以及这些字节对应的字符：

```nu
0x[48 69 00 0a ff]
# => Length: 5 (0x5) bytes | null_char printable whitespace ascii_other non_ascii
# => 00000000:   48 69 00 0a  ff                                      Hi0_×
```

在字符列中，可打印的 ASCII 字节显示其本身，`0` 是空字节，`_` 是除空格外的 ASCII 空白，`•` 是任何其他 ASCII 控制字节，`×` 是大于 `0x7f` 的字节。开启颜色时，长度后面的这些词构成图例，每个都以该类字节所用的颜色绘制。[`color_config`](./coloring_and_theming.md#颜色配置) 中的 `binary_*` 键设置这些颜色。[`explore`](./explore.md#查看二进制数据) 以可滚动的十六进制视图展示二进制数据。

在表格或记录内部，二进制值显示为字节数字的列表，例如 `0x[01 02]` 显示为 `[1, 2]`。本页的示例都以 [`to nuon`](/commands/docs/to_nuon.md) 结尾，它把二进制写成 `0x[...]` 字面量。

## 二进制数据上的列表命令

有几个作用于列表的命令也能一次一个字节地作用于二进制数据。[`first`](/commands/docs/first.md)、[`last`](/commands/docs/last.md)、[`skip`](/commands/docs/skip.md) 和 [`take`](/commands/docs/take.md) 返回二进制，[`chunks`](/commands/docs/chunks.md) 返回二进制碎片的列表，[`length`](/commands/docs/length.md) 统计字节数，`++` 运算符连接两个二进制值。不带数量参数的 `first` 和 `last` 把该字节作为 int 返回：

```nu
0x[01 02 03 04 05] | skip 1 | first 2 | to nuon
# => 0x[0203]
0x[01 02 03] | first
# => 1
```

更多信息参见[计数与二进制数据](/lang-guide/chapters/filters/selecting_data.md#counts-and-binary-data)。

## `bytes` 命令

除 `bytes build` 和 [`bytes collect`](/commands/docs/bytes_collect.md) 外，`bytes` 命令都以二进制值作为输入。其中除 [`bytes split`](/commands/docs/bytes_split.md) 外的所有命令也接受记录或表格。在命令自身的参数之后命名列，只有那些列会改变。不带列名时，记录或表格是错误，被命名列中包含非二进制内容也是错误：

```nu
[[name data]; [x 0x[0102]] [y 0x[03]]] | bytes length data
# => ╭───┬──────┬──────╮
# => │ # │ name │ data │
# => ├───┼──────┼──────┤
# => │ 0 │ x    │    2 │
# => │ 1 │ y    │    1 │
# => ╰───┴──────┴──────╯
```

[`bytes add`](/commands/docs/bytes_add.md)、[`bytes at`](/commands/docs/bytes_at.md) 和 [`bytes length`](/commands/docs/bytes_length.md) 还接受二进制值的列表并对每一项生效，所以空列表给出空列表。没有任何内容通过管道输入时，除 `bytes build` 外的每个 `bytes` 命令都会以"Pipeline empty"错误失败，`null` 输入也会被拒绝。模式和要插入的数据必须是二进制。字符串参数是错误（"expected binary"），所以文本模式请写 `("abc" | into binary)`。`bytes split` 是唯一的例外，它也接受字符串分隔符。

### 流

`bytes at`、[`bytes starts-with`](/commands/docs/bytes_starts-with.md)、[`bytes ends-with`](/commands/docs/bytes_ends-with.md) 和 `bytes split` 会在字节流到达时读取它，因此它们可以直接接受文本文件或外部命令的输出而无需 `into binary`。`bytes starts-with` 在读取到与模式一样多的字节后就停止，这使它成为检查文件签名的廉价方式，即使对大文件也是如此：

```nu
open --raw logo.png | bytes starts-with 0x[89 50 4e 47]
# => true
```

`bytes ends-with` 会读取整个流，但只在内存中保留最后的字节。其他接受输入的 `bytes` 命令会先把流收集为单个值，这就是为什么文本在传给它们之前需要 `into binary`。

### 构建与拼接

`bytes build` 不接受输入。它的参数是二进制值和 0 到 255 的 int，每个 int 是一个字节。用 `...` 展开列表。不带参数时结果是 `0x[]`。字符串或其他类型是错误，超出该范围的 int 也是。像 `-1` 这样的负数会被读作标志：

```nu
bytes build 0x[01] 2 ...[3 4] | to nuon
# => 0x[01020304]
bytes build 256
# => Error: nu::shell::incorrect_value
# =>
# =>   × Incorrect value.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ bytes build 256
# =>    · ─────┬───── ─┬─
# =>    ·      │       ╰── 256 is out of range for byte
# =>    ·      ╰── encountered here
# =>    ╰────
```

`bytes collect` 把二进制值的列表拼接成一个，可在它们之间放置可选的二进制分隔符。结果是字节流，空列表给出 `0x[]`。每一项都必须是二进制：

```nu
[0x[01] 0x[02 03]] | bytes collect 0x[00] | to nuon
# => 0x[01000203]
1..3 | each { into binary --compact } | bytes collect | to nuon
# => 0x[010203]
```

### 长度与切片

`bytes length` 返回字节数，并且可以在 `const` 表达式中运行。对于单个值，它给出与 `length` 相同的答案，但它也作用于列表的每一项和命名的列。

`bytes at` 接受 int 范围。索引从 0 开始，`a..b` 包含字节 `b`，`a..<b` 则在它之前停止。负索引从末尾往回数，负的起点需要括号：`(-2)..`。超出末尾的范围停在最后一个字节，起点超出末尾或终点早于起点的范围给出 `0x[]`。浮点范围是错误：

```nu
let data = 0x[10 20 30 40 50]
[($data | bytes at 1..3) ($data | bytes at 1..<3) ($data | bytes at (-2)..) ($data | bytes at 3..10) ($data | bytes at 7..9)] | to nuon
# => [0x[203040], 0x[2030], 0x[4050], 0x[4050], 0x[]]
```

在字节流上，`bytes at` 只读取到范围终点。流的长度事先未知，所以负索引在那里会失败。请先收集流：

```nu
^printf hello | bytes at (-2)..
# => Error: nu::shell::relative_range_on_infinite_stream
# =>
# =>   × Relative range values cannot be used with streams that don't have a known
# =>   │ length
# =>    ╭─[repl_entry #1:1:25]
# =>  1 │ ^printf hello | bytes at (-2)..
# =>    ·                         ───┬───
# =>    ·                            ╰── Relative range values cannot be used with streams that don't have a known length
# =>    ╰────
^printf hello | collect | into binary | bytes at (-2).. | to nuon
# => 0x[6C6F]
```

`bytes at` 和 [`bytes remove`](/commands/docs/bytes_remove.md) 会清除[元数据](./metadata.md)中的 `content_type`，因为 PNG 文件的切片并不是 PNG 文件。

### 搜索

[`bytes index-of`](/commands/docs/bytes_index-of.md) 返回第一个匹配开始的索引，没有匹配时返回 `-1`。`--end`（`-e`）改为返回最后一个匹配的起点。`--all`（`-a`）返回所有匹配的列表，没有匹配时返回空列表，所以结果类型取决于标志。`--all` 找到的匹配不会重叠，因为搜索在每次匹配之后继续。它从开头运行，使用 `--end` 时从末尾运行，后者也会把索引从后往前列出。当匹配可能重叠时，两个方向可能找到不同的结果：

```nu
0x[01 02 03 02] | bytes index-of --end 0x[02]
# => 3
0x[aa aa aa] | bytes index-of --all 0x[aa aa] | to nuon
# => [0]
0x[aa aa aa] | bytes index-of --all --end 0x[aa aa] | to nuon
# => [1]
```

`bytes starts-with` 和 `bytes ends-with` 返回布尔值。空模式匹配任何内容，比输入长的模式永不匹配。它们接受单个值、记录、表格或流，但不接受列表。空模式对 `bytes index-of`、`bytes remove` 和 [`bytes replace`](/commands/docs/bytes_replace.md) 是错误。

### 编辑

`bytes add` 默认把数据放在开头。`--end`（`-e`）把它放在末尾。`--index`（`-i`）把它插入到该索引处的字节之前，配合 `--end` 时索引从末尾往回数。超出长度的索引会把数据放在末尾，与 `--end` 组合时放在开头。负索引是错误：

```nu
0x[01 02 03] | bytes add 0x[ff] | to nuon
# => 0x[FF010203]
0x[01 02 03] | bytes add 0x[ff] --index 1 | to nuon
# => 0x[01FF0203]
0x[01 02 03] | bytes add 0x[ff] --end --index 1 | to nuon
# => 0x[0102FF03]
```

`bytes remove` 删除第一个匹配，`--end` 则改为删除最后一个。`--all` 从开头扫描并删除所有匹配，在 `--all` 上再加 `--end` 不会有任何变化。`bytes replace` 替换第一个匹配，或用 `--all` 替换所有匹配。替换内容可以是任意长度，包括 `0x[]`。当模式不存在时，两个命令都原样返回输入，不报错。

```nu
0x[10 aa 20 aa] | bytes remove --end 0x[aa] | to nuon
# => 0x[10AA20]
0x[10 aa 20 aa] | bytes replace --all 0x[aa] 0x[] | to nuon
# => 0x[1020]
```

[`bytes reverse`](/commands/docs/bytes_reverse.md) 反转字节顺序，所以 `0x[01 02 03]` 变成 `0x[030201]`。

### 拆分

`bytes split` 接受二进制输入或字节流，返回二进制值的列表。字符串值会被拒绝；文本请用 [`split row`](/commands/docs/split_row.md)。分隔符可以是二进制，也可以是代表其 UTF-8 字节的字符串。输入开头或结尾处的分隔符会在那里产生一个空碎片，空输入给出一个空碎片，空分隔符是错误：

```nu
0x[66 6f 6f 2c 62 61 72 2c] | bytes split "," | to nuon
# => [0x[666F6F], 0x[626172], 0x[]]
```

## `bits` 命令

`bits` 命令对一个 int、一个二进制值，或由它们组成的列表做按位运算。[`bit-and`、`bit-or`、`bit-xor`、`bit-shl` 和 `bit-shr` 运算符](./operators.md)对 int 做部分相同的运算。这些命令额外支持二进制输入、取反、旋转以及 64 位以外的字长。它们处理溢出的方式也不同：`1 bit-shl 63` 是 `-9223372036854775808`，而 `1 | bits shl 63` 是错误，如[移位](#移位)所述。

来自文件或外部命令的文本在到达 `bits` 命令之前需要 `into binary`，如[流](#流)所述。空列表给出空列表，而完全没有输入是"Pipeline empty"错误，`null` 会被拒绝。

### 与、或、异或

[`bits and`](/commands/docs/bits_and.md)、[`bits or`](/commands/docs/bits_or.md) 和 [`bits xor`](/commands/docs/bits_xor.md) 把输入与其参数结合。两者必须都是 int，或都是二进制：

```nu
[(0b1100 | bits and 0b1010) (0b1100 | bits or 0b1010) (0b1100 | bits xor 0b1010)] | to nuon
# => [8, 14, 6]
5 | bits and 0x[01]
# => Error: nu::shell::only_supports_this_input_type
# =>
# =>   × Input type not supported.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 5 | bits and 0x[01]
# =>    · ┬            ───┬──
# =>    · │               ╰── only input, and argument, to be both int or both binary input data is supported
# =>    · ╰── input type: int and binary
# =>    ╰────
```

int 按 64 位二进制补码数结合，所以 `-8 | bits and 0xff` 是 `248`。二进制值逐字节结合，结果长度等于较长的那个。较短的用零字节填充，`--endian`（`-e`）选择填充的一侧。`big` 在左侧填充，让末尾字节对齐；`little` 在右侧填充，让开头字节对齐。其他值是错误。默认值 `native` 是运行 Nushell 的机器的字节序。长度相同的值以及 int 都不依赖它，但长度不同时请传入 `--endian`：

```nu
0x[aa bb cc] | bits xor 0x[ff] --endian big | to nuon
# => 0x[AABB33]
0x[aa bb cc] | bits xor 0x[ff] --endian little | to nuon
# => 0x[55BBCC]
```

### 字长与符号

[`bits not`](/commands/docs/bits_not.md)、[`bits shl`](/commands/docs/bits_shl.md)、[`bits shr`](/commands/docs/bits_shr.md)、[`bits rol`](/commands/docs/bits_rol.md) 和 [`bits ror`](/commands/docs/bits_ror.md) 把 int 当作 1、2、4 或 8 字节的字。`--number-bytes`（`-n`）设置大小，其他大小是错误。不带它时，`bits shl` 和 `bits shr` 用 8 字节，而 `bits not`、`bits rol` 和 `bits ror` 用能容纳该数字的最小大小。对字来说太大的数字会先丢失高位：`300 | bits not -n 1` 作用于 `44`，即 `300`（`0x12c`）的低位字节。

除非 int 为负或你传入 `--signed`（`-s`），否则它被视为无符号。无符号结果是 0 到该字能容纳的最大值之间的数。有符号结果把字的最高位读作符号，此时自动大小是能容纳该数字的最小有符号大小：

```nu
3 | bits ror 1
# => 129
3 | bits ror 1 --number-bytes 2
# => 32769
3 | bits ror 1 --signed
# => -127
```

`--number-bytes` 和 `--signed` 对二进制输入没有影响。二进制值是一个与值本身等长的数字，其第一个字节是最高有效位。

### 取反

`bits not` 翻转每一位。对于无符号 int 和 1、2 或 4 字节的字，结果留在字内。对于负 int，或使用 `--signed` 时，结果是 64 位翻转（即取反减一），`--number-bytes` 被忽略。对于二进制数据，每个字节都被翻转：

```nu
[0 5 256] | bits not | to nuon
# => [255, 250, 65279]
[0 5 256] | bits not --number-bytes 2 | to nuon
# => [65535, 65530, 65279]
[0 5 -6] | bits not --signed | to nuon
# => [-1, -6, 5]
0x[0f f0] | bits not | to nuon
# => 0x[F00F]
```

### 移位

`bits shl` 把位向高端移动，`bits shr` 向低端移动。空出的位置用零填充，但对有符号数执行 `bits shr` 时会把符号位复制进去。对于 int，移位量必须小于字的位数，默认是 0 到 63。更大或为负的量是错误。

移过 1、2 或 4 字节字顶端的位会被丢弃。在无符号 8 字节字中，最高位被置位的结果放不进 Nushell 的有符号 int，因此是错误（"result out of range for int"）。使用 `--signed` 时，或对负数而言，移位会丢弃位而不报错，符号可能翻转：

```nu
200 | bits shl 1
# => 400
200 | bits shl 1 --number-bytes 1
# => 144
1 | bits shl 63
# => Error: nu::shell::error
# =>
# =>   × result out of range for int
# =>    ╭─[repl_entry #1:1:5]
# =>  1 │ 1 | bits shl 63
# =>    ·     ────┬───
# =>    ·         ╰── shifting left by 63 is out of range for the value 1
# =>    ╰────
# =>   help: Ensure the result fits in a 64-bit signed integer.
1 | bits shl 63 --signed
# => -9223372036854775808
240 | bits shr 2
# => 60
240 | bits shr 2 --number-bytes 1 --signed
# => -4
```

二进制值作为一个数字整体移位并保持长度。移位量最多可以是它位数那么长，按完整长度移位会给出全零字节：

```nu
0x[ab cd] | bits shl 4 | to nuon
# => 0x[BCD0]
0x[ab cd] | bits shr 4 | to nuon
# => 0x[0ABC]
```

### 旋转

`bits rol` 和 `bits ror` 分别向左和向右旋转，从一端移出的位会回到另一端。旋转量可以是字的位数，或二进制值的位数那么多。正好旋转那么多会返回输入，更大或为负的量是错误。在无符号 8 字节字中，最高位被置位的结果是错误（"result out of range for specified number"），与移位一样。使用 `--signed` 时它会回绕成负数：

```nu
0b0000_0011 | bits rol 7
# => 129
1 | bits ror 1 --number-bytes 8
# => Error: nu::shell::error
# =>
# =>   × result out of range for specified number
# =>    ╭─[repl_entry #1:1:5]
# =>  1 │ 1 | bits ror 1 --number-bytes 8
# =>    ·     ────┬───
# =>    ·         ╰── rotating right by 1 is out of range for the value 1
# =>    ╰────
0x[12 34] | bits rol 4 | to nuon
# => 0x[2341]
```

## 用 `hash` 做哈希

[`hash md5`](/commands/docs/hash_md5.md)、[`hash sha256`](/commands/docs/hash_sha256.md) 和 [`hash sha512`](/commands/docs/hash_sha512.md) 计算字符串或二进制值的摘要。MD5 的摘要是 16 字节，SHA-256 是 32，SHA-512 是 64，所以十六进制文本长 32、64 或 128 个字符。这些命令对字节做哈希。字符串按其 UTF-8 字节哈希，因此字符串与保存相同文本的文件会得到相同的摘要：

```nu
"abc" | hash md5
# => 900150983cd24fb0d6963f7d28e17f72
"abc" | into binary | hash md5
# => 900150983cd24fb0d6963f7d28e17f72
"é" | hash md5
# => 66ddcd97cfdeabb2f6fb8a999b4bc76f
"é" | encode windows-1252 | hash md5
# => 3406877694691ddd1dfb0aca54681407
```

每个字节都算数，包括末尾的换行，而大多数外部命令的输出都以换行结尾。直接通过管道送入 `hash` 时，换行会被哈希。用 `let` 赋值时，输出会丢失最后的换行，如[处理外部命令](./pipelines.md#与外部命令交互)所述：

```nu
^echo abc | hash md5
# => 0bee89b07a248e27c83fc3d5951213c1
let out = ^echo abc; $out | hash md5
# => 900150983cd24fb0d6963f7d28e17f72
```

要哈希文件，请用 `--raw` 打开它。不使用它时，`open` 会把 `data.json` 这样的文件解析成记录，而 `hash` 会拒绝记录。`hash` 在哈希之前会把整个流读入内存。

结果是小写十六进制字符串。`--binary`（`-b`）改为以二进制返回摘要，[`encode base64`](/commands/docs/encode_base64.md) 或 [`encode hex`](/commands/docs/encode_hex.md) 可以把它转成其他文本形式：

```nu
"abc" | hash sha256 --binary | encode base64
# => ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=
```

字符串列表或二进制值列表会给出摘要列表，混合两者的列表会被拒绝。空列表给出空列表，完全没有输入是"Pipeline empty"错误，`null` 会被拒绝。对于记录或表格，在命令之后命名要哈希的列。int 和其他类型会被拒绝，所以请先用 `into string` 或 `into binary` 转换：

```nu
{name: abc, size: 1} | hash md5 name | to nuon
# => {name: "900150983cd24fb0d6963f7d28e17f72", size: 1}
```
