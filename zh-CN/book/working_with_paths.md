# 处理路径

[`path`](/commands/docs/path.md) 命令用于拆分文件路径、构造新路径以及比较路径。单独使用 `path` 只会打印子命令列表。关于切换目录和文件命令，请参阅[在系统中移动](./moving_around.md)。

## 路径就是字符串

Nushell 没有单独的路径值。路径就是字符串，`path` 子命令接受一个字符串或一个字符串列表。给定列表时，它们会分别处理每个路径并返回一个列表：

```nu
[/home/me/report.md /home/me/notes.txt] | path basename
# => ╭───┬───────────╮
# => │ 0 │ report.md │
# => │ 1 │ notes.txt │
# => ╰───┴───────────╯
```

大多数子命令只处理文本本身。`path basename`、`path dirname`、`path parse`、`path split` 和 `path join` 不会检查路径是否存在，也不会改动 `~`、`..` 和 `...`：

```nu
"~/projects/../notes.txt" | path dirname
# => ~/projects/..
```

`path relative-to` 同样只比较文本，但会先展开 `~` 和 `...` 之类的简写。[`path type`](#使用-path-type-检查路径类型)、[`path exists`](/commands/docs/path_exists.md) 和 [`path expand`](/lang-guide/chapters/types/other_types/path.md#absolute-paths-with-path-expand) 才是会查询文件系统的命令。[`path self`](/commands/docs/path_self.md) 给出它所在文件的路径；参见 [`$env.CURRENT_FILE`](./special_variables.md#env-current-file)。

在 Windows 上，`\` 和 `/` 都可以分隔路径的各个部分。

每个 `path` 子命令都可以在解析时运行，因此你可以在 `const` 声明中使用它们，例如 `const scripts = ($nu.default-config-dir | path join scripts)`。这一点对传给 [`source` 和 `use`](./how_nushell_code_gets_run.md#解析时常量求值) 的路径很重要，因为它们必须是常量。

### 命令拒绝的输入

没有管道输入时，`path` 子命令会报 "Pipeline empty" 错误。`null` 也会报错。通常是在某个字段缺失或为空时遇到：

```nu
{file: null} | get file | path basename
# => Error: nu::shell::only_supports_this_input_type
# =>
# =>   × Input type not supported.
# =>    ╭─[repl_entry #1:1:8]
# =>  1 │ {file: null} | get file | path basename
# =>    ·        ──┬─               ──────┬──────
# =>    ·          │                      ╰── only string and list<string> input data is supported
# =>    ·          ╰── input type: nothing
# =>    ╰────
```

如果允许空结果，可以在前面加上 [`default ""`](/commands/docs/default.md)，因为 `path basename` 和 `path dirname` 对空字符串返回空字符串。列表里只能存放字符串。列表中任何位置出现数字或 `null` 都会导致同样的错误。

## 三种书写路径的方式

除了字符串，你还可以用 [`path parse`](#path-parse) 生成的带有 `parent`、`stem` 和 `extension` 字段的记录，或者用 [`path split`](#path-split) 生成的由各部分组成的列表来表示路径。[`path join`](#使用-path-join-构建路径) 能读取这三种形式，而其他子命令只接受字符串。

字符串列表有两种不同含义。其他子命令把它当作多个路径，而 `path join` 把它当作一个路径的各个部分。因此常见的做法是先用 `path parse` 或 `path split` 拆开路径，修改记录或列表，再用 `path join` 拼回去。

## 拆分路径

### `path basename` 和 `path dirname`

[`path basename`](/commands/docs/path_basename.md) 返回路径的最后一部分，[`path dirname`](/commands/docs/path_dirname.md) 返回它之前的所有内容。结尾的 `/` 不算一部分，所以对于 `/home/me/docs/`，基本名是 `docs`，目录名是 `/home/me`。像 `notes.md` 这样的单纯文件名，其目录名为空；而 `/` 的基本名为空，目录名是 `/`。

因为它们只读取文本，`..` 也只是一个普通的组成部分。`"a/.." | path dirname` 返回 `a`，而 `path basename` 对它返回空字符串。需要得到真正的父目录时，请先运行 [`path expand`](/lang-guide/chapters/types/other_types/path.md#absolute-paths-with-path-expand)。

`path dirname --num-levels`（`-n`）可以向上跨多层而不是一层。层数为 0 或更小时原样返回路径。当路径的层数不足时，绝对路径会停在 `/`，相对路径则返回空字符串：

```nu
"/home/me/docs/report.md" | path dirname --num-levels 2
# => /home/me
"docs/img/logo.png" | path dirname --num-levels 5 | to nuon
# => ""
```

`--replace`（`-r`）返回完整路径，但把命令原本会返回的那部分替换掉。对 `path basename` 来说是最后一部分；对 `path dirname` 来说是目录部分；配合 `--num-levels` 时则是向上指定层数的那个目录，因此它下面的层级会保留：

```nu
"/home/me/docs/report.md" | path basename --replace summary.md
# => /home/me/docs/summary.md
"/home/me/docs/report.md" | path dirname --replace /srv/www
# => /srv/www/report.md
"/home/me/docs/report.md" | path dirname --num-levels 2 --replace /srv/www
# => /srv/www/docs/report.md
```

替换值的拼接方式与 `path join` 相同，所以给 `path basename --replace` 传入绝对路径会替换整个路径。当路径没有基本名时（如 `/` 或 `a/..`），`path basename --replace` 会追加新名称。`path dirname --num-levels 0 --replace` 只返回替换值本身。

### `path parse`

[`path parse`](/commands/docs/path_parse.md) 把路径转换成一条记录，包含 `parent`、`stem`（不含扩展名的文件名）和 `extension`（不含点号）。路径列表会得到一个表格。在 Windows 上，记录最前面还会有一个 `prefix` 字段，保存驱动器或共享名，例如 `C:`；没有前缀时它是空字符串，而 `parent` 仍会包含该前缀。

扩展名是最后一个点号之后的内容：

```nu
"/home/me/archive.tar.gz" | path parse
# => ╭───────────┬─────────────╮
# => │ parent    │ /home/me    │
# => │ stem      │ archive.tar │
# => │ extension │ gz          │
# => ╰───────────┴─────────────╯
```

以点号开头且没有其他点号的名称（如 `.bashrc`）整体都是 stem。结尾的点号给出空扩展名，并且不会留在 stem 中。结尾的 `/` 会被忽略，没有目录部分的名称其 `parent` 为空：

```nu
[.bashrc notes "draft." /home/me/docs/] | path parse
# => ╭───┬──────────┬─────────┬───────────╮
# => │ # │  parent  │  stem   │ extension │
# => ├───┼──────────┼─────────┼───────────┤
# => │ 0 │          │ .bashrc │           │
# => │ 1 │          │ notes   │           │
# => │ 2 │          │ draft   │           │
# => │ 3 │ /home/me │ docs    │           │
# => ╰───┴──────────┴─────────┴───────────╯
```

`--extension`（`-e`）告诉 `path parse` 扩展名是什么，当扩展名本身含点号时就需要它：

```nu
"/home/me/archive.tar.gz" | path parse --extension tar.gz
# => ╭───────────┬──────────╮
# => │ parent    │ /home/me │
# => │ stem      │ archive  │
# => │ extension │ tar.gz   │
# => ╰───────────┴──────────╯
```

传入扩展名时不要带点号。名称必须以一个点号加上这段完全一致的文本（包括大小写）结尾。否则整个名称都会成为 stem，`extension` 为空，因此 `--extension .txt` 永远不会匹配，而 `--extension ''` 会把整个名称保留为 stem。

`path join` 会跳过空扩展名，所以结尾的点号在往返转换后无法保留。`"draft." | path parse | path join` 返回 `draft`。

### `path split`

[`path split`](/commands/docs/path_split.md) 把路径拆成由各部分组成的列表。Unix 绝对路径以 `/` 作为第一个部分。中间的 `.` 和重复的斜杠会被去掉，但开头的 `.` 或 `..` 会保留：

```nu
"/home/me/./docs//report.md" | path split
# => ╭───┬───────────╮
# => │ 0 │ /         │
# => │ 1 │ home      │
# => │ 2 │ me        │
# => │ 3 │ docs      │
# => │ 4 │ report.md │
# => ╰───┴───────────╯
"../docs/report.md" | path split
# => ╭───┬───────────╮
# => │ 0 │ ..        │
# => │ 1 │ docs      │
# => │ 2 │ report.md │
# => ╰───┴───────────╯
```

在 Windows 上，第一个部分是加上 `\` 的驱动器或共享名，例如 `C:\`，并且没有单独的根部分。即使是驱动器相对路径也会加上 `\`，所以 `C:notes` 会拆成 `C:\` 和 `notes`，把它们拼回去得到 `C:\notes`。

路径列表会得到列表的列表，`path join` 无法一次处理。请用 [`each`](/commands/docs/each.md) 逐个拼接，例如 `$parts | each { path join }`。

## 使用 `path join` 构建路径

[`path join`](/commands/docs/path_join.md) 接受路径的所有形式：

- 字符串：把每个参数依次追加到它后面。
- 字符串列表：拼接成一个路径。空列表得到空字符串。
- `path parse` 生成的记录：重新拼回去。空字段会被跳过，所以 `{stem: notes, extension: md}` 得到 `notes.md`。
- 表格（即记录列表）：得到路径列表，每行一个。

对于列表、记录或表格，参数会在输入拼接完成后追加。绝对路径参数会替换它之前的所有内容，如[配置](./configuration.md#路径配置)所示。`path join` 不会解析 `..`，所以 `"/home/me" | path join .. docs` 返回 `/home/me/../docs`。需要解析时，把结果通过管道传给 `path expand`。

使用记录形式时，你可以改动路径的某一部分，再按原样重建其余部分：

```nu
"/home/me/report.md" | path parse | update stem { $in + "-old" } | path join
# => /home/me/report-old.md
[/home/me/report.md /srv/www/index.html] | path parse | update extension bak | path join
# => ╭───┬─────────────────────╮
# => │ 0 │ /home/me/report.bak │
# => │ 1 │ /srv/www/index.bak  │
# => ╰───┴─────────────────────╯
```

记录或表格行只能包含 `path parse` 产生的字段。任何其他字段都会报错，这正是 `ls | path join` 在 `name` 列上失败的原因：

```nu
{parent: /home/me, name: notes.md} | path join
# => Error: nu::shell::unsupported_input
# =>
# =>   × Unsupported input
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ {parent: /home/me, name: notes.md} | path join
# =>    · ─────────────────┬────────────────   ────┬────
# =>    ·                  │                       ╰── Column 'name' is not valid for a structured path. Allowed columns on this platform are: parent, stem, extension
# =>    ·                  ╰── value originates from here
# =>    ╰────
```

在 Windows 上还允许 `prefix` 字段。在其他系统上不允许，因此在 Windows 上由 `path parse` 生成的记录到了那里会报错。

由于字符串列表对 `path join` 来说是单个路径，把文件名列表通过管道传给它并不会把每个名称都放进同一个目录。这时要用 `each`：

```nu
[notes.md todo.md] | path join
# => notes.md/todo.md
[notes.md todo.md] | each {|file| "drafts" | path join $file }
# => ╭───┬─────────────────╮
# => │ 0 │ drafts/notes.md │
# => │ 1 │ drafts/todo.md  │
# => ╰───┴─────────────────╯
```

## 使用 `path relative-to` 表示相对路径

[`path relative-to`](/commands/docs/path_relative-to.md) 返回从参数路径看过去的输入路径。它会先展开两侧的 `~` 和 `...` 之类的简写，然后比较文本。它从不查询文件系统。开头的 `./` 和结尾的 `/` 没有影响，路径相对于自身的结果是空字符串。

```nu
"/home/me/proj/src/main.rs" | path relative-to /home/me/proj
# => src/main.rs
```

不使用 `--walk-up` 时，参数必须是输入的父路径。如果不是，就会报错；当该标志有帮助时，错误信息里会给出关于 `--walk-up` 的提示：

```nu
"/home/me/proj/src" | path relative-to /home/me/proj/docs
# => Error: nu::shell::error
# =>
# =>   × The argument path is not a parent of the input path.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "/home/me/proj/src" | path relative-to /home/me/proj/docs
# =>    · ─────────┬─────────
# =>    ·          ╰── prefix not found
# =>    ╰────
# =>   help: Use --walk-up to allow `..` components in the result.
"/home/me/proj/src" | path relative-to /home/me/proj/docs --walk-up
# => ../src
```

`--walk-up` 添加的每个 `..` 都表示按参数路径书写形式的父目录。如果参数路径经过符号链接，实际的父目录可能是另一个目录，结果就会指向别处。

两个路径必须同为绝对路径或同为相对路径，在 Windows 上还必须位于同一驱动器。`path relative-to` 不使用当前目录，所以相对输入配绝对参数会报错：

```nu
"src/main.rs" | path relative-to /home/me/proj
# => Error: nu::shell::error
# =>
# =>   × Cannot express the input path relative to the argument path.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "src/main.rs" | path relative-to /home/me/proj
# =>    · ──────┬──────
# =>    ·       ╰── the input path and the argument path have different roots
# =>    ╰────
# =>   help: Both paths need to be absolute, or both relative, and on the same
# =>         drive.
```

先用 `path expand` 把相对路径变成绝对路径。在 `/home/me/proj` 下运行：

```nu
"src/main.rs" | path expand | path relative-to ($env.PWD | path dirname)
# => proj/src/main.rs
```

`--walk-up` 还有自己的一类错误。如果参数路径中位于两个路径共享部分之后的 `..` 需要跨回去，它做不到，因为这需要文件系统。对参数使用 `path expand` 可以去掉 `..`：

```nu
"/home/me/proj/src" | path relative-to /home/me/proj/docs/../tests --walk-up
# => Error: nu::shell::error
# =>
# =>   × Cannot walk up from the argument path to the input path.
# =>    ╭─[repl_entry #1:1:40]
# =>  1 │ "/home/me/proj/src" | path relative-to /home/me/proj/docs/../tests --walk-up
# =>    ·                                        ─────────────┬─────────────
# =>    ·                                                     ╰── this path has `..` after the part it shares with the input path
# =>    ╰────
# =>   help: A `..` cannot be walked back without the filesystem. Try `path expand`
# =>         on both paths first.
```

macOS 和 Windows 的文件系统通常忽略大小写，因此名称比较时不区分大小写。在 Linux 和其他系统上则区分大小写。当 `--walk-up` 必须添加 `..` 时始终区分大小写，因为对磁盘的错误猜测会改变结果所需的 `..` 数量。因此在 Mac 上：

```nu
"/Users/Me/proj/a.txt" | path relative-to /users/me
# => proj/a.txt
"/Users/Me/proj/a.txt" | path relative-to /users/me/docs --walk-up
# => ../../../Users/Me/proj/a.txt
```

## 使用 `path type` 检查路径类型

[`path type`](/commands/docs/path_type.md) 向文件系统查询路径是什么，并返回 `file`、`dir` 或 `symlink`。在 Linux、macOS 和 BSD 上，它还可能返回 `block device`、`char device`、`pipe`（命名管道）或 `socket`，无法识别的类型则返回 `unknown`。它会展开 `~` 和 `...` 之类的简写，并相对当前目录解析相对路径。

不存在的路径返回 `null`，空字符串也是如此。`path type` 不会跟随符号链接。它报告链接本身，即使链接目标已经消失：

```nu
[README.md src readme-link old-link missing.md ""] | wrap path | insert type {|row| $row.path | path type }
# => ╭───┬─────────────┬─────────╮
# => │ # │    path     │  type   │
# => ├───┼─────────────┼─────────┤
# => │ 0 │ README.md   │ file    │
# => │ 1 │ src         │ dir     │
# => │ 2 │ readme-link │ symlink │
# => │ 3 │ old-link    │ symlink │
# => │ 4 │ missing.md  │         │
# => │ 5 │             │         │
# => ╰───┴─────────────┴─────────╯
```

要获取链接指向对象的类型，请先展开它。目标存在时，`path expand` 会解析链接：

```nu
"readme-link" | path expand | path type
# => file
```

除路径不存在之外的失败都会报错。经过某个文件的路径就是一例：

```nu
"README.md/x" | path type
# => Error: nu::shell::io::not_a_directory
# =>
# =>   × I/O error
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ "README.md/x" | path type
# =>    · ──────┬──────
# =>    ·       ╰── Not a directory
# =>    ╰────
```

`ls` 本身就有 `type` 列。`path type` 适用于以字符串形式持有的路径，例如 [`glob`](/commands/docs/glob.md) 的输出或从文件中读取的列表。
