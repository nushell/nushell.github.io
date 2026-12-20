# 元数据

在使用 Nu 的过程中，你可能遇到过这样的情况：你觉得有一些额外的事情在幕后进行。例如，假设你试图打开一个 Nu 支持的文件，却忘记了这一点并试图再次转换：

```nu
open Cargo.toml | from toml
# => Error: nu::shell::only_supports_this_input_type
# =>
# =>   × Input type not supported.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ open Cargo.toml | from toml
# =>    · ──┬─              ────┬────
# =>    ·   │                   ╰── only string input data is supported
# =>    ·   ╰── input type: record<package: record<name: string, version: string, edition: string>>
# =>    ╰────
```

这个错误信息不仅告诉我们，我们给 [`from toml`](/commands/docs/from_toml.md) 的不是一个字符串，还告诉我们这个值最初来自哪里。那么它是如何知道的呢？

在 Nu 中流经管道的值通常带有一些额外信息，或者说元数据。它们被称为标签，就像商店里商品上的标签一样。这些标签并不影响数据，但它们给了 Nu 一种改善数据处理体验的方式。

让我们再次运行 [`open`](/commands/docs/open.md) 命令，但这一次，我们将看一下它所反馈的标签：

```nu
metadata (open Cargo.toml)
# => ╭──────┬────────────────────╮
# => │      │ ╭───────┬────────╮ │
# => │ span │ │ start │ 169459 │ │
# => │      │ │ end   │ 169463 │ │
# => │      │ ╰───────┴────────╯ │
# => ╰──────┴────────────────────╯
```

每个值都带有一个跨度，它记录了这个值在源代码中的来源位置。让我们仔细看一下：

```nu
metadata (open Cargo.toml) | get span
# => ╭───────┬────────╮
# => │ start │ 169485 │
# => │ end   │ 169489 │
# => ╰───────┴────────╯
```

跨度的 "start" 和 "end" 是 Nushell 在当前会话中读取过的所有代码（标准库、你的配置文件，以及你输入的每条命令行）中的字节偏移量，所以这些数字才会这么大。[`view span`](/commands/docs/view_span.md) 命令可以显示某个跨度所指向的代码：

```nu
let span = (metadata (open Cargo.toml)).span
view span $span.start $span.end
# => open
```

这个跨度指向产生该值的 `open` 命令。这就是我们前面看到的错误知道该在哪里画下划线的原因。

当你把一个命令的输出通过管道传给 [`metadata`](/commands/docs/metadata.md)、而不是作为参数传入时，你还可以看到该命令附加在其输出上的元数据。例如，`open` 会记录数据来自哪个文件：

```nu
open Cargo.toml | metadata
# => ╭────────┬───────────────────────────────╮
# => │        │ ╭───────┬────────╮            │
# => │ span   │ │ start │ 169587 │            │
# => │        │ │ end   │ 169591 │            │
# => │        │ ╰───────┴────────╯            │
# => │ source │ /home/user/project/Cargo.toml │
# => ╰────────┴───────────────────────────────╯
```

