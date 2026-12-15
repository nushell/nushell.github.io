# 数据格式

[加载数据](./loading_data.md) 列出了 Nushell 能读写的格式，并介绍了 [NUON](./loading_data.md#nuon) 以及 JSON、Markdown、KDL、TOML 和 YAML 的[特定格式说明](./loading_data.md#特定格式说明)。本页涵盖其余内容：CSV 和 TSV 的写入、`.env` 文件、MessagePack、电子表格、URL 查询字符串、XML、HTML、纯文本，以及把二进制数据转成文本再转回来的命令。

[[toc]]

## CSV 和 TSV

[`to csv`](/commands/docs/to_csv.md) 和 [`to tsv`](/commands/docs/to_tsv.md) 把表格或记录写成带分隔符的文本，先是一行表头，随后每行一条记录。[`save`](/commands/docs/save.md) 对 `.csv` 和 `.tsv` 文件会调用它们。[`from csv` 和 `from tsv` 的选项](./working_with_strings.md#from-csv-和-from-tsv-的选项)介绍了读取时的标志。

表头按列首次出现的顺序列出所有行中出现过的列。缺少某列的行对应字段为空：

```nu
[{name: a.txt, size: 10} {name: b.txt, owner: me}] | to csv
# => name,size,owner
# => a.txt,10,
# => b.txt,,me
```

`--columns` 挑选列及其顺序，若某个列名没有任何行拥有，则得到一列空值。`--noheaders`（`-n`）省略表头行：

```nu
[{name: a.txt, size: 10} {name: b.txt, owner: me}] | to csv --columns [owner name] --noheaders
# => ,a.txt
# => me,b.txt
```

`to csv` 会把含有分隔符、双引号或换行符的字段放进双引号，并把其中每个引号写成两个。[`from csv`](/commands/docs/from_csv.md) 能把这样的字段读回成一个值：

```nu
let row = [{file: 'notes, final.txt', title: 'The "best" one'}]
$row | to csv
# => file,title
# => "notes, final.txt","The ""best"" one"
$row | to csv | from csv
# => ╭───┬──────────────────┬────────────────╮
# => │ # │       file       │     title      │
# => ├───┼──────────────────┼────────────────┤
# => │ 0 │ notes, final.txt │ The "best" one │
# => ╰───┴──────────────────┴────────────────╯
```

输入必须是表格或记录。由普通值组成的列表会报错。当 Nushell 在管道运行前就知道输入类型时，会报 `Command does not support list<int> input`；在运行期才发现时则报 `Input type not supported`。先给这些值一个列名，例如 `[1 2 3] | wrap n | to csv`。

每个字段都必须保存简单值。`null` 会变成空字段，行内出现列表或记录则会报错：

```nu
[{name: a.txt, tags: [x y]}] | to csv
# => Error: nu::shell::cant_convert
# =>
# =>   × Can't convert to string.
# =>    ╭─[repl_entry #1:1:22]
# =>  1 │ [{name: a.txt, tags: [x y]}] | to csv
# =>    ·                      ──┬──
# =>    ·                        ╰── can't convert list<string> to string
# =>    ╰────
# =>   help: only simple values are supported for CSV output
[{name: a.txt, tags: [x y]}] | update tags { str join ";" } | to csv
# => name,tags
# => a.txt,x;y
```

`to csv` 按 Nushell 的显示方式写出时长、文件大小和日期，因此 `from csv` 会把它们读回成字符串。日期形如 `Tue, 2 Jan 2024 03:04:05 +0000 (2 years ago)`，遵循 `$env.config.datetime_format.normal`，文件大小则遵循 `$env.config.filesize` 设置。若文件要被其他程序读取，请自行转换这些列：日期用 [`format date`](/commands/docs/format_date.md)，纳秒和字节用 [`into int`](/commands/docs/into_int.md)：

```nu
[{name: a.txt, took: 90sec, size: 1kb}] | to csv
# => name,took,size
# => a.txt,1min 30sec,1.0 kB
[{name: a.txt, took: 90sec, size: 1kb}] | update took { into int } | update size { into int } | to csv
# => name,took,size
# => a.txt,90000000000,1000
```

`--separator`（`-s`）把 `to csv` 的分隔符设为一个 ASCII 字符。更长的字符串会报 `Expected a single separator char from --separator`，但 `'\t'` 例外，它表示制表符。`to tsv` 是制表符分隔的形式，没有 `--separator` 标志。

当输入是流时（例如 [`each`](/commands/docs/each.md) 的输出），`to csv` 在第一行到达时就写出表头。之后带有第一行没有的列的行无法塞进这个表头，于是输出以错误停止：

```nu
[{name: a.txt} {name: b.txt, owner: me}] | each { $in } | to csv
# => name
# => a.txt
# => Error: nu::shell::error
# =>
# =>   × streamed csv schema changed: new column 'owner' appeared after output
# =>   │ started
# =>    ╭─[repl_entry #1:1:59]
# =>  1 │ [{name: a.txt} {name: b.txt, owner: me}] | each { $in } | to csv
# =>    ·                                                           ───┬──
# =>    ·                                                              ╰── CSV output started with a specific set of columns, but a later row contains an unexpected column.
# =>    ╰────
# =>   help: use `to csv --columns [...]` or `collect` before `to csv`
```

用 `--columns` 列出各列，或在 `to csv` 之前加上 [`collect`](/commands/docs/collect.md)，让它先看到所有行。本身已是值的表格（如其他示例中的字面量）并不是流。

## dotenv

`.env` 文件由设置环境变量的 `KEY=value` 行组成。[`open`](/commands/docs/open.md) 会用 [`from dotenv`](/commands/docs/from_dotenv.md) 读取名为 `.env`、`.env.local` 或 `prod.env` 的文件，它返回一个记录，而 [`load-env`](/commands/docs/load-env.md) 把该记录放进环境：

```nu
open --raw .env
# => # database settings
# => export DB_HOST=localhost
# => DB_PORT=5432
# => DB_URL="postgres://${DB_HOST}:${DB_PORT}/app"
# => GREETING='Hello, $USER'
# => TIMEOUT=${NU_DOCS_TIMEOUT:-30}   # seconds
open .env
# => ╭──────────┬───────────────────────────────╮
# => │ DB_HOST  │ localhost                     │
# => │ DB_PORT  │ 5432                          │
# => │ DB_URL   │ postgres://localhost:5432/app │
# => │ GREETING │ Hello, $USER                  │
# => │ TIMEOUT  │ 30                            │
# => ╰──────────┴───────────────────────────────╯
open .env | load-env
$env.DB_URL
# => postgres://localhost:5432/app
```

`from dotenv` 按 shell sourcing 文件的方式读取，但绝不执行任何东西。一行可以以 `export` 开头；`#` 在行首或未加引号值中的空白之后开始注释。未加引号或双引号值里的 `${NAME}` 和 `$NAME` 会展开为文件中更早的键或环境变量。单引号，或双引号值里的 `\$`，会让 `$` 保持原样。未加引号的值没有转义，因此 `A=\$HOME` 会保留反斜杠，同时仍展开 `$HOME`。后面没有名字的 `$`，如 `$5` 或 `$(whoami)`，保持原样。带回退值的 `sh` 形式同样可用：`${NAME:-word}` 在 NAME 未设置或为空时给出 `word`，`${NAME-word}` 只在未设置时给出；`${NAME:+word}` 在 NAME 已设置且非空时给出 `word`，`${NAME+word}` 则在已设置（无论是否为空）时给出。键名忽略大小写，和 `$env` 一样，所以 `A=1` 之后的 `a=2` 会再次设置 `A`。[`from dotenv` 参考文档](/commands/docs/from_dotenv.md)有更多示例。

每个值都以字符串返回，`DB_PORT` 也不例外。需要时用 [`into int`](/commands/docs/into_int.md) 之类的命令转换，例如 `open .env | into int DB_PORT`。

若 `.env` 文件其实是 shell 脚本（如 autoenv 文件），会在第一个非赋值行报错：

```nu
"source venv/bin/activate" | from dotenv
# => Error: nu::shell::error
# =>
# =>   × Error while parsing .env text
# =>    ╭─[repl_entry #1:1:30]
# =>  1 │ "source venv/bin/activate" | from dotenv
# =>    ·                              ─────┬─────
# =>    ·                                   ╰── expected `=` after the variable name
# =>    ╰────
# =>   help: a .env file holds `KEY=value` lines; a shell script, such as an
# =>         autoenv `.env` file, isn't one
# =>
# => Error: nu::shell::outsidespan
# =>
# =>   × Error while parsing .env text
# =>    ╭────
# =>  1 │ source venv/bin/activate
# =>    · ───┬──
# =>    ·    ╰── expected `=` after the variable name
# =>    ╰────
```

未闭合的引号，以及闭合引号之后还有文本（如 `A="x" y`），同样会报错。

[`to dotenv`](/commands/docs/to_dotenv.md) 把记录写成 `.env` 文本，`save` 对保存到形如 `.env` 文件的记录会调用它。它按外部命令将其视为环境变量时所见的形式写出每个值，因此 `$env.ENV_CONVERSIONS` 中的任何 `to_string` 转换都会生效。数字、布尔值和日期变成其文本，`null` 变成空值，合法 UTF-8 的二进制数据变成该文本，`PATH` 则用路径分隔符连接（`:`，Windows 上是 `;`）。普通值不加引号直接写出，含空格或其他特殊字符的用单引号，含 `'` 或换行符的用带转义的双引号，这样 `from dotenv` 能读回相同的字符串：

```nu
{PORT: 8080, NAME: "my app", DEBUG: true, EMPTY: null, PATH: [/usr/bin /bin], NOTE: "it's two\nlines"} | to dotenv
# => PORT=8080
# => NAME='my app'
# => DEBUG=true
# => EMPTY=
# => PATH=/usr/bin:/bin
# => NOTE="it's two\nlines"
```

没有文本形式的值（如记录、时长、其他二进制数据，或除 `PATH` 之外任何名字下的列表）会失败：

```nu
{name: nu, tags: [a b]} | to dotenv
# => Error: nu::shell::error
# =>
# =>   × Can't write `tags` as .env text
# =>    ╭─[repl_entry #1:1:18]
# =>  1 │ {name: nu, tags: [a b]} | to dotenv
# =>    ·                  ──┬──
# =>    ·                    ╰── list has no text form
# =>    ╰────
# =>   help: select the variables to write, or convert this one to a string
```

键名必须以字母或 `_` 开头，且只能包含字母、数字、`_`、`.` 和 `-`。其他键名（如 `my key`）会以 `not a .env variable name` 错误失败。

## MessagePack

[MessagePack](https://msgpack.org/) 是一种与 JSON 结构相同、但占用字节更少的二进制格式。[`to msgpack`](/commands/docs/to_msgpack.md) 返回二进制数据，[`from msgpack`](/commands/docs/from_msgpack.md) 读取二进制数据或字节流，例如 `open --raw`。`open` 和 `save` 对 `.msgpack` 文件会调用它们：

```nu
[[name size]; [a.txt 10] [b.txt 20]] | save data.msgpack
open data.msgpack
# => ╭───┬───────┬──────╮
# => │ # │ name  │ size │
# => ├───┼───────┼──────┤
# => │ 0 │ a.txt │   10 │
# => │ 1 │ b.txt │   20 │
# => ╰───┴───────┴──────╯
```

给 `save` 的是数据本身，而不是 `to msgpack` 的输出。`save` 也会转换二进制数据，所以 `to msgpack | save data.msgpack` 会把数据编码两次，`open` 返回的是内层的 MessagePack 二进制数据。如果你已经转换过，就用 `save --raw`。

MessagePack 有对应类型的值会以相同类型读回：字符串、数字、布尔值、`null`、二进制数据、列表和记录。日期用 MessagePack 的 timestamp 扩展写出，并以 UTC 读回。`to msgpack` 会把其他 Nushell 类型写成更简单的形式，而 `from msgpack` 不会把它们还原：

| Nushell 值 | 写为                                      | 读回为 |
| ---------- | ----------------------------------------- | ------ |
| duration   | 纳秒整数                                  | int    |
| filesize   | 字节整数                                  | int    |
| range      | 其各值组成的数组                          | list   |
| cell path  | 其各成员组成的数组                        | list   |
| glob       | 字符串                                    | string |
| closure    | 报错，或用 `--serialize` 写为其源码字符串 | string |

```nu
{name: nu, when: 2024-01-02T03:04:05Z, took: 90sec, size: 1kb, data: 0x[ff 00], path: $.a.0} | to msgpack | from msgpack | to nuon
# => {name: nu, when: 2024-01-02T03:04:05+00:00, took: 90000000000, size: 1000, data: 0x[FF00], path: [a, 0]}
```

`from msgpack` 只读一个值，并要求数据到此结束。要读取依次写出的多个值，用 `--objects`，它把它们作为列表返回：

```nu
[1 2] | to msgpack | bytes add --end ([3] | to msgpack) | from msgpack --objects | to nuon
# => [[1, 2], [3]]
```

不加 `--objects` 时，同样的输入会以 `Additional data after end of MessagePack object` 失败。其他坏输入会报这些错误：

| 输入                      | 错误                                                         |
| ------------------------- | ------------------------------------------------------------ |
| 被截断的数据              | `Error while reading MessagePack data`                       |
| 键不是字符串的 map        | `Invalid non-string value in MessagePack map`                |
| timestamp 之外的扩展类型  | `Unknown MessagePack extension`                              |
| 超过最大 int 的无符号整数 | `MessagePack integer too big for Nushell`                    |
| 超出日期范围的 timestamp  | `Invalid MessagePack timestamp`                              |
| 不是合法 UTF-8 的字符串   | `Non-UTF8 string`                                            |
| 保留的类型字节            | `Invalid marker while reading MessagePack data`              |
| 嵌套超过 50 层的数据      | `MessagePack data is nested too deeply`，`to msgpack` 也会报 |

### 压缩的 MessagePack（msgpackz）

[`to msgpackz`](/commands/docs/to_msgpackz.md) 和 [`from msgpackz`](/commands/docs/from_msgpackz.md) 是用 [Brotli](https://github.com/google/brotli) 压缩的同一种格式。Nushell 以这种方式存放其插件注册表，即 `$nu.plugin-path` 指向的文件，因此 `open $nu.plugin-path` 能看到 `plugin add` 记录了什么：

```nu
open $nu.plugin-path | columns
# => ╭───┬─────────────────╮
# => │ 0 │ nushell_version │
# => │ 1 │ plugins         │
# => ╰───┴─────────────────╯
```

`--quality`（`-q`）是 Brotli 的压缩级别，取值 0 到 11，默认 3。`--window-size`（`-w`）是压缩窗口以 2 为底的对数，取值 10 到 24，默认 20。超出这些范围的值按最近端点处理，负数会以 `can't convert int to u32` 失败。更高的质量不一定给出更小的输出，若在意体积可用 [`bytes length`](/commands/docs/bytes_length.md) 测量：

```nu
let rows = 1..1000 | each {|n| {n: $n, s: hello} }
$rows | to msgpack | bytes length
# => 13621
$rows | to msgpackz | bytes length
# => 1016
```

`--serialize` 和 `--objects` 的用法与 `msgpack` 一致。用 `from msgpackz` 读取普通 MessagePack 会以 `Error while reading MessagePack data` 失败，并带上 `Invalid Data` 标签。

## 电子表格

[`from xlsx`](/commands/docs/from_xlsx.md) 读取 Excel 工作簿，[`from ods`](/commands/docs/from_ods.md) 读取 OpenDocument 电子表格（如 LibreOffice 生成的）。两者都接受二进制数据，返回一个记录，每张工作表对应一个表格，因此 `open` 一个 `.xlsx` 或 `.ods` 文件可以按名字给出各工作表。Nushell 不能写这两种格式；请把表格另存为 CSV。

```nu
open sales.xlsx | columns
# => ╭───┬───────────────╮
# => │ 0 │ Instructions  │
# => │ 1 │ SalesOrders   │
# => │ 2 │ SampleNumbers │
# => │ 3 │ MyLinks       │
# => ╰───┴───────────────╯
open sales.xlsx | get SalesOrders | first 2 | select Region Rep Units Total
# => ╭───┬─────────┬────────┬───────┬────────╮
# => │ # │ Region  │  Rep   │ Units │ Total  │
# => ├───┼─────────┼────────┼───────┼────────┤
# => │ 0 │ East    │ Jones  │ 95.00 │ 189.05 │
# => │ 1 │ Central │ Kivell │ 50.00 │ 999.50 │
# => ╰───┴─────────┴────────┴───────┴────────╯
```

标志加在 `from` 命令上，所以要用 `open --raw` 读取文件才能使用它们。`--sheets`（`-s`）接受工作表名字的列表，只读这些表。名字区分大小写，工作簿中没有的名字会被跳过而不报错，所以拼错只会得到一个空记录。

电子表格大多把数字存成浮点数，因此上面 `Units` 这样的计数是 `95.0`。`--prefer-integers`（`-i`）把每个没有小数部分的浮点数转成 int，其他保持不变：

```nu
open --raw sales.xlsx | from xlsx --sheets [SalesOrders] --prefer-integers | get SalesOrders | first 2 | select Region Rep Units Total
# => ╭───┬─────────┬────────┬───────┬────────╮
# => │ # │ Region  │  Rep   │ Units │ Total  │
# => ├───┼─────────┼────────┼───────┼────────┤
# => │ 0 │ East    │ Jones  │    95 │ 189.05 │
# => │ 1 │ Central │ Kivell │    50 │ 999.50 │
# => ╰───┴─────────┴────────┴───────┴────────╯
```

单元格会变成字符串、int、浮点数和布尔值。日期或日期时间单元格变成日期。电子表格不存储时区，所以日期会带上你本地时区的 UTC 偏移量。时长单元格变成时长。空单元格和保存着 `#DIV/0!` 之类错误的单元格变成 `null`。

第一个非空的行提供列名，空的表头单元格按其位置命名，如 `column1`。`--noheaders`（`-n`）保留该行作为数据，并把每列命名为 `column0`、`column1` 等。`--first-row`（`-f`）从 0 开始计数的行号处开始读取，适合工作表上方有标题的情况：

```nu
open people.xlsx | get Sheet1
# => ╭───┬─────────┬─────────┬─────────┬─────────╮
# => │ # │ header0 │ column1 │ header2 │ column3 │
# => ├───┼─────────┼─────────┼─────────┼─────────┤
# => │ 0 │ r1c0    │ r1c1    │ r1c2    │ r1c3    │
# => │ 1 │ r2c0    │ r2c1    │ r2c2    │ r2c3    │
# => ╰───┴─────────┴─────────┴─────────┴─────────╯
open --raw people.xlsx | from xlsx --first-row 1 | get Sheet1
# => ╭───┬──────┬──────┬──────┬──────╮
# => │ # │ r1c0 │ r1c1 │ r1c2 │ r1c3 │
# => ├───┼──────┼──────┼──────┼──────┤
# => │ 0 │ r2c0 │ r2c1 │ r2c2 │ r2c3 │
# => ╰───┴──────┴──────┴──────┴──────╯
```

不是相应类型工作簿的数据（例如把 `.ods` 文件交给 `from xlsx`）会报 `Could not load XLSX file`（或 `Could not load ODS file`）。

## URL 查询字符串

[`from url`](/commands/docs/from_url.md) 把 URL 的查询部分——由 `&` 连接的 `key=value` 对——解析成记录。它会解码 `+` 和 `%` 转义，每个值都是字符串：

```nu
"q=hello+world&lang=nu&page=2&empty=" | from url
# => ╭───────┬─────────────╮
# => │ q     │ hello world │
# => │ lang  │ nu          │
# => │ page  │ 2           │
# => │ empty │             │
# => ╰───────┴─────────────╯
```

它只接受查询部分。若给整个 URL，它会把第一个 `=` 之前的全部内容当作第一个键，本例中即 `https://example.com/search?q`。请先用 [`url parse`](/commands/docs/url_parse.md) 取出查询部分：

```nu
"https://example.com/search?q=nu&page=2" | url parse | get query | from url
# => ╭──────┬────╮
# => │ q    │ nu │
# => │ page │ 2  │
# => ╰──────┴────╯
```

当某个键可能出现多次时（如 `tag=a&tag=b`），用 [`url split-query`](/commands/docs/url_split-query.md)。它返回 `key` 和 `value` 两列组成的表格，从而保留每个值：

```nu
"tag=a&tag=b" | url split-query
# => ╭───┬─────┬───────╮
# => │ # │ key │ value │
# => ├───┼─────┼───────┤
# => │ 0 │ tag │ a     │
# => │ 1 │ tag │ b     │
# => ╰───┴─────┴───────╯
```

没有 `to url`。[`url build-query`](/commands/docs/url_build-query.md) 做反向操作，因此 `{q: "hello world", lang: nu} | url build-query` 返回 `q=hello+world&lang=nu`。HTTP cookbook 中的[查询字符串](/cookbook/http.md#query-strings)一节介绍了这两个命令。

## XML

[`from xml`](/commands/docs/from_xml.md) 把 XML 文档转成嵌套的记录，每个元素一个，包含三个字段：

- `tag` 是元素名。
- `attributes` 是属性值的记录，全部为字符串。
- `content` 是元素所含内容的表格，形式相同。文本是 `tag` 和 `attributes` 为 `null`、`content` 为该文本的行。

以下面这个文件为例：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!-- generated nightly -->
<menu xmlns:m="https://example.com/menu">
  <!-- prices in euros -->
  <item id="1" m:price="9.50">Fish &amp; chips</item>
  <item id="2" m:price="2.00"><![CDATA[Tea <hot>]]></item>
</menu>
```

```nu
open menu.xml
# => ╭────────────┬───────────────────╮
# => │ tag        │ menu              │
# => │ attributes │ {record 0 fields} │
# => │ content    │ [table 2 rows]    │
# => ╰────────────┴───────────────────╯
open menu.xml | get content | each {|item| {id: $item.attributes.id, price: ($item.attributes.price | into float), name: $item.content.0.content} }
# => ╭───┬────┬───────┬──────────────╮
# => │ # │ id │ price │     name     │
# => ├───┼────┼───────┼──────────────┤
# => │ 0 │ 1  │  9.50 │ Fish & chips │
# => │ 1 │ 2  │  2.00 │ Tea <hot>    │
# => ╰───┴────┴───────┴──────────────╯
```

这个例子展示了 `from xml` 保留和丢弃的内容：

- 结果是根元素。XML 声明和根元素之外的其他内容（如第一个注释）会被丢弃。
- 元素和属性名中的命名空间前缀会被去掉，所以 `m:price` 变成 `price`，`xmlns` 声明也不会出现在 `attributes` 中。
- `&amp;` 之类的实体会被解码，CDATA 段变成普通文本。
- 文本会被去除首尾空白，仅含空白的文本（如元素之间的换行）会被丢弃。
- 根元素内的注释和处理指令默认被丢弃，除非你要求保留。`--keep-comments` 把每个注释作为 `tag` 为 `!` 的行加入，`--keep-pi` 把每个处理指令作为 `tag` 为 `?` 加其目标的行加入，例如 `<?render fast?>` 得到 `?render`。

`from xml` 拒绝任何含 `<!DOCTYPE ...>` 的文档，即使像 `<!DOCTYPE html>` 这样不带声明的也一样，因为展开 DTD 的实体可能耗费指数级的时间和内存。仅对你信任的文件使用 `--allow-dtd`：

```nu
'<!DOCTYPE note [<!ENTITY who "Nu">]><note>Hi &who;</note>' | from xml
# => Error: nu::shell::error
# =>
# =>   × Failed to parse XML
# =>    ╭─[repl_entry #1:1:63]
# =>  1 │ '<!DOCTYPE note [<!ENTITY who "Nu">]><note>Hi &who;</note>' | from xml
# =>    ·                                                               ────┬───
# =>    ·                                                                   ╰─┤ XML document with DTD detected.
# =>    ·                                                                     │ DTDs are disabled by default to prevent denial-of-service attacks (use `from xml --allow-dtd` to bypass this functionality)
# =>    ╰────
'<!DOCTYPE note [<!ENTITY who "Nu">]><note>Hi &who;</note>' | from xml --allow-dtd | to nuon
# => {tag: note, attributes: {}, content: [[tag, attributes, content]; [null, null, "Hi Nu"]]}
```

其他畸形 XML 会以 `Failed to parse XML` 失败，并给出问题描述，例如 `<a><b></a>` 报 `Unexpected close tag a, expected b`。

[`to xml`](/commands/docs/to_xml.md) 接受同样形式的记录，并写成一行。值为 `null`、空记录或空列表的字段可以省略，文本也可以直接写成一个普通字符串而不是记录。`--indent`（`-i`）让每个元素独占一行，按指定空格数缩进，负数会以 `use a positive value` 失败：

```nu
let books = [[title year]; [Dune 1965] [Vendredi 1967]]
{tag: library, content: ($books | each {|b| {tag: book, attributes: {year: ($b.year | into string)}, content: [$b.title]} })} | to xml --indent 2
# => <library>
# =>   <book year="1965">Dune</book>
# =>   <book year="1967">Vendredi</book>
# => </library>
```

属性值和文本都必须是字符串，所以上面的例子转换了 `year`。其他类型会以 `Can't convert to XML` 失败，并带一条说明期望值的 help 行：

```nu
{tag: book, attributes: {year: 1965}} | to xml
# => Error: nu::shell::cant_convert
# =>
# =>   × Can't convert to XML.
# =>    ╭─[repl_entry #1:1:32]
# =>  1 │ {tag: book, attributes: {year: 1965}} | to xml
# =>    ·                                ──┬─
# =>    ·                                  ╰── can't convert int to XML
# =>    ╰────
# =>   help: Attribute value expected to be a string
```

输入是一个记录，即根元素。列表会失败，含 `tag`、`attributes`、`content` 之外字段的记录也会失败，根是文本、注释或处理指令同样会失败。要在文档内写注释或处理指令，按 `from xml` 产生的形式加入 `tag` 为 `!` 或 `?target` 的行。

`to xml` 会转义文本和属性值中的 `<`、`>`、`&`、`'` 和 `"`。`--partial-escape`（`-p`）只转义 XML 必需的部分，从而让文本中的引号保持原样：

```nu
{tag: p, content: ["it's <b>"]} | to xml
# => <p>it&apos;s &lt;b&gt;</p>
{tag: p, content: ["it's <b>"]} | to xml --partial-escape
# => <p>it's &lt;b&gt;</p>
```

`--self-closed`（`-s`）把没有内容的元素写成 `<br/>` 而不是 `<br></br>`。`to xml` 不写 XML 声明，所以读入再写回的文件会丢失声明，以及命名空间前缀和 CDATA 段。[`std/xml`](/book/standard_library/xml.md) 模块提供了在这种形式中查找和修改元素的命令。

## HTML

[`to html`](/commands/docs/to_html.md) 把输入写成 HTML 页面。表格或记录变成带表头行的 HTML `table`，由其他值组成的列表变成带编号的 `ol` 列表，单个值则变成文本。`--partial`（`-p`）省略 `html` 和 `body` 标签，改用 `div` 包裹结果，方便贴进你自己的页面：

```nu
[[name size]; ["a.txt" 1kb] ["<b>.txt" 22kb]] | to html --partial
# => <div style="background-color:white;color:black;"><table><thead><tr><th>name</th><th>size</th></tr></thead><tbody><tr><td>a.txt</td><td>1.0 kB</td></tr><tr><td>&lt;b&gt;.txt</td><td>22.0 kB</td></tr></tbody></table></div>
```

每个单元格保存的值就是终端显示的样子，因此嵌套列表会写成 `[list 2 items]` 而不是嵌套表格。换行变成 `br` 标签，二进制数据在 `pre` 块中变成十六进制转储。转储带有终端的颜色代码，`--no-color` 可以去掉它们。`to html` 会转义值中的 `<`、`>`、`&`、引号和 `/`。`--raw`（`-r`）不转义地写出它们，这样就能把你已有的 HTML（如 `to xml` 的输出）放进页面。

页面默认是白底黑字。`--dark`（`-d`）把两者对调。`--theme`（`-t`）从 Nushell 内置的 228 种终端配色方案中取色，名字忽略大小写。页面使用该方案的 `white` 和 `black`，而不是 `background` 和 `foreground`，因此深色方案给出的是浅色页面，除非再加 `--dark`：

```nu
"Total: 3" | to html --partial --theme dracula
# => <div style="background-color:#bbbbbb;color:#000000;">Total: 3</div>
"Total: 3" | to html --partial --theme dracula --dark
# => <div style="background-color:#000000;color:#bbbbbb;">Total: 3</div>
```

`--list`（`-l`）把这些方案作为表格返回，带 `name` 列和每种颜色一列，并忽略输入。不在列表中的名字会以 `Unknown HTML theme` 失败。方案截图见 [iTerm2-Color-Schemes](https://github.com/mbadolato/iTerm2-Color-Schemes) 仓库。

含 ANSI 颜色代码的字符串（如 [`ansi`](/commands/docs/ansi.md) 的输出）会保留为原始转义字符，除非你选择某个标志。`--no-color`（`-n`）会去掉它们：

```nu
$"(ansi red)failed(ansi reset) 2 tests" | to html --partial --no-color
# => <div style="background-color:white;color:black;">failed 2 tests</div>
```

`--html-color`（`-c`）用配色方案颜色中的 `span` 标签替换八种基本颜色及其粗体形式。

## 纯文本

[`to txt`](/commands/docs/to_txt.md) 就是 [`to text`](/commands/docs/to_text.md) 换成了 `save` 会查找的名字，因此把结构化数据保存到 `.txt` 文件时会写成文本而不是失败。[将结果输出给外部命令](./pipelines.md#将输出结果传递给外部命令)介绍了 `to text` 如何写列表、记录和表格：

```nu
{name: nu, version: "0.117.0"} | save info.txt
open info.txt
# => name: nu
# => version: 0.117.0
```

## 用文本表示二进制数据

有些格式需要把二进制数据写成纯文本，例如 data URL 中的图片、配置文件里的密钥或校验和。`encode` 系列子命令把字节变成文本，对应的 `decode` 系列则把文本变回字节：

| 编码      | 编码                                                     | 解码                                                     | 字符集                                        |
| --------- | -------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------- |
| Base64    | [`encode base64`](/commands/docs/encode_base64.md)       | [`decode base64`](/commands/docs/decode_base64.md)       | `A`-`Z`、`a`-`z`、`0`-`9`、`+`、`/`、`=` 填充 |
| Base32    | [`encode base32`](/commands/docs/encode_base32.md)       | [`decode base32`](/commands/docs/decode_base32.md)       | `A`-`Z`、`2`-`7`、`=` 填充                    |
| base32hex | [`encode base32hex`](/commands/docs/encode_base32hex.md) | [`decode base32hex`](/commands/docs/decode_base32hex.md) | `0`-`9`、`A`-`V`、`=` 填充                    |
| hex       | [`encode hex`](/commands/docs/encode_hex.md)             | [`decode hex`](/commands/docs/decode_hex.md)             | `0`-`9`、`A`-`F`                              |

`encode` 命令接受字符串或二进制数据并返回字符串。字符串按其 UTF-8 字节编码。`decode` 命令接受字符串并返回二进制数据。把结果通过管道传给 [`decode`](/commands/docs/decode.md) 可拿回字符串：

```nu
"café" | encode base64
# => Y2Fmw6k=
"Y2Fmw6k=" | decode base64
# => Length: 5 (0x5) bytes | null_char printable whitespace ascii_other non_ascii
# => 00000000:   63 61 66 c3  a9                                      caf××
"Y2Fmw6k=" | decode base64 | decode
# => café
```

它们都会先读完整个流再开始，所以 `open --raw photo.png | encode base64` 适用于任何能放进内存的文件大小。由字符串或二进制值组成的列表会失败；请用 [`each`](/commands/docs/each.md) 逐项转换。

解码是严格的。字符集之外的字符、结尾缺少 `=`，或末尾的换行，都会以 `Incorrect value` 失败并指出问题位置。来自文件或外部命令的文本常以换行结尾，请先去掉它：

```nu
"Y2Fmw6k=\n" | decode base64
# => Error: nu::shell::incorrect_value
# =>
# =>   × Incorrect value.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "Y2Fmw6k=\n" | decode base64
# =>    · ──────┬─────   ──────┬──────
# =>    ·       │              ╰── encountered here
# =>    ·       ╰── invalid length at 8
# =>    ╰────
"Y2Fmw6k=\n" | str trim | decode base64 | decode
# => café
```

各标志改变字符集和填充：

- `encode` 命令上的 `--nopad` 省略 `=` 填充；在 `decode` 命令上它会拒绝填充，因此输入必须没有填充。不加它时，`decode` 命令要求有填充。
- `encode base64` 和 `decode base64` 上的 `--url` 使用 URL 安全字符集，以 `-` 和 `_` 代替 `+` 和 `/`。URL 和 JSON Web Token 会用它，通常不带填充：

  ```nu
  0x[fb ff] | encode base64
  # => +/8=
  0x[fb ff] | encode base64 --url --nopad
  # => -_8
  "-_8" | decode base64 --url --nopad
  # => Length: 2 (0x2) bytes | null_char printable whitespace ascii_other non_ascii
  # => 00000000:   fb ff                                                ××
  ```

- `encode hex` 上的 `--lower` 写出 `a`-`f` 而不是 `A`-`F`。`decode hex` 两种大小写都能读，但 Base32 解码器只认大写字母。

`decode hex` 只读取数字，所以要先去掉空格和 `0x` 前缀。别把它和 [`into binary`](/commands/docs/into_binary.md) 混淆，后者返回文本本身的字节：`"ffee" | into binary` 是 `0x[66666565]`，而 `"ffee" | decode hex` 是 `0x[FFEE]`。

### 字符编码

带字符编码名字的普通 [`encode`](/commands/docs/encode.md) 做的是另一件事。它把字符串转成该编码的字节，供期望非 UTF-8 的程序或文件使用。[`decode`](/commands/docs/decode.md) 做反向操作，如[原始流](./stdout_stderr_exit_codes.md#原始流)所示：

```nu
"café" | encode latin1
# => Length: 4 (0x4) bytes | null_char printable whitespace ascii_other non_ascii
# => 00000000:   63 61 66 e9                                          caf×
"café" | encode utf-8
# => Length: 5 (0x5) bytes | null_char printable whitespace ascii_other non_ascii
# => 00000000:   63 61 66 c3  a9                                      caf××
```

名字来自 [WHATWG 编码标准](https://encoding.spec.whatwg.org/#names-and-labels)，由 [encoding_rs](https://docs.rs/encoding_rs/latest/encoding_rs/#statics) 实现，且忽略大小写。该标准把 `ascii`、`latin1` 和 `iso-8859-1` 视为 `windows-1252` 的别名，所以 `"€" | encode ascii` 会成功并返回字节 `0x80`。未知名字会以 `is not a valid encoding` 失败。

`encode` 无法生成 UTF-16，因为该标准没有为它定义编码器，所以 `encode utf-16` 会以 `utf-16 encoding is not supported` 失败。`decode utf-16` 则可用。

编码无法表示的字符会报错。`--ignore-errors`（`-i`）会把它写成 HTML 字符引用：

```nu
"π = 3.14" | encode latin1
# => Error: nu::shell::error
# =>
# =>   × error while encoding string
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "π = 3.14" | encode latin1
# =>    · ─────┬────
# =>    ·      ╰── string contained characters not in latin1
# =>    ╰────
"π = 3.14" | encode --ignore-errors latin1 | decode latin1
# => &#960; = 3.14
```

`encode` 接受字符串或字节流。二进制数据和列表会报错。
