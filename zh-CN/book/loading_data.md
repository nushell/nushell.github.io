# 加载数据

之前我们了解了如何用 [`ls`](/commands/docs/ls.md)、[`ps`](/commands/docs/ps.md)、[`date now`](/commands/docs/date_now.md) 和 [`sys host`](/commands/docs/sys_host.md) 等命令加载关于文件、进程、时间和系统本身的信息。`ls` 和 `ps` 返回表格，`date now` 返回[日期](types_of_data.md#日期)，`sys host` 返回记录。它们都是可以探索的结构化数据。此外还有其他方式把数据加载进来供我们使用。

## 打开文件

Nu 处理数据最强大的能力之一是 [`open`](/commands/docs/open.md) 命令。它是一把多功能工具，能处理多种不同的数据格式。为了说明这一点，我们试着打开一个 json 文件：

@[code](@snippets/loading_data/vscode.sh)

与 [`ls`](/commands/docs/ls.md) 类似，打开一个 Nu 能识别的文件类型，会返回不仅仅是文本（或字节流）的东西。这里我们打开了一个 JavaScript 项目中的 "package.json" 文件。Nu 能识别 JSON 文本并把它解析成一张数据表格。

如果想查看正在看的项目的版本，可以用 [`get`](/commands/docs/get.md) 命令。

```nu
open editors/vscode/package.json | get version
# => 1.0.0
```

Nu 目前支持以下格式。[`from`](/commands/docs/from.md) 系列子命令把某种格式的文本解析成结构化数据，`open` 会替你调用它们。[`to`](/commands/docs/to.md) 系列子命令方向相反，把结构化数据变成文本，或对 MessagePack 变成二进制，而 [`save`](#保存数据) 会替你调用它们。

| 格式                                                                   | 读取用                                                                                               | 写入用                                                                                       |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [CSV](./data_formats.md#csv-和-tsv)                                    | [`from csv`](/commands/docs/from_csv.md)                                                             | [`to csv`](/commands/docs/to_csv.md)                                                         |
| [dotenv](./data_formats.md#dotenv)（`.env`、`.env.local`、`prod.env`） | [`from dotenv`](/commands/docs/from_dotenv.md)                                                       | [`to dotenv`](/commands/docs/to_dotenv.md)                                                   |
| eml（插件）                                                            | [`from eml`](/commands/docs/from_eml.md)                                                             |                                                                                              |
| [HTML](./data_formats.md#html)                                         |                                                                                                      | [`to html`](/commands/docs/to_html.md)                                                       |
| ics（插件）                                                            | [`from ics`](/commands/docs/from_ics.md)                                                             |                                                                                              |
| ini（插件）                                                            | [`from ini`](/commands/docs/from_ini.md)                                                             |                                                                                              |
| [JSON](#json)                                                          | [`from json`](/commands/docs/from_json.md)                                                           | [`to json`](/commands/docs/to_json.md)                                                       |
| [KDL](#kdl)                                                            | [`from kdl`](/commands/docs/from_kdl.md)                                                             | [`to kdl`](/commands/docs/to_kdl.md)                                                         |
| [Markdown (md)](#markdown)                                             | [`from md`](/commands/docs/from_md.md)                                                               | [`to md`](/commands/docs/to_md.md)                                                           |
| [MessagePack](./data_formats.md#messagepack) (msgpack, msgpackz)       | [`from msgpack`](/commands/docs/from_msgpack.md)、[`from msgpackz`](/commands/docs/from_msgpackz.md) | [`to msgpack`](/commands/docs/to_msgpack.md)、[`to msgpackz`](/commands/docs/to_msgpackz.md) |
| [NUON](#nuon)                                                          | [`from nuon`](/commands/docs/from_nuon.md)                                                           | [`to nuon`](/commands/docs/to_nuon.md)                                                       |
| [ods](./data_formats.md#电子表格)                                      | [`from ods`](/commands/docs/from_ods.md)                                                             |                                                                                              |
| plist（插件）                                                          | [`from plist`](/commands/docs/from_plist.md)                                                         | [`to plist`](/commands/docs/to_plist.md)                                                     |
| [SQLite 数据库](#sqlite)                                               | `open`                                                                                               | [`into sqlite`](/commands/docs/into_sqlite.md)                                               |
| ssv                                                                    | [`from ssv`](/commands/docs/from_ssv.md)                                                             |                                                                                              |
| [纯文本](./data_formats.md#纯文本) (txt)                               |                                                                                                      | [`to text`](/commands/docs/to_text.md)、[`to txt`](/commands/docs/to_txt.md)                 |
| [TOML](#toml)                                                          | [`from toml`](/commands/docs/from_toml.md)                                                           | [`to toml`](/commands/docs/to_toml.md)                                                       |
| [TSV](./data_formats.md#csv-和-tsv)                                    | [`from tsv`](/commands/docs/from_tsv.md)                                                             | [`to tsv`](/commands/docs/to_tsv.md)                                                         |
| [url（查询字符串）](./data_formats.md#url-查询字符串)                  | [`from url`](/commands/docs/from_url.md)                                                             |                                                                                              |
| vcf（插件）                                                            | [`from vcf`](/commands/docs/from_vcf.md)                                                             |                                                                                              |
| [xlsx](./data_formats.md#电子表格)                                     | [`from xlsx`](/commands/docs/from_xlsx.md)                                                           |                                                                                              |
| [XML](./data_formats.md#xml)                                           | [`from xml`](/commands/docs/from_xml.md)                                                             | [`to xml`](/commands/docs/to_xml.md)                                                         |
| [YAML (yaml, yml)](#yaml)                                              | [`from yaml`](/commands/docs/from_yaml.md)、[`from yml`](/commands/docs/from_yml.md)                 | [`to yaml`](/commands/docs/to_yaml.md)、[`to yml`](/commands/docs/to_yml.md)                 |

eml、ics、ini、plist 和 vcf 格式由 `formats` [核心插件](./plugins.md#核心插件)提供。

表中格式名链接到各自读写数据的说明。JSON、NUON、Markdown、KDL、TOML 和 YAML 在本页下文介绍，其余的在[数据格式](./data_formats.md)中，那里还涵盖 base64、hex 以及把二进制数据写成文本的其他方式。

::: tip 你知道吗？
在底层，`open` 会在你的作用域中查找与文件扩展名匹配的 `from ...` 子命令。
因此，你可以通过创建自己的 `from ...` 子命令来简单地扩展 `open` 支持的文件类型集。
[`save`](/commands/docs/save.md) 以相同的方式查找匹配的 `to ...` 子命令。

`open` 会先把文件名转成小写，所以 `DATA.JSON` 会按 JSON 打开。对含多个点的名字，它先尝试最长的扩展名：`backup.tar.gz` 先找 `from tar.gz`，再找 `from gz`。名为 `.env`、`.env.local` 或 `prod.env` 且不匹配其他 `from` 命令的文件会用 `from dotenv` 读取。扩展名不匹配任何 `from` 命令的文件按纯文本或二进制数据打开。

转换器必须是用 `def` 定义的命令。像 `alias "from jsonc" = from json` 这样的别名行不通，`open` 和 `save` 会报错并提示等价的 `def`：

```nu
def "from jsonc" [] { from json }
open deno.jsonc
```

:::

但是，如果加载的文本文件不属于这些格式之一会怎样？让我们试一试：

```nu
open notes.txt
# => Remember to water the plants.
# => Call Mom on Sunday.
```

我们看到的是文件的内容。

在表象之下，Nu 在这些文本文件中看到的是一个大字符串。接下来，我们会讨论如何处理这些字符串，以便从中取出需要的数据。

### 打开多个文件

`open` 接受多个路径，每个路径都可以是通配符。结果以单个流输出，因此几张表格的行最终汇成一张表格：

```nu
open jan.json feb.json
# => ╭───┬───────┬───────╮
# => │ # │ month │ total │
# => ├───┼───────┼───────┤
# => │ 0 │ jan   │   120 │
# => │ 1 │ feb   │    95 │
# => ╰───┴───────┴───────╯
open *.json | length
# => 2
```

不给路径时，`open` 从输入中取路径。输入必须是单个路径，所以要把路径列表展开成参数：

```nu
"jan.json" | open | get total
# => ╭───┬─────╮
# => │ 0 │ 120 │
# => ╰───┴─────╯
open ...(ls *.json | get name)
```

`open` 不能打开目录，会以 `Is a directory` 错误失败。用 [`ls`](/commands/docs/ls.md) 查看目录里的内容。

## NUON

Nushell 对象表示法（Nushell Object Notation，NUON）旨在成为 Nushell 的 JavaScript 对象表示法（JavaScript Object Notation，JSON）。
也就是说，NUON 代码是描述某种数据结构的有效 Nushell 代码。
例如，这是一个有效的 NUON（示例改编自[已文档化的配置文件](https://github.com/nushell/nushell/blob/main/crates/nu-config/default_files/doc_config.nu)，你也可以用 `config nu --doc` 查看）：

```nu
{
  menus: [
    # 默认 nushell 菜单的配置
    # 注意缺少 source 参数
    {
      name: completion_menu
      input_mode: cursor_prefix
      marker: "| "
      type: {
          layout: columnar
          columns: 4
          col_width: 20   # 可选值。如果缺少，则使用所有屏幕宽度来计算列宽
          col_padding: 2
      }
      style: {
          text: green
          selected_text: green_reverse
          description_text: yellow
      }
    }
  ]
}
```

你可能会注意到它与 JSON 非常相似，你是对的。
**NUON 是 JSON 的超集！**
也就是说，任何 JSON 代码都是有效的 NUON 代码，因此也是有效的 Nushell 代码。
与 JSON 相比，NUON 更"人性化"。
例如，允许注释，并且不需要逗号。

目前 NUON 的一个限制是它不能表示所有的 Nushell [数据类型](types_of_data.md)。
最值得注意的是，NUON 不允许序列化闭包（`to nuon --serialize` 会把它们写成字符串，读回时不会还原成闭包）。

[`to nuon`](/commands/docs/to_nuon.md) 默认把所有内容写在一行。表格用表格语法写出，列名只在开头出现一次，而不是写成记录的列表：

```nu
let people = [[name age]; [Alice 30] [Bob 25]]
$people | to nuon
# => [[name, age]; [Alice, 30], [Bob, 25]]
$people | to nuon --pretty
# => [
# =>   [name,  age];
# =>   [Alice, 30],
# =>   [Bob,   25]
# => ]
$people | to nuon --list-of-records
# => [{name: Alice, age: 30}, {name: Bob, age: 25}]
```

其余标志改变排版：

- `--pretty` 把输出铺成多行，缩进两格，并对齐表格各列。`--indent <n>` 用 n 个空格做同样的事，`--tabs <n>` 用 n 个制表符。
- `--raw` 去掉所有空格和换行，并优先于 `--pretty`、`--indent` 和 `--tabs`。
- `--no-commas` 用空格而不是逗号分隔各项，和你在 Nushell 里键入的形式一样：`[[name age]; [Alice 30] [Bob 25]]`。它不能与 `--raw` 组合，否则会完全没有分隔符。
- `--raw-strings` 把含引号或反斜杠的字符串写成[原始字符串](working_with_strings.md#原始字符串)，于是 `C:\Users\me` 变成 `r#'C:\Users\me'#` 而不是 `"C:\\Users\\me"`。

[`from nuon`](/commands/docs/from_nuon.md) 把 NUON 文本读回成值，`open` 对 `.nuon` 文件会调用它。由于 NUON 就是 Nushell 语法，它保留了 JSON 无法写出的类型：

```nu
'{size: 1.5kb, wait: 90sec, when: 2024-01-02, data: 0x[ff], path: $.a.0, steps: 1..3}' | from nuon | describe
# => record<size: filesize, wait: duration, when: datetime, data: binary, path: cell-path, steps: range>
```

`from nuon` 只读取数据，绝不读取代码。变量、子表达式、闭包或命令调用都会报错，并指向无法加载的部分：

```nu
'{name: nu, home: $env.HOME}' | from nuon
# => Error: nu::shell::error
# =>
# =>   × error when loading nuon text
# =>    ╭─[repl_entry #1:1:33]
# =>  1 │ '{name: nu, home: $env.HOME}' | from nuon
# =>    ·                                 ────┬────
# =>    ·                                     ╰── could not load nuon text
# =>    ╰────
# =>
# => Error: nu::shell::outsidespan
# =>
# =>   × Error when loading
# =>    ╭────
# =>  1 │ {name: nu, home: $env.HOME}
# =>    ·                  ────┬────
# =>    ·                      ╰── subexpressions and cellpaths not supported in nuon
# =>    ╰────
```

文本必须只包含一个值。连着写两个值（如 `{a: 1} {b: 2}`）会以 `error when parsing nuon text` 失败，单元格数不足的表格行也一样。同一字段命名两次的记录会以 `Record field or table column used twice` 失败。这个错误还会打印 `nu` 进程的环境变量，其中可能包含机密，所以分享前请检查。超过 64 位的文件大小或时长会分别以 `filesize too large` 或 `duration too large` 失败。空文本给出 `null`。

## 特定格式说明

### JSON

[`from json`](/commands/docs/from_json.md) 能读的不止严格 JSON。和 [Hjson](https://hjson.github.io/) 一样，它接受以 `//`、`#` 或 `/*` 开头的注释、尾随逗号、不带引号的键，以及用换行代替逗号。这让 `open` 能读手工编辑过的文件，如编辑器设置：

```nu
open --raw settings.json
# => {
# =>   // editor settings
# =>   "tabSize": 4,
# =>   "rulers": [80, 100,],  # trailing comma
# => }
open settings.json
# => ╭─────────┬────────────────╮
# => │ tabSize │ 4              │
# => │ rulers  │ [list 2 items] │
# => ╰─────────┴────────────────╯
```

裸词也会被读成字符串，所以 `"not json" | from json` 返回字符串 `not json` 而不是报错。`--strict`（`-s`）严格遵循 JSON 规范。可以用它检查文本是否为合法 JSON：

```nu
open --raw settings.json | from json --strict
# => Error: nu::shell::error
# =>
# =>   × Error while parsing JSON text
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ open --raw settings.json | from json --strict
# =>    · ──┬─
# =>    ·   ╰── error parsing JSON text
# =>    ╰────
# =>
# => Error: nu::shell::outsidespan
# =>
# =>   × Error while parsing JSON text
# =>    ╭─[2:3]
# =>  1 │ {
# =>  2 │   // editor settings
# =>    ·   ┬
# =>    ·   ╰── key must be a string at line 2 column 3
# =>  3 │   "tabSize": 4,
# =>    ╰────
```

整数在能放进 64 位时变成 int，放不进时变成 float；带小数点或指数的数字始终是 float。字符串即使内容是日期也仍是字符串，请用 [`into datetime`](/commands/docs/into_datetime.md) 转换。空输入给出 `null`。

日志文件和流式 API 常常每行写一个 JSON 值，这种格式叫 JSON Lines 或 NDJSON。普通的 `from json` 在第二个值处会以 `trailing characters` 失败。`--objects`（`-o`）把每行当作单独的值读取，跳过空行，并返回一个列表：

```nu
open --raw app.log
# => {"level": "info", "msg": "started"}
# =>
# => {"level": "warn", "msg": "disk almost full"}
open app.log | from json --objects
# => ╭───┬───────┬──────────────────╮
# => │ # │ level │       msg        │
# => ├───┼───────┼──────────────────┤
# => │ 0 │ info  │ started          │
# => │ 1 │ warn  │ disk almost full │
# => ╰───┴───────┴──────────────────╯
```

用 `--objects` 时，一个值不能跨行，解析失败的行在列表读到它时报错。这个列表是流，随后续命令索取元素而逐行读取，所以 `from json --objects | first 10` 在读完十个值后就停止。`--objects` 接受文本，如字符串或外部命令的输出，遇到二进制数据会失败。[`std/formats`](/book/standard_library/formats.md) 模块把它包装成 `from jsonl` 和 `from ndjson`，这样 `open` 就能解析 `.jsonl` 和 `.ndjson` 文件。

[`to json`](/commands/docs/to_json.md) 写出 JSON，缩进两格。`--indent`（`-i`）设置空格数，`--tabs`（`-t`）改用相应数量的制表符缩进。`--raw`（`-r`）去掉所有空白。`--raw` 优先于另外两个，`--tabs` 优先于 `--indent`。文本结尾绝不带换行。

```nu
{name: nu, tags: [a b]} | to json --raw
# => {"name":"nu","tags":["a","b"]}
{name: nu, tags: [a b]} | to json --indent 4
# => {
# =>     "name": "nu",
# =>     "tags": [
# =>         "a",
# =>         "b"
# =>     ]
# => }
```

JSON 的类型比 Nushell 少，所以 `to json` 把某些值写成普通数字或字符串，`from json` 会把它们读回成这些类型，而不是原来的类型：

| Nushell 值           | JSON                                                                         |
| -------------------- | ---------------------------------------------------------------------------- |
| filesize             | 字节数                                                                       |
| duration             | 纳秒数                                                                       |
| datetime             | RFC 3339 字符串，如 `"2025-04-18T16:00:00+00:00"`                            |
| binary               | 字节值组成的列表                                                             |
| range                | 作为整个输入时是其各数字组成的列表，在列表或记录内则是 `"1..3"` 这样的字符串 |
| glob、cell path      | 字符串                                                                       |
| `NaN`、`inf`、`-inf` | `null`                                                                       |
| closure              | 报错，除非加上 `--serialize`                                                 |

```nu
{size: 1kb, wait: 2sec, when: 2025-04-18T16:00:00Z, data: 0x[01 ff]} | to json --raw
# => {"size":1000,"wait":2000000000,"when":"2025-04-18T16:00:00+00:00","data":[1,255]}
```

闭包会以 `closures are currently not deserializable` 失败。`--serialize`（`-s`）改为把它的源码写成字符串，如 `{"inc":"{|x| $x + 1}"}`，`from json` 会把它读回成字符串。[NUON](#nuon) 保留除 glob 和闭包之外的所有这些类型。

### Markdown

Markdown 是 `open` 能识别的格式之一，所以打开一个 `.md` 文件得到的不是字符串。以下面这个 `README.md` 为例，先用 [`open --raw`](#以原始模式打开) 把它作为文本显示：

```nu
open --raw README.md
# => # My Project
# =>
# => A short description.
# =>
# => ## Install
# =>
# => - Download it
# => - Run it
```

不加 `--raw` 时，[`from md`](/commands/docs/from_md.md) 会把它转成一张表格，每个标题、段落、列表项等各占一行：

```nu
open README.md | select element content
# => ╭───┬─────────┬──────────────────────╮
# => │ # │ element │       content        │
# => ├───┼─────────┼──────────────────────┤
# => │ 0 │ text    │ My Project           │
# => │ 1 │ text    │ A short description. │
# => │ 2 │ text    │ Install              │
# => │ 3 │ text    │ Download it          │
# => │ 4 │ text    │ Run it               │
# => ╰───┴─────────┴──────────────────────╯
```

这张表格还有一个 `content_span` 列，记录每个元素在文件中的位置；对于有属性的元素（例如标题的层级），还会有 `attributes` 列。

文件顶部的 YAML front matter 变成第一行。它的 `element` 是 `yaml`，`content` 是 YAML 文本，可以用 [`from yaml`](#yaml) 读取：

```nu
open post.md | select element content
# => ╭───┬─────────┬───────────────────╮
# => │ # │ element │      content      │
# => ├───┼─────────┼───────────────────┤
# => │ 0 │ yaml    │ title: My Project │
# => │   │         │ version: 1.2.0    │
# => │ 1 │ text    │ My Project        │
# => │ 2 │ text    │ A short           │
# => │ 3 │ text    │ description       │
# => │ 4 │ text    │ .                 │
# => ╰───┴─────────┴───────────────────╯
open post.md | where element == yaml | get 0.content | from yaml
# => ╭─────────┬────────────╮
# => │ title   │ My Project │
# => │ version │ 1.2.0      │
# => ╰─────────┴────────────╯
```

`post.md` 中的段落是 `A short *description*.`，强调部分把它拆成了三行。

用 `from md --verbose` 可获取完整的语法树。它接受文本，所以要从 `open --raw` 开始。树中每个节点都是带有同样四个字段的记录：

- `type` 是节点种类，如 `h1`、`text`、`emphasis`、`list`、`code` 或 `yaml`。
- `position` 保存节点的 `start` 和 `end`，各自带 `line` 和 `column`。
- `attrs` 保存节点的属性，如标题的 `depth`、代码块的 `lang` 或链接的 `url`。没有子节点的节点还会带一个 `value` 存放其文本。
- `children` 是嵌套节点的列表，形式相同。

```nu
let tree = open --raw post.md | from md --verbose
$tree | get type
# => ╭───┬──────────╮
# => │ 0 │ yaml     │
# => │ 1 │ h1       │
# => │ 2 │ text     │
# => │ 3 │ emphasis │
# => │ 4 │ text     │
# => ╰───┴──────────╯
$tree.1.attrs
# => ╭───────┬───╮
# => │ depth │ 1 │
# => │ level │ 1 │
# => ╰───────┴───╯
$tree.1.children.0.attrs.value
# => My Project
```

[`to md`](/commands/docs/to_md.md) 方向相反，但它不会用 `from md` 返回的行重建文档。它把表格写成 Markdown 表格。`--pretty`（`-p`）填充各列使其在源码中对齐，`--center`（`-c`）接受要居中的列的列表：

```nu
[[name size]; [a.txt 1kb] [notes.md 22kb]] | to md
# => | name | size |
# => | --- | --- |
# => | a.txt | 1.0 kB |
# => | notes.md | 22.0 kB |
[[name size]; [a.txt 1kb] [notes.md 22kb]] | to md --pretty --center [size]
# => | name     |  size   |
# => | -------- |:-------:|
# => | a.txt    | 1.0 kB  |
# => | notes.md | 22.0 kB |
```

每个单元格保存值的文本形式。嵌套的列表或记录写成类 NUON 形式（如 `[x, y]`），换行变成 `<br>` 标签，`|` 或 `\` 用反斜杠转义以免破坏表格：

```nu
[[name tags note]; [a.txt [x y] "first\nsecond"] ["b|c.txt" [] ""]] | to md
# => | name | tags | note |
# => | --- | --- | --- |
# => | a.txt | [x, y] | first<br>second |
# => | b\|c.txt | [] |  |
```

由普通值组成的列表变成项目符号列表。`--list ordered`（`-l`）给各项编号，`--list none` 每行写一项且不带标记，`--list unordered` 是默认值。其他样式会报 `Invalid value` 错误。单个普通值（如字符串）变成只有一个元素的列表 `* done`。

由记录组成的列表是一张表格，即使其中某些记录代表标题也一样。`--per-element`（`-e`）改为把列表的每一项写成各自的元素。只含一个 `h1`、`h2`、`h3` 或 `blockquote` 字段（不区分大小写）的记录变成相应标题或引用，列相同的连续记录合成一张表格，其他值变成列表项：

```nu
[{h1: Report} {blockquote: "Made with Nushell"} {h2: Files} {name: a.txt, size: 1kb} {name: b.txt, size: 2kb} {h2: Tags} cli shell] | to md --per-element
# => # Report
# => > Made with Nushell
# => ## Files
# => | name | size |
# => | --- | --- |
# => | a.txt | 1.0 kB |
# => | b.txt | 2.0 kB |
# =>
# => ## Tags
# => * cli
# => * shell
```

单元格和列表项中的文本除此之外按原样写出，因此数据里的 Markdown 或 HTML 在渲染结果时会生效。`--escape-md`（`-m`）在 Markdown 标点前加反斜杠，`--escape-html`（`-t`）把 `<`、`>`、`&`、引号和 `/` 变成 HTML 实体，`--escape-all`（`-a`）两者都做：

```nu
[[file note]; [my_notes.md "<b>see #3</b>"]] | to md --escape-md
# => | file | note |
# => | --- | --- |
# => | my\_notes\.md | \<b\>see \#3\</b\> |
[[file note]; [my_notes.md "<b>see #3</b>"]] | to md --escape-html
# => | file | note |
# => | --- | --- |
# => | my_notes.md | &lt;b&gt;see #3&lt;&#x2f;b&gt; |
```

### KDL

[KDL](https://kdl.dev) 文档会被读取为一张节点表格。每一行包含节点的 `name`、位置参数 `args`、具名属性 `props` 以及它的 `children`：

```nu
'package name=nu version="0.116.0"' | from kdl | get 0.props
# => ╭─────────┬─────────╮
# => │ name    │ nu      │
# => │ version │ 0.116.0 │
# => ╰─────────┴─────────╯
```

带类型标注的节点（如 `(widget)button`）还会多一个 `type` 列保存该标注 `widget`。没有标注的节点对应的行则不带这一列。

[`from kdl`](/commands/docs/from_kdl.md) 默认按 KDL 第 2 版读取。读取 KDL 1 文档请用 `--spec 1`。

KDL 值可以在括号里带类型标注。`from kdl` 把 `(duration)`（纳秒）、`(filesize)`（字节）、`(timestamp)` 或 `(datetime)`、`(binary)`（base64 文本）、`(range)`、`(glob)` 和 `(cell-path)` 的值转成对应的 Nushell 类型。带其他任何标注的值变成保存 `value` 及其 `type` 的记录。用 `--ignore-types` 会丢弃所有标注，每个值保持其普通 KDL 类型：

```nu
let doc = 'server timeout=(duration)30000000000 color=(rgb)"#ff0000"'
$doc | from kdl | get 0.props
# => ╭─────────┬─────────────────────╮
# => │ timeout │ 30sec               │
# => │         │ ╭───────┬─────────╮ │
# => │ color   │ │ value │ #ff0000 │ │
# => │         │ │ type  │ rgb     │ │
# => │         │ ╰───────┴─────────╯ │
# => ╰─────────┴─────────────────────╯
$doc | from kdl --ignore-types | get 0.props
# => ╭─────────┬─────────────╮
# => │ timeout │ 30000000000 │
# => │ color   │ #ff0000     │
# => ╰─────────┴─────────────╯
```

[`to kdl`](/commands/docs/to_kdl.md) 默认不写节点行。它写 [JSON-in-KDL](https://github.com/kdl-org/kdl/blob/main/JSON-IN-KDL.md)（JiK），这是一种把任意值（如记录）放进单个顶层 `-` 节点的方式。用 `from kdl --format jik` 读回，它返回值本身而不是节点表格：

```nu
{name: nu, wait: 5sec} | to kdl
# => - name=nu wait=(duration)5000000000
{name: nu, wait: 5sec} | to kdl | from kdl --format jik
# => ╭──────┬──────╮
# => │ name │ nu   │
# => │ wait │ 5sec │
# => ╰──────┴──────╯
```

`--format jik` 遇到含多个顶层节点的文档、或遇到不认识的标注时会失败。加上 `--ignore-types` 可把它们当普通值读取。

当输入来自 `from kdl` 时，`to kdl` 确实会写节点。`from kdl` 把格式和 KDL 版本记在[管道元数据](metadata.md)里，`to kdl` 按该版本把这些行写回成节点，于是你可以修改文档再保存：

```nu
'package name=nu version="0.116.0"' | from kdl | update 0.props.version 0.117.0 | to kdl
# => package name=nu version="0.117.0"
```

用 `--format nodes` 或 `--format jik` 可自行选择格式，用 `--spec 1` 或 `--spec 2` 选择版本。`--format nodes` 需要带 `name`、`args`、`props` 和 `children` 列的行，或含这些字段的单个记录。行还可以带 `type` 列，写成节点的标注，因此 `{name: n, args: [1], props: {}, children: [], type: t}` 变成 `(t)n 1`。缺少某列、出现其他列，或不是节点行的数据，都会以 `Unsupported input` 错误失败，并列出一行可以有哪些列。`--format` 取 `nodes` 或 `jik` 之外的值会以 `KDL --format must be 'nodes' or 'jik'` 失败。

`args` 和 `props` 中的值必须是普通值，其中嵌套的列表或记录会以 `nested list/record is not a KDL literal` 失败。唯一的例外是带 `value` 和 `type` 键的记录，如 `{value: 1, type: u8}`，它会写成带标注的值 `(u8)1`。两种格式都用 `from kdl` 能读回的类型标注写日期、时长、文件大小、二进制数据、区间、glob 和单元格路径。`--spec 1` 写出 KDL 1 的关键字 `true`、`false` 和 `null`，而不是 `#true`、`#false` 和 `#null`。任何其他版本会以 `KDL --spec must be 1 or 2` 失败。

闭包无法写成 KDL 再读回，所以 `to kdl` 遇到它会失败。`--non-roundtrip 'null'` 在它的位置写 `#null`，`--non-roundtrip lossy` 把它源码写成字符串，这也是 `--serialize`（`-s`）的做法。请把 `'null'` 放进引号里：该标志接受字符串，裸 `null` 是空值，会以 `expected string` 失败。其他词会以 ``expected `error`, `null` or `lossy` `` 失败，而 `--serialize` 与 `--non-roundtrip 'null'` 一起用会报 `Incompatible parameters` 错误。该标志对错误值和插件自定义值的处理与闭包相同。

### TOML

TOML 有四种日期时间值。[`from toml`](/commands/docs/from_toml.md) 把其中三种含日期的转成 Nushell [日期](types_of_data.md#日期)。不带偏移的日期时间按 UTC 读取，只有日期的变成 UTC 午夜。只有时间的没有日期可依附，因此仍是字符串：

```nu
'released = 1979-05-27T07:32:00-08:00
built = 1979-05-27T07:32:00
day = 1979-05-27
alarm = 07:32:00' | from toml | to nuon
# => {released: 1979-05-27T07:32:00-08:00, built: 1979-05-27T07:32:00+00:00, day: 1979-05-27T00:00:00+00:00, alarm: "07:32:00"}
```

不是合法 TOML 的文本会以 `Can't convert to structured toml data` 错误失败。其帮助文本会显示解析停止处的行列以及解析器在那里期望的内容。

[`to toml`](/commands/docs/to_toml.md) 只接受记录，因为 TOML 文档就是一张键表。列表或表格会报错。当 Nushell 在管道运行前知道输入类型时，会报 `Command does not support table<...> input` 或 `list<...>`，在运行期才发现时则报 `Input type not supported`。把它放进记录里（如 `{bins: $table} | to toml`），它就会变成 array of tables。嵌套记录变成 `[section]`：

```nu
{name: demo, released: 2024-01-02T03:04:05Z, tags: [cli shell], deps: {serde: "1.0"}, bins: [[name path]; [a src/a.rs]]} | to toml
# => name = "demo"
# => released = 2024-01-02T03:04:05.0+00:00
# => tags = [
# =>     "cli",
# =>     "shell",
# => ]
# =>
# => [deps]
# => serde = "1.0"
# =>
# => [[bins]]
# => name = "a"
# => path = "src/a.rs"
```

TOML 没有 null，也没有时长或区间的类型，`to toml` 会以读不回原类型的形式写出这些值。`null` 变成字符串 `"<Nothing>"`，时长变成保存其纳秒数的字符串，区间变成字符串 `"<Range>"`，文件大小变成字节整数，二进制数据变成字节值列表，单元格路径变成其各成员的列表，glob 变成普通字符串，插件的自定义值变成字符串 `"<Custom Value>"`。写文件前请丢弃或转换这些字段：

```nu
{name: demo, timeout: 30sec, license: null} | to toml
# => name = "demo"
# => timeout = "30000000000"
# => license = "<Nothing>"
```

闭包写成 `closure_` 加一个数字，或用 `--serialize`（`-s`）写成其源码。

当记录来自打开 `.toml` 文件时，`to toml` 和 `save` 会保留该文件的注释和排版，只改变有差异的值。[管道元数据](metadata.md#数据来源)记住数据来自哪个文件，而 `--serialize` 会关闭这一行为。这里只有版本变了：

```nu
open --raw demo.toml
# => # Project settings
# => [package]
# => name = "demo"   # the crate name
# => version = "0.1.0"
open demo.toml | upsert package.version "0.2.0" | to toml
# => # Project settings
# => [package]
# => name = "demo"   # the crate name
# => version = "0.2.0"
```

### YAML

[`from yaml`](/commands/docs/from_yaml.md) 默认遵循 YAML 1.2，所以像 `yes` 这样的值会保持为字符串而不会变成布尔值。要按旧的 YAML 1.1 规则读取文件，请使用 `--spec 1.1`：

```nu
'enabled: yes' | from yaml
# => ╭─────────┬─────╮
# => │ enabled │ yes │
# => ╰─────────┴─────╯
'enabled: yes' | from yaml --spec 1.1
# => ╭─────────┬──────╮
# => │ enabled │ true │
# => ╰─────────┴──────╯
```

不带引号的日期（如 `2024-01-02T03:04:05Z`）也是如此，YAML 1.2 把它读成字符串，YAML 1.1 读成日期。

一个 YAML 文件可以包含由 `---` 行分隔的多个文档。`from yaml` 返回一个列表，每个文档一项；只有一个文档时返回文档本身。`--multiple list` 始终返回列表，`--multiple single` 在有多个文档时以 `Too many documents` 错误失败：

```nu
"name: a\n---\nname: b\n" | from yaml
# => ╭───┬──────╮
# => │ # │ name │
# => ├───┼──────┤
# => │ 0 │ a    │
# => │ 1 │ b    │
# => ╰───┴──────╯
```

Nushell 的记录键始终是字符串，但 YAML 会把 `404`、`true` 或 `null` 这样不带引号的键读成数字、布尔值或 null。`from yaml` 会以 `Found unsupported key` 错误拒绝这些键。`--key-resolution verbatim` 则保留键的文本：

```nu
"404: Not Found\n500: Server Error\n" | from yaml --key-resolution verbatim
# => ╭─────┬──────────────╮
# => │ 404 │ Not Found    │
# => │ 500 │ Server Error │
# => ╰─────┴──────────────╯
```

[`to yaml`](/commands/docs/to_yaml.md) 用标签写出 YAML 没有的 Nushell 类型：`!duration`（纳秒）、`!filesize`（字节）、`!range`、`!glob` 和 `!cell-path`。日期用标准的 `!!timestamp` 标签，二进制数据用 `!!binary`（base64）。`from yaml` 会把这些标签读回成原类型：

```nu
{when: 2024-01-02T03:04:05Z, took: 90sec, size: 1kb, path: $.a.0} | to yaml
# => when: !!timestamp 2024-01-02T03:04:05Z
# => took: !duration 90000000000
# => size: !filesize 1000
# => path: !cell-path $.a.0
{when: 2024-01-02T03:04:05Z, took: 90sec, size: 1kb, path: $.a.0} | to yaml | from yaml | describe
# => record<when: datetime, took: duration, size: filesize, path: cell-path>
```

`from yaml` 不认识的标签（如 `!foo`）会报 `Unknown tag` 错误。`--ignore-tags` 把每个带标签的值当作没有标签来读，因此 `!filesize 1000` 变成整数 `1000`。

闭包无法写成 YAML 再读回，所以 `to yaml` 遇到它会失败。`--non-roundtrip null` 在它的位置写 `null`，`--serialize` 把它的源码写成带 `!closure` 标签的形式，而 `from yaml` 不会读回它。

其他 `to yaml` 标志改变排版：

- `--spec 1.1` 为 YAML 1.1 读取器写出，给会被它们读成布尔值的字符串（如 `"yes"`）加引号。
- `--multiple` 把列表的每一项写成各自的文档，用 `---` 分隔。
- `--add-directives` 在输出开头加 `%YAML` 和 `%TAG` 行以及一个 `---`。
- `--indent <n>` 设置缩进宽度。
- `--list-indent indented` 把列表项缩进到其键之下。默认值 `compact` 让 `-` 与键对齐。
- `--quote single` 或 `--quote double` 给每个字符串加引号。默认值 `auto` 只在字符串否则会被读成其他类型或 YAML 语法时才加引号。

[`from yml`](/commands/docs/from_yml.md) 和 [`to yml`](/commands/docs/to_yml.md) 是 `from yaml` 和 `to yaml` 换了个名字，标志相同。它们存在是为了让 `open` 和 `save` 能为以 `.yml` 结尾的文件找到转换器。

## 处理字符串

处理来自 Nu 外部数据时很重要的一点是，它并不总是 Nu 能理解的格式。这些数据常常以字符串的形式提供给我们。

想象一下，我们得到了这个数据文件：

```nu
open people.txt
# => Octavia | Butler | Writer
# => Bob | Ross | Painter
# => Antonio | Vivaldi | Composer
```

我们想要的数据都由管道（`|`）符号分隔，每人单独一行。Nu 默认没有以管道分隔的文件格式，所以我们得自己解析。

把文件引入后要做的第一件事是逐行处理：

```nu
open people.txt | lines
# => ╭───┬──────────────────────────────╮
# => │ 0 │ Octavia | Butler | Writer    │
# => │ 1 │ Bob | Ross | Painter         │
# => │ 2 │ Antonio | Vivaldi | Composer │
# => ╰───┴──────────────────────────────╯
```

可以看到我们正在处理各行，因为又回到了一个列表。下一步看看能否把这些行拆成更有用的东西。为此我们使用 [`split`](/commands/docs/split.md) 命令。[`split`](/commands/docs/split.md)，顾名思义，为我们提供了一种拆分带分隔符字符串的方法。我们将使用 [`split`](/commands/docs/split.md) 的 `column` 子命令，把内容分到多列。告诉它分隔符是什么，剩下的由它完成：

```nu
open people.txt | lines | split column "|"
# => ╭───┬──────────┬───────────┬───────────╮
# => │ # │ column0  │  column1  │  column2  │
# => ├───┼──────────┼───────────┼───────────┤
# => │ 0 │ Octavia  │  Butler   │  Writer   │
# => │ 1 │ Bob      │  Ross     │  Painter  │
# => │ 2 │ Antonio  │  Vivaldi  │  Composer │
# => ╰───┴──────────┴───────────┴───────────╯
```

这_几乎_看起来正确了，好像多了一点空格。让我们用 [`trim`](/commands/docs/str_trim.md) 去掉这些多余的空格：

```nu
open people.txt | lines | split column "|" | str trim
# => ╭───┬─────────┬─────────┬──────────╮
# => │ # │ column0 │ column1 │ column2  │
# => ├───┼─────────┼─────────┼──────────┤
# => │ 0 │ Octavia │ Butler  │ Writer   │
# => │ 1 │ Bob     │ Ross    │ Painter  │
# => │ 2 │ Antonio │ Vivaldi │ Composer │
# => ╰───┴─────────┴─────────┴──────────╯
```

不错。[`split`](/commands/docs/split.md) 命令给我们可用的数据，还顺带给了默认列名：

```nu
open people.txt | lines | split column "|" | str trim | get column0
# => ╭───┬─────────╮
# => │ 0 │ Octavia │
# => │ 1 │ Bob     │
# => │ 2 │ Antonio │
# => ╰───┴─────────╯
```

也可以自定义列名代替默认名：

```nu
open people.txt | lines | split column "|" first_name last_name job | str trim
# => ╭───┬────────────┬───────────┬──────────╮
# => │ # │ first_name │ last_name │   job    │
# => ├───┼────────────┼───────────┼──────────┤
# => │ 0 │ Octavia    │ Butler    │ Writer   │
# => │ 1 │ Bob        │ Ross      │ Painter  │
# => │ 2 │ Antonio    │ Vivaldi   │ Composer │
# => ╰───┴────────────┴───────────┴──────────╯
```

现在数据已经在表格里了，可以用之前对表格用过的所有命令：

```nu
open people.txt | lines | split column "|" first_name last_name job | str trim | sort-by first_name
# => ╭───┬────────────┬───────────┬──────────╮
# => │ # │ first_name │ last_name │   job    │
# => ├───┼────────────┼───────────┼──────────┤
# => │ 0 │ Antonio    │ Vivaldi   │ Composer │
# => │ 1 │ Bob        │ Ross      │ Painter  │
# => │ 2 │ Octavia    │ Butler    │ Writer   │
# => ╰───┴────────────┴───────────┴──────────╯
```

其他可用于处理字符串的命令：

- [`str`](/commands/docs/str.md)
- [`lines`](/commands/docs/lines.md)

如果我们知道数据具有 Nu 应该能理解的结构，还可以调用一组辅助命令。例如，看看一个 Rust lock 文件的前几行：

```nu
open Cargo.lock | lines | first 6
# => ╭───┬───────────────────────────────────────────────────╮
# => │ 0 │ # This file is automatically @generated by Cargo. │
# => │ 1 │ # It is not intended for manual editing.          │
# => │ 2 │ version = 4                                       │
# => │ 3 │                                                   │
# => │ 4 │ [[package]]                                       │
# => │ 5 │ name = "adhoc_derive"                             │
# => ╰───┴───────────────────────────────────────────────────╯
```

"Cargo.lock" 文件其实是一个 .toml 文件，但扩展名不是 .toml。没关系，可以用 [`from`](/commands/docs/from.md) 命令的 `toml` 子命令：

@[code](@snippets/loading_data/cargo-toml.sh)

对 Nu 能打开并理解的每种结构化数据文本格式，都可以把支持的格式作为子命令传给 [`from`](/commands/docs/from.md) 命令使用。

## 以原始模式打开

虽然打开文件后立即使用其数据表格很有帮助，但这并不总是我们想要的。要获得底层文本，[`open`](/commands/docs/open.md) 命令可以接受可选的 `--raw` 标志：

```nu
open Cargo.toml --raw
# => [package]
# => name = "demo"
# => version = "0.1.0"
# => edition = "2024"
# =>
# => [dependencies]
# => adhoc_derive = "0.1.2"
```

当文件内容与扩展名不符时，`--raw` 也是脱身之道。如果 `from` 命令失败，`open` 会报 `Error while parsing as <format>` 错误，指出文件和 `from` 命令，在其下方显示解析器自身的错误，并在帮助文本里建议 `open --raw`。以原始方式打开文件来查看，或用别的方式解析它。

## SQLite

SQLite 数据库会被 [`open`](/commands/docs/open.md) 自动检测，无论其文件扩展名是什么。要试一试，先用 [`into sqlite`](/commands/docs/into_sqlite.md) 创建一个小数据库：

```nu
[[name age]; [Alice 30] [Bob 25]] | into sqlite foo.db --table-name some_table
```

你可以打开整个数据库：

```nu
open foo.db
# => ╭────────────┬─────────────────────╮
# => │            │ ╭───┬───────┬─────╮ │
# => │ some_table │ │ # │ name  │ age │ │
# => │            │ ├───┼───────┼─────┤ │
# => │            │ │ 0 │ Alice │  30 │ │
# => │            │ │ 1 │ Bob   │  25 │ │
# => │            │ ╰───┴───────┴─────╯ │
# => ╰────────────┴─────────────────────╯
```

或者 [`get`](/commands/docs/get.md) 一个特定的表：

```nu
open foo.db | get some_table
# => ╭───┬───────┬─────╮
# => │ # │ name  │ age │
# => ├───┼───────┼─────┤
# => │ 0 │ Alice │  30 │
# => │ 1 │ Bob   │  25 │
# => ╰───┴───────┴─────╯
```

从数据库 `get` 出来的表格不会立即读取。`select`、`first` 和 `length` 等命令会变成由 SQLite 执行的 SQL 查询的一部分，如[来自 SQLite 文件的表格](/lang-guide/chapters/filters/selecting_data.md#tables-from-a-sqlite-file)所述。若想把数据库放在内存而不是文件里，请用[使用 SQLite](/book/working_with_sqlite.md) 中介绍的 `stor` 命令。

或者运行任何你喜欢的 SQL 查询：

```nu
open foo.db | query db "select * from some_table where age > 26"
# => ╭───┬───────┬─────╮
# => │ # │ name  │ age │
# => ├───┼───────┼─────┤
# => │ 0 │ Alice │  30 │
# => ╰───┴───────┴─────╯
```

要把值放进 SQL 而不是拼进字符串，请用 `--params`。列表按顺序填充 `?` 占位符，记录填充具名占位符。记录键匹配 `:key` 占位符，除非键本身以 `:`、`@` 或 `$` 开头：

```nu
open foo.db | query db "select * from some_table where name = :name" --params {name: Bob}
# => ╭───┬──────┬─────╮
# => │ # │ name │ age │
# => ├───┼──────┼─────┤
# => │ 0 │ Bob  │  25 │
# => ╰───┴──────┴─────╯
```

[`query db`](/commands/docs/query_db.md) 也运行其他语句。`INSERT`、`UPDATE` 或 `DELETE` 返回空列表，其改动会保存到数据库文件：

```nu
open foo.db | query db "insert into some_table values (?, ?)" --params [Carol 41]
# => ╭────────────╮
# => │ empty list │
# => ╰────────────╯
open foo.db | query db "select * from some_table where age > ?" --params [26]
# => ╭───┬───────┬─────╮
# => │ # │ name  │ age │
# => ├───┼───────┼─────┤
# => │ 0 │ Alice │  30 │
# => │ 1 │ Carol │  41 │
# => ╰───┴───────┴─────╯
```

`query db` 在 [`stor open`](/commands/docs/stor_open.md) 返回的内存数据库上以相同方式工作，并会对不是数据库的输入报错，如[使用 SQLite](/book/working_with_sqlite.md#database-files-and-the-in-memory-database)所述。

`into sqlite` 也接受记录，记录变成一行。不加 `--table-name` 时表名为 `main`。若数据库文件已存在，`into sqlite` 会往里添加；若表已存在，新行会追加到表中。已有表的列不会改变，所以带有该表没有的列的行会以 `has no column named` 错误失败。

当 `into sqlite` 创建表时，它按第一行中的值给每列指定 SQLite 类型：

| Nushell 类型          | SQLite 列类型 | 存储为                               |
| --------------------- | ------------- | ------------------------------------ |
| string                | `TEXT`        | 文本                                 |
| int                   | `INTEGER`     | 整数                                 |
| float                 | `REAL`        | 浮点数                               |
| bool                  | `BOOLEAN`     | `1` 或 `0`                           |
| date                  | `DATETIME`    | 文本，如 `2024-01-02 03:04:05+00:00` |
| duration              | `BIGINT`      | 纳秒整数                             |
| filesize              | `INTEGER`     | 字节整数                             |
| binary                | `BLOB`        | 字节                                 |
| list、record 或 table | `JSONB`       | JSON 文本                            |
| null                  | `TEXT`        | `NULL`，并带一条关于推测类型的警告   |

其他任何类型（如区间或闭包）都会报错。`query db` 按存储的样子返回各值，但声明为 `JSON` 或 `JSONB` 的列会以列表和记录返回：

```nu
{name: Alice, tags: [admin dev]} | into sqlite users.db
open users.db | query db "select * from main"
# => ╭───┬───────┬───────────────╮
# => │ # │ name  │     tags      │
# => ├───┼───────┼───────────────┤
# => │ 0 │ Alice │ ╭───┬───────╮ │
# => │   │       │ │ 0 │ admin │ │
# => │   │       │ │ 1 │ dev   │ │
# => │   │       │ ╰───┴───────╯ │
# => ╰───┴───────┴───────────────╯
```

## 获取 URL

除了从文件系统加载文件，还可以用 [`http get`](/commands/docs/http_get.md) 命令加载 URL。它会从互联网获取该 URL 的内容并返回：

@[code](@snippets/loading_data/rust-lang-feed.sh)

和 `open` 一样，当响应的 content type 指明 Nu 认识的某种格式（如 JSON 或 XML）时，`http get` 会解析响应。[HTTP cookbook](/zh-CN/cookbook/http.md) 介绍了请求头、认证、错误状态以及用 `http post` 发送数据。

## 保存数据

[`save`](/commands/docs/save.md) 把输入写到文件。它用与文件扩展名匹配的 `to` 命令转换结构化数据，查找方式和 `open` 查找 `from` 命令一样。保存到形如 `.env` 或 `.env.local` 文件的记录会用 `to dotenv` 写出。

```nu
[[name age]; [Alice 30] [Bob 25]] | save people.json
open --raw people.json
# => [
# =>   {
# =>     "name": "Alice",
# =>     "age": 30
# =>   },
# =>   {
# =>     "name": "Bob",
# =>     "age": 25
# =>   }
# => ]
```

字符串和字节流（如 `open --raw` 或外部命令的输出）按原样写出。已经装着 JSON 的字符串写进 `.json` 文件时保持不变。只有在没有 `to` 命令匹配扩展名时，二进制数据才按原样写出；否则 `save` 像对待其他值一样转换它，所以 `0x[01 02] | save data.json` 写出 JSON 列表 `[1, 2]`，把 `to msgpack` 的输出保存到 `.msgpack` 文件会被[编码两次](./data_formats.md#messagepack)。`--raw`（`-r`）对其他输入也跳过转换，此时列表写成每行一项。没有匹配 `to` 命令的结构化数据会报错，并建议先用 `to json` 之类转换。

`save` 不会替换已存在的文件，而是以 `Destination file already exists` 错误失败。用 `--force`（`-f`）覆盖文件，或用 `--append`（`-a`）追加到末尾。`--force` 还会创建缺失的父目录；没有它时，目录缺失会报 `Directory not found` 错误。

::: warning
不要把数据保存到管道正在读取的那个文件。`save` 在写入前会清空文件，因此还在从该文件流入的其余数据会丢失。在 `save` 之前加 [`collect`](/commands/docs/collect.md)，让整个文件先被读完：

```nu
open notes.txt | lines | where $it != "" | collect | save -f notes.txt
```

当 `open --raw` 直接把流送进 `save` 时（如 `open --raw notes.txt | save -f notes.txt`），`save` 会以 `pipeline input and output are the same file` 错误停止，并建议同样的修复方式。

当 `open` 把文件解析成值时（如 `open Cargo.toml`），在 `save` 开始前整个文件已被读完，因此不需要 `collect`。
:::

当输入来自外部命令时，`--stderr <file>`（`-e`）把该命令的 stderr 写到第二个文件，同时 stdout 写到第一个。两个都指定同一个文件会报错，错误会建议改用 `o+e>` [重定向](stdout_stderr_exit_codes.md#文件重定向)。

```nu
^cargo build | save build.log --stderr build-errors.log
```

`--progress`（`-p`）在写入流时显示进度条，例如 `open --raw` 读大文件或 `http get` 下载的输出。已知总大小时进度条显示总大小，未知时只显示已写入的字节数。