其它命令会附加其它元数据。[`to json`](/commands/docs/to_json.md) 以及其它 `to` 命令会设置 `content_type`（如 `application/json`），[MIME 类型](/lang-guide/chapters/mime_types.md#how-nushell-uses-these-types)列出了所有这些类型。[`ls`](/commands/docs/ls.md) 会把它的 `name` 列标记为包含[路径](#路径列)，而 HTTP 命令会附加 [HTTP 响应](#http-响应元数据)。

这两种形式不能混用。当给 `metadata` 传入一个参数时，它只返回该参数的 `span`，并忽略任何管道输入。这使得它在闭包或代码块中可以安全使用，因为其中的第一条命令会接收该代码块的输入：

```nu
[1 2] | each {|x| (metadata $x).span } | to nuon
# => [[start, end]; [170379, 170380], [170381, 170382]]
```

这也意味着 `metadata $in` 只会报告一个跨度。要查看随管道输入而来的元数据，例如 `source` 或 `content_type`，请使用不带参数的 `metadata`。

## 数据来源

`source` 键记录数据来自哪里。`open` 把它设为所读文件的完整路径，而 [`view source`](/commands/docs/view_source.md) 把它设为定义你所请求命令的文件，或者在你于提示符下输入定义时设为类似 `repl_entry #3` 的名字。有几个命令会把它读回来：

- [`save`](/commands/docs/save.md) 不会把数据流式写入 `source` 所指的文件。写入会在文件被读取之前就把它清空，所以 `save` 会以 `pipeline input and output are the same file` 错误停止。加上 [`collect`](/commands/docs/collect.md) 可以先读完整个文件。`collect` 也会把该文件从 `source` 中去掉，因为数据不再从它流式传来：

  ```nu
  open --raw notes.txt | collect | save --force notes.txt
  ```

- [`to toml`](/commands/docs/to_toml.md)，以及 `save` 到 `.toml` 文件，会保留 `source` 所指 TOML 文件的注释和排版，只改动值有差异的部分。这就是 `open Cargo.toml | upsert ... | save --force Cargo.toml` 能让文件其余部分保持原样的原因：

  ```nu
  open demo.toml | update package.version 0.2.0 | to toml
  # => # demo settings
  # => [package]
  # => name = "demo" # the crate name
  # => version = "0.2.0"
  ```

- [`ansi opt --html`](/commands/docs/ansi_opt.md) 用文件名作为其报告的标题。

[`metadata set --datasource-filepath`](/commands/docs/metadata_set.md)（`-f`）把 `source` 设为你选择的路径。这里一个从头构建的记录借用了 `demo.toml` 的注释：

```nu
{package: {name: demo, version: "0.3.0"}} | metadata set --datasource-filepath demo.toml | to toml
# => # demo settings
# => [package]
# => name = "demo" # the crate name
# => version = "0.3.0"
```

`source` 有一个不是路径的值。[`to html --list`](/commands/docs/to_html.md) 会给它的 HTML 主题表格标上 `into html --list`：

```nu
to html --list | metadata | reject span
# => ╭────────┬──────────────────╮
# => │ source │ into html --list │
# => ╰────────┴──────────────────╯
```

## 自定义元数据

你可以使用 [`metadata set`](/commands/docs/metadata_set.md) 命令及其可选的闭包参数，把任意元数据附加到管道数据上：

```nu
"data" | metadata set { merge {custom_key: "custom_value"} } | metadata
# => ╭────────────┬────────────────────╮
# => │            │ ╭───────┬────────╮ │
# => │ span       │ │ start │ 169613 │ │
# => │            │ │ end   │ 169619 │ │
# => │            │ ╰───────┴────────╯ │
# => │ custom_key │ custom_value       │
# => ╰────────────┴────────────────────╯
```

闭包以记录的形式取得当前元数据，同时作为 `$in` 和它的参数，而它返回的任何记录都会成为新的元数据。该记录没有 `span`，并且 `metadata set` 会忽略结果中的 `span` 键。你省略的键会被移除，所以除非你确实想丢掉它们，否则要在拿到的记录上构建：

```nu
{a: 1} | to json | metadata set {|meta| $meta | insert note "from the API" } | metadata | reject span
# => ╭──────────────┬──────────────────╮
# => │ content_type │ application/json │
# => │ note         │ from the API     │
# => ╰──────────────┴──────────────────╯
{a: 1} | to json | metadata set {|meta| {note: "from the API"} } | metadata | reject span
# => ╭──────┬──────────────╮
# => │ note │ from the API │
# => ╰──────┴──────────────╯
```

闭包必须返回一个记录。它不能与 `metadata set` 的各标志（`--datasource-filepath`、`--path-columns`、`--content-type` 和 `--table-width-priority-columns`）一起使用，同时传入两者会是 `Incompatible parameters` 错误。每个标志只改动它同名的键，其余保持不变。`--content-type null` 会移除内容类型。

## 路径列

列出文件的命令，例如 [`ls`](/commands/docs/ls.md)，会标记出包含路径的列：

```nu
ls | metadata
# => ╭──────────────────────────────┬────────────────────╮
# => │                              │ ╭───────┬────────╮ │
# => │ span                         │ │ start │ 169684 │ │
# => │                              │ │ end   │ 169686 │ │
# => │                              │ ╰───────┴────────╯ │
# => │                              │ ╭───┬──────╮       │
# => │ path_columns                 │ │ 0 │ name │       │
# => │                              │ ╰───┴──────╯       │
# => │                              │ ╭───┬──────╮       │
# => │ table_width_priority_columns │ │ 0 │ name │       │
# => │                              │ ╰───┴──────╯       │
# => ╰──────────────────────────────┴────────────────────╯
```

当 [`table`](/commands/docs/table.md) 显示 `path_columns` 中列出的某一列时，它会根据 `$env.LS_COLORS` 为路径着色，而 `table --icons` 还会为每种文件类型添加一个图标。除 `ls` 之外，[`du`](/commands/docs/du.md) 和 [`which`](/commands/docs/which.md) 会标记它们的 `path` 列，而当历史文件使用 SQLite 格式时 [`history`](/commands/docs/history.md) 会标记它的 `cwd` 列。

`table_width_priority_columns` 列表告诉 `table`，当表格对于终端来说过宽时，应该优先把空间分给哪些列。`table` 先收窄其他列，最后才收窄列出的列。如果这样还不够，它会隐藏最后一个列出的列右边的列，直到每个列出的列都能占到表格宽度的三分之一，或占满它本身较窄的自然宽度。一个列出的列在原本能显示的情况下绝不会被隐藏。[`ps`](/commands/docs/ps.md) 列出 `name`，用 `--long` 时列出 `command` 和 `name`。这里该列表让文件名保持在一行，代价是 `notes` 列：

```nu
let files = [[name size notes]; [sales-2026-q3-v2.pdf 2.1MB "numbers for the third quarter"]]
$files | table --width 50
# => ╭───┬─────────────────┬────────┬─────────────────╮
# => │ # │      name       │  size  │      notes      │
# => ├───┼─────────────────┼────────┼─────────────────┤
# => │ 0 │ sales-2026-q3-v │ 2.1 MB │ numbers for the │
# => │   │ 2.pdf           │        │  third quarter  │
# => ╰───┴─────────────────┴────────┴─────────────────╯
$files | metadata set --table-width-priority-columns [name] | table --width 50
# => ╭───┬──────────────────────┬────────┬────────────╮
# => │ # │         name         │  size  │   notes    │
# => ├───┼──────────────────────┼────────┼────────────┤
# => │ 0 │ sales-2026-q3-v2.pdf │ 2.1 MB │ numbers    │
# => │   │                      │        │ for the    │
# => │   │                      │        │ third      │
# => │   │                      │        │ quarter    │
# => ╰───┴──────────────────────┴────────┴────────────╯
```

你也可以用 `metadata set` 在自己的数据上设置这两项：

```nu
[[name size]; [Cargo.toml 1.2kB]]
| metadata set --path-columns [name] --table-width-priority-columns [name]
| metadata
| reject span
# => ╭──────────────────────────────┬──────────────╮
# => │                              │ ╭───┬──────╮ │
# => │ path_columns                 │ │ 0 │ name │ │
# => │                              │ ╰───┴──────╯ │
# => │                              │ ╭───┬──────╮ │
# => │ table_width_priority_columns │ │ 0 │ name │ │
# => │                              │ ╰───┴──────╯ │
# => ╰──────────────────────────────┴──────────────╯
```

## 在管道中使用元数据

[`metadata access`](/commands/docs/metadata_access.md) 会用其输入的元数据运行一个闭包，而数据本身仍可通过 `$in` 获得：

```nu
{foo: bar} | to json --raw | metadata access {|meta| {in: $in, content: $meta.content_type}}
# => ╭─────────┬──────────────────╮
# => │ in      │ {"foo":"bar"}    │
# => │ content │ application/json │
# => ╰─────────┴──────────────────╯
```

## 窥探流

[`peek`](/commands/docs/peek.md) 会把流的前几个元素存进它的元数据里，这样你无需收集整个流就能查看它们：

```nu
seq 1 5 | peek 2 | metadata | get peek
# => ╭────────┬───────────╮
# => │ type   │ list      │
# => │ stream │ true      │
# => │        │ ╭───┬───╮ │
# => │ value  │ │ 0 │ 1 │ │
# => │        │ │ 1 │ 2 │ │
# => │        │ ╰───┴───╯ │
# => ╰────────┴───────────╯
```

`type` 是输入的类型，例如 `list`、`string` 或 `byte stream`，没有输入时为 `empty`。当输入是流而不是值时，`stream` 为 `true`。只有列表和列表流才会有 `value`，而且只有在你给 `peek` 指定数量时才有。不指定数量时，`peek` 只记录 `type` 和 `stream`。字符串、记录或字节流（例如外部命令的输出）永远不会有 `value`：

```nu
seq 1 5 | peek | metadata | get peek
# => ╭────────┬──────╮
# => │ type   │ list │
# => │ stream │ true │
# => ╰────────┴──────╯
open --raw notes.txt | peek 2 | metadata | get peek
# => ╭────────┬─────────────╮
# => │ type   │ byte stream │
# => │ stream │ true        │
# => ╰────────┴─────────────╯
```

## HTTP 响应元数据

所有 HTTP 命令都会附加响应元数据：

```nu
http get https://example.com | metadata | get http_response.status
# => 200
```

关于在流式传输响应体时处理元数据，请参阅 [HTTP 实用手册](/cookbook/http.md#accessing-http-response-metadata-while-streaming)。
