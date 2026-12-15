# 配置参考

本页列出 `$env.config` 记录中的每一项设置，按 `config nu --doc` 的分组方式组织。对每一项都给出类型、默认值、Nushell 接受的值，以及该设置会改变什么。

通过给它的单元格路径赋值来设置值，通常在 `config.nu` 中：

```nu
$env.config.table.mode = "light"
```

[在 `$env.config` 记录中更改设置](./configuration.md#在-env-config-记录中更改设置) 解释了将整个记录赋值如何合并到当前设置中，[设置中的错误](./configuration.md) 解释了 Nushell 如何处理一个无法使用的值。`$env.config` 显示当前生效的值，而 [`config default`](/commands/docs/config_default.md) 显示内置默认值。

[[toc]]

## 历史记录

| 设置                            | 类型             | 默认值        |
| ------------------------------- | ---------------- | ------------- |
| `history.file_format`           | string           | `"plaintext"` |
| `history.max_size`              | int              | `100_000`     |
| `history.sync_on_enter`         | bool             | `true`        |
| `history.isolation`             | bool             | `false`       |
| `history.path`                  | string 或 `null` | `""`          |
| `history.ignore_space_prefixed` | bool             | `true`        |

Nushell 在 REPL 启动时只读取一次 `file_format`、`max_size`、`isolation` 和 `path`，因此请在 `config.nu` 中设置它们。之后再修改其中任意一个会触发 `nu::shell::config_option_locked_after_startup` 错误。其余两项在下一个提示符处生效。用 `nu -c` 运行或在脚本中运行的命令永远不会被加入历史记录。

`max_size` 是纯文本历史记录保留的条目数。一旦达到该数量，每条新条目都会挤出最旧的一条。SQLite 历史记录不使用它。

### `history.file_format`

`"plaintext"` 在名为 `history.txt` 的文件中每行存储一条命令。`"sqlite"` 把历史记录存储在名为 `history.sqlite3` 的 SQLite 数据库中，并记录关于每条命令的更多信息：它何时开始、运行了多久、退出状态、运行所在目录、主机名，以及它来自哪个会话。[`history --long`](/commands/docs/history.md) 显示这些列，`history.isolation` 需要它们。更改 `file_format` 之后，不带输入运行 [`history import`](/commands/docs/history_import.md) 会把配置目录中另一种格式的文件的条目复制到当前使用的文件里。

未带 `sqlite` 特性构建的 `nu` 仍接受 `"sqlite"`，但会发出警告并继续使用纯文本。

### `history.sync_on_enter`

该设置只影响纯文本历史记录。为 `true` 时，每条命令之后 Nushell 都会把新条目写入文件，并读入其他已打开的 Nushell 会话写入的条目，因此当你按 <kbd>Up</kbd> 时它们的命令会出现。为 `false` 时，Nushell 只在退出时写文件。SQLite 历史记录会在你运行每条命令时立即保存。

### `history.isolation`

使用 SQLite 历史记录时，`true` 会隐藏其他 Nushell 会话在本会话打开期间运行的命令，因此当你用 <kbd>Up</kbd> 和 <kbd>Down</kbd> 浏览历史记录时它们不会出现。会话开始之前的命令仍会出现。纯文本历史记录无法区分会话，所以在 `file_format: "plaintext"` 下该设置不起作用，把它设为 `true` 会产生 `nu::shell::incompatible_options` 警告。

### `history.path`

| 值             | 历史记录文件                                    |
| -------------- | ----------------------------------------------- |
| `""`（默认值） | 配置目录中的 `history.txt` 或 `history.sqlite3` |
| 一个目录       | 该目录中的 `history.txt` 或 `history.sqlite3`   |
| 任何其他路径   | 该文件                                          |
| `null`         | 无。会话在内存中记住自己的命令，直到退出为止。  |

`$nu.history-path` 显示正在使用的文件。

用某个 [`$nu` 常量](./configuration.md#nu-常量) 构造一个绝对路径：

```nu
$env.config.history.path = ($nu.home-dir | path join ".nu_history.txt")
```

### `history.ignore_space_prefixed`

为 `true` 时，以空格开头的命令行不会被保存到历史记录中。开头的制表符不算。你仍可以用 <kbd>Up</kbd> 找回该命令，直到你运行另一条命令为止；之后它就消失了。为 `false` 时，每条命令都会被保存。

## 启动与杂项

| 设置                   | 类型           | 默认值  |
| ---------------------- | -------------- | ------- |
| `show_banner`          | bool 或 string | `true`  |
| `rm.always_trash`      | bool           | `false` |
| `recursion_limit`      | int            | `50`    |
| `max_last_result_size` | filesize       | `0b`    |
| `auto_cd_implicit`     | bool           | `false` |

### `show_banner`

| 值                  | REPL 启动时 Nushell 显示的内容 |
| ------------------- | ------------------------------ |
| `true` 或 `"full"`  | 欢迎消息，然后是启动时间       |
| `"short"`           | 只有 `Startup Time:` 这一行    |
| `false` 或 `"none"` | 什么都不显示                   |

读回该设置会得到 `true`、`"short"` 或 `false`。横幅是标准库的 `banner` 命令，因此 `nu --no-std-lib` 从不显示它。有三个 `color_config` 条目为它着色，如[横幅及主题脚本的键](./coloring_and_theming.md)中所述。另见[删除欢迎消息](./configuration.md#删除欢迎消息)。

### `rm.always_trash`

为 `true` 时，[`rm`](/commands/docs/rm.md) 会把文件移到系统回收站，就像你传了 `--trash` 一样。为 `false` 时，它会永久删除文件。`--trash` 和 `--permanent` 标志始终优先于该设置。两个标志同时给出时，`rm` 使用回收站。把文件移到回收站失败时，错误信息会建议使用 `--permanent`。

回收站需要带 `trash-support` 特性构建的 `nu`，默认构建包含它，`version | get features` 会列出它。它在 Android 或 iOS 上不可用。没有该特性时，`rm --trash` 会失败。在这些平台上请让 `rm.always_trash` 保持 `false`。

### `recursion_limit`

自定义命令和闭包的调用可以嵌套多深。每次调用自定义命令或闭包，包括 [`each`](/commands/docs/each.md)、`do` 和钩子所发起的调用，都会增加一层。超过深度会触发 `nu::shell::recursion_limit_reached`，而不是让 Nushell 崩溃。该值必须大于 1。

### `max_last_result_size`

`$ans.last` 可以占用多少内存。默认值 `0b` 会把 `last` 从 `$ans` 中排除。见 [`$ans`](./special_variables.md#ans)。

### `auto_cd_implicit`

在提示符下，你可以只输入路径（不带 `cd`）来切换目录。这称为自动切换目录（auto-cd）：

```nu
./src
~
..
```

当以下全部成立时，Nushell 会把一行当作 auto-cd：

- 该行是单个词元。用反引号括起来可以让它包含空格，如 `` `./My Documents` ``。
- 该词元看起来像路径。它以 `.`、`~`、`/` 或 `\` 开头，或以路径分隔符（`/`，在 Windows 上是 `\`）结尾。在 Windows 上，诸如 `D:` 或 `D:\data` 的盘符也算。
- 它指定了一个存在的目录。

`auto_cd_implicit: true` 会去掉第二条规则，因此只输入 `src` 就会进入 `src` 子目录。目录优先于同名的命令。如果有一个名为 `ls` 的子目录，输入 `ls` 会进入它，你需要用 `^ls` 或 `%ls` 来运行该命令。

Auto-cd 像 [`cd`](/commands/docs/cd.md) 那样设置 `$env.OLDPWD`，因此 `cd -` 可以返回，并把 `$env.LAST_EXIT_CODE` 设为 `0`。如果你没有进入目录的权限，Nushell 会报告错误并停在原处。没有指定现存目录的行根本不是 auto-cd，因此 Nushell 会把它当作命令运行并报告找不到该命令。Auto-cd 只在提示符下有效，在脚本中无效。

## 剪贴板

| 设置                 | 类型 | 默认值                            |
| -------------------- | ---- | --------------------------------- |
| `clip.resident_mode` | bool | Linux 上 `true`，其他地方 `false` |
| `clip.default_raw`   | bool | `false`                           |

这些设置用于内置的 `clip copy` 和 `clip paste` 命令，它们仅在 `native-clip` [实验性选项](./configuration.md)开启时存在。标准库的 `clip copy52` 和 `clip paste52` 不读取它们。

### `clip.resident_mode`

只有 Linux 使用该设置。在 Linux 上，复制文本的程序必须保持运行才能把文本交给其他程序，除非有剪贴板管理器接管。为 `true` 时，`clip copy` 把文本交给 Nushell 内部的一个后台线程，该线程会持续提供服务直到 Nushell 退出。要关掉该线程，把 `clip.resident_mode` 设为 `false`，并同时设置较旧的插件式设置 `$env.config.plugins.clip.NO_RESIDENT = true`。

### `clip.default_raw`

`clip paste` 会把以 `{`、`[` 或 `"` 开头的剪贴板文本解析为 JSON 并返回该值，把其他文本或不是合法 JSON 的文本作为字符串返回。`clip paste --raw` 始终返回字符串。`default_raw: true` 会对调两者，因此普通的 `clip paste` 返回字符串，而 `clip paste --raw` 解析 JSON。

`clip copy` 不读取该设置。它按原样复制字符串，并把任何其他值复制为 Nushell 会为它打印的纯文本表格。

## 行编辑器

| 设置                        | 类型                       | 默认值      |
| --------------------------- | -------------------------- | ----------- |
| `edit_mode`                 | string                     | `"emacs"`   |
| `buffer_editor`             | string、字符串列表、`null` | `null`      |
| `cursor_shape.emacs`        | string                     | `"inherit"` |
| `cursor_shape.vi_insert`    | string                     | `"inherit"` |
| `cursor_shape.vi_normal`    | string                     | `"inherit"` |
| `cursor_shape.vi_visual`    | string                     | `"inherit"` |
| `cursor_shape.helix_normal` | string                     | `"inherit"` |
| `cursor_shape.helix_select` | string                     | `"inherit"` |
| `cursor_shape.helix_insert` | string                     | `"inherit"` |
| `show_hints`                | bool                       | `true`      |
| `hinter.closure`            | closure 或 `null`          | `null`      |
| `status_line.enable`        | bool                       | `true`      |
| `status_line.errors`        | bool                       | `true`      |
| `status_line.signature`     | bool                       | `true`      |
| `status_line.type`          | bool                       | `true`      |
| `status_line.preview`       | bool                       | `true`      |

- `edit_mode` 是 `"emacs"`、`"vi"` 或 `"helix"`。见[设置编辑模式](./line_editor.md)。
- 每个 `cursor_shape` 条目是 `"block"`、`"underscore"`、`"line"`、`"blink_block"`、`"blink_underscore"`、`"blink_line"` 或 `"inherit"` 之一，后者保持终端光标不变。`vi_visual: "inherit"` 使用 `vi_normal` 的形状。
- `show_hints` 和 `hinter.closure` 控制光标后的灰色建议。见[提示](./line_editor.md)。
- `status_line` 控制你正在编辑的那一行下面的一行。见[状态行](./line_editor.md)。

### `buffer_editor`

<kbd>Ctrl</kbd>+<kbd>O</kbd> 打开来编辑当前命令行的编辑器，也是 [`config nu`](/commands/docs/config_nu.md) 和 [`config env`](/commands/docs/config_env.md) 打开的编辑器。当它为 `null`、空字符串或空列表时，Nushell 使用 `$env.VISUAL`，若它也没有设置，则使用 `$env.EDITOR`。三者都未设置时，这些命令会失败并提示 `No editor configured`。

字符串只是程序的名字，不含其他内容。`"code --wait"` 会让 Nushell 去找一个名为 `code --wait` 的程序，然后失败。要传参数，请使用列表：

```nu
$env.config.buffer_editor = ["code", "--wait"]
```

参数可以包含占位符 `{file}`、`{line}` 和 `{col}`。Nushell 会把它们替换为要编辑的文件的路径以及行和列，二者都从 1 开始计数。对 <kbd>Ctrl</kbd>+<kbd>O</kbd>，行和列是光标在命令行中的位置；`config nu` 和 `config env` 使用第 1 行、第 1 列。除非某个参数包含 `{file}` 或者本身就是文件路径，否则 Nushell 会把文件路径作为最后一个参数附加。

```nu
$env.config.buffer_editor = ["hx", "{file}:{line}:{col}"]
$env.config.buffer_editor = ["vim", "+{line}"]   # 文件路径会被附加
```

## 补全

| 设置                               | 类型              | 默认值     |
| ---------------------------------- | ----------------- | ---------- |
| `completions.algorithm`            | string            | `"prefix"` |
| `completions.sort`                 | string            | `"smart"`  |
| `completions.case_sensitive`       | bool              | `false`    |
| `completions.quick`                | bool              | `true`     |
| `completions.partial`              | bool              | `true`     |
| `completions.persistent_menus`     | bool              | `false`    |
| `completions.use_ls_colors`        | bool              | `true`     |
| `completions.cache_size`           | int               | `100`      |
| `completions.external.enable`      | bool              | `true`     |
| `completions.external.max_results` | int               | `100`      |
| `completions.external.completer`   | closure 或 `null` | `null`     |

- `algorithm` 是 `"prefix"`（从开头匹配）、`"substring"`（在任意位置匹配）或 `"fuzzy"`。
- `sort` 是 `"smart"` 或 `"alphabetical"`。`"smart"` 对 `prefix` 和 `substring` 按字母顺序排序，对 `fuzzy` 按匹配得分排序。
- `quick: true` 会在不打开菜单的情况下填入唯一剩下的建议。
- `partial: true` 会填入所有建议共有的部分。某个目录中有 `apple`、`apricot` 和 `apron` 时，在 `ls a` 之后按 <kbd>Tab</kbd> 会填入 `ap`。
- `persistent_menus: true` 会在你删除文本或清空该行时让菜单（包括历史菜单）保持打开。菜单何时关闭见[菜单](./line_editor.md)。
- `use_ls_colors` 用 `LS_COLORS` 为文件和目录建议着色。
- `external.enable: false` 会阻止 Nushell 在 `PATH` 中搜索命令名，这在 `PATH` 包含慢速文件系统时很有帮助。`external.max_results` 限制它收集的数量。
- `external.completer` 是一个补全外部命令参数的闭包。见[外部补全](./custom_completions.md)。

### `completions.cache_size`

Nushell 会记住它为光标之前的文本（例如 `ls ap`）计算出的建议，并在下次补全相同文本时复用它们，而不必再次读取目录或命令列表。`cache_size` 是它保留多少个这样的结果。缓存满时，最久未使用的那个会被丢弃。`0` 关闭缓存，因此每次补全都要重新计算。

缓存从一个提示符持续到下一个提示符。当任何可能改变答案的东西发生变化时，Nushell 会清空它：

- 当前目录，或其中的文件
- `PATH`
- 命令集合，例如在你定义或导入某个命令之后
- `$env.config`

来自[自定义补全器](./custom_completions.md)和 `completions.external.completer` 的答案也以同样方式缓存。因此，一个列出会自行变化的数据（例如 Git 分支）的补全器，在上述某种变化发生之前可能显示旧列表。运行 `@interactive` 命令的补全器永远不会被缓存。见[交互式补全器](./custom_completions.md)。

## 终端集成

| 设置                                       | 类型             | 默认值                     |
| ------------------------------------------ | ---------------- | -------------------------- |
| `use_kitty_protocol`                       | bool             | `false`                    |
| `shell_integration.osc2`                   | bool             | `true`                     |
| `shell_integration.osc7`                   | bool             | `true`，Windows 上 `false` |
| `shell_integration.osc8`                   | bool             | `true`                     |
| `shell_integration.osc9_9`                 | bool             | `false`，Windows 上 `true` |
| `shell_integration.osc133`                 | bool             | `true`                     |
| `shell_integration.osc633`                 | bool             | `true`                     |
| `shell_integration.reset_application_mode` | bool             | `true`                     |
| `bracketed_paste`                          | bool             | `true`                     |
| `use_ansi_coloring`                        | bool 或 `"auto"` | `"auto"`                   |

其中每一项都会让 Nushell 发送终端必须能理解的转义序列。请关掉你的终端不支持的那些。行编辑器章节中的[终端集成](./line_editor.md)有更多细节。

- `use_kitty_protocol` 开启 Kitty 键盘协议，它让终端能够报告那些本来看起来一样的键，例如 <kbd>Ctrl</kbd>+<kbd>I</kbd> 和 <kbd>Tab</kbd>。
- `osc2` 把窗口或标签页标题设为当前目录和正在运行的命令。
- `osc7` 告诉终端当前目录，以便新标签页或窗口能在那里打开。`osc9_9` 对 ConEmu 和 Windows Terminal 做同样的事。
- `osc8` 让 [`ls`](/commands/docs/ls.md) 输出中的文件名可点击。见 [`ls.clickable_links`](#ls)。
- `osc133` 标记提示符、命令及其输出的开始和结束位置，并报告退出码，供能在提示符之间跳转或选中某条命令输出的终端使用。`osc633` 发送相同标记的 VS Code 变体。
- `reset_application_mode` 在每条命令之后发送 `ESC[?1l`，这能在 SSH 到一台更改了光标键模式的主机之后保持方向键可用。
- `bracketed_paste` 让你粘贴多行而不必在每行到达时就运行它。它在 Windows 上不受支持。

### `use_ansi_coloring`

`true` 始终为输出着色，`false` 从不着色。`"auto"` 依据 `FORCE_COLOR`、`NO_COLOR`、`CLICOLOR`、`TERM` 以及标准输出是否为终端来决定，顺序如[开启和关闭颜色](./coloring_and_theming.md)中所述。

没有颜色时，错误信息会用普通 ASCII 字符而不是画线字符来绘制。

[`config use-colors`](/commands/docs/config_use-colors.md) 运行该检查并把答案作为 `bool` 返回。请在你自己的命令中使用它，而不要读取 `$env.config.use_ansi_coloring`，后者可能保存 `"auto"`：

```nu
def warn [msg: string] {
    if (config use-colors) { print $"(ansi yellow)($msg)(ansi reset)" } else { print $msg }
}
```

对 `$env.config.use_ansi_coloring` 的更改会立即生效。不过，Nushell 是从会话的全局环境读取环境变量，而不是从当前作用域读取。在 `config.nu` 或 `env.nu` 中对 `FORCE_COLOR`、`NO_COLOR`、`CLICOLOR` 或 `TERM` 所做的更改会生效。在提示符下所做的更改从下一条命令行开始生效。在脚本内、用 `nu -c` 或用 [`with-env`](/commands/docs/with-env.md) 所做的更改不会改变答案。终端检查看的是 Nushell 自己的标准输出，因此无论其结果是否被管道传递，`config use-colors` 都给出相同答案。

## 错误

| 设置                                | 类型   | 默认值    |
| ----------------------------------- | ------ | --------- |
| `error_style`                       | string | `"fancy"` |
| `error_lines`                       | int    | `1`       |
| `display_errors.exit_code`          | bool   | `false`   |
| `display_errors.termination_signal` | bool   | `true`    |

### `error_style`

- `"fancy"` 绘制错误周围的源代码，并用画线字符指出问题所在。
- `"nested"` 类似 `"fancy"`，并把相关错误嵌套显示在主要错误之下。
- `"plain"` 用普通句子描述错误及其位置，更适合屏幕阅读器。
- `"short"` 把错误打印在一行上。

[`nu --error-style`](./configuration.md) 为一次 `nu -c` 运行设置样式。对于脚本和 REPL，请在配置中设置 `error_style`。

### `error_lines`

`"fancy"` 和 `"nested"` 错误在出错行上下显示多少行源代码。`0` 只显示错误所指的代码，而不显示该行其余部分。该值必须为 `0` 或更大。`"plain"` 错误始终显示一行上下文，`"short"` 错误不显示。

### `display_errors`

`exit_code: true` 让 Nushell 在外部命令以非零码退出时打印错误。为 `false` 时，你只看到命令自身打印的内容。无论哪种方式，失败都会停止管道和脚本的其余部分。核心转储始终会被报告，`SIGPIPE` 永远不会被当作错误。

`termination_signal: true` 让 Nushell 在信号终止外部命令时打印错误。

## 表格

| 设置                          | 类型          | 默认值                                                     |
| ----------------------------- | ------------- | ---------------------------------------------------------- |
| `table.mode`                  | string        | `"rounded"`                                                |
| `table.index_mode`            | string        | `"always"`                                                 |
| `table.show_empty`            | bool          | `true`                                                     |
| `table.padding`               | record 或 int | `{left: 1, right: 1}`                                      |
| `table.trim`                  | record        | `{methodology: "wrapping", wrapping_try_keep_words: true}` |
| `table.header_on_separator`   | bool          | `false`                                                    |
| `table.abbreviated_row_count` | int 或 `null` | `null`                                                     |
| `table.footer_inheritance`    | bool          | `false`                                                    |
| `table.missing_value_symbol`  | string        | 叉号标记（U+274E）                                         |
| `table.batch_duration`        | duration      | `1sec`                                                     |
| `table.stream_page_size`      | int           | `1000`                                                     |
| `footer_mode`                 | string 或 int | `25`                                                       |

`table.mode` 设置边框样式。[表格边框](./coloring_and_theming.md)展示了各种样式，`table --list` 列出它们的名字。`nu --table-mode`（`-m`）为一次运行覆盖它，`table --theme` 为单个表格覆盖它。

### `table.index_mode`

- `"always"` 显示 `#` 列。
- `"never"` 隐藏它。
- `"auto"` 只对含有名为 `index` 的列的数据显示它。

当数据有 `index` 列且显示 `#` 列时，`#` 列显示该列的值而不是行号。设为 `"never"` 时，`index` 就是一个普通的列。

```nu
$env.config.table.index_mode = "auto"
[[name size]; [a 1] [b 2]]
# => ╭──────┬──────╮
# => │ name │ size │
# => ├──────┼──────┤
# => │ a    │    1 │
# => │ b    │    2 │
# => ╰──────┴──────╯
[[index name]; [x a] [y b]]
# => ╭───┬──────╮
# => │ # │ name │
# => ├───┼──────┤
# => │ x │ a    │
# => │ y │ b    │
# => ╰───┴──────╯
```

[`table --index false`](/commands/docs/table.md) 为单个表格隐藏该列，`table --index 1` 从 1 开始编号行。当 `index_mode` 隐藏该列时，两者都不会把它带回来。

### `table.show_empty`

为 `true` 时，空列表打印为一个写着 `empty list` 的小表格，空记录打印为写着 `empty record` 的小表格。为 `false` 时，它们什么都不打印。表格内部的空列表和记录始终显示为 `[list 0 items]` 和 `{record 0 fields}`。

### `table.padding`

单元格边框与其文本之间的空格数，分左侧和右侧。每侧都必须为 `0` 或更大。一个 int 会同时设置两侧：

```nu
$env.config.table.padding = 0
[[name size]; [a 1] [b 2]]
# => ╭─┬────┬────╮
# => │#│name│size│
# => ├─┼────┼────┤
# => │0│a   │   1│
# => │1│b   │   2│
# => ╰─┴────┴────╯
```

读回该设置始终得到一个记录，例如 `{left: 0, right: 0}`。

### `table.trim`

Nushell 如何处理比终端更宽的表格。该记录必须有一个 `methodology` 键，为 `"wrapping"` 或 `"truncating"`：

- `{methodology: "wrapping", wrapping_try_keep_words: true}` 把放不下的文本换行到更多行。设 `wrapping_try_keep_words: true` 时，它尽可能在词之间断行；设为 `false` 时，它在任意位置断行。
- `{methodology: "truncating", truncating_suffix: "..."}` 让每行保持一行，并剪掉放不下的文本，以 `truncating_suffix` 结尾。没有后缀或为 `null` 时，文本被剪掉且不加标记。

每种方法都会忽略另一种方法的键。如果你切换方法却没有给出该键，`wrapping_try_keep_words` 变为 `false`，`truncating_suffix` 变为空。

```nu
let row = [[name description]; [alpha "the quick brown fox jumps over the lazy dog"]]
$row | table --width 40
# => ╭───┬───────┬──────────────────────────╮
# => │ # │ name  │       description        │
# => ├───┼───────┼──────────────────────────┤
# => │ 0 │ alpha │ the quick brown fox      │
# => │   │       │ jumps over the lazy dog  │
# => ╰───┴───────┴──────────────────────────╯
$env.config.table.trim = {methodology: "truncating", truncating_suffix: "..."}
$row | table --width 40
# => ╭───┬───────┬──────────────────────────╮
# => │ # │ name  │       description        │
# => ├───┼───────┼──────────────────────────┤
# => │ 0 │ alpha │ the quick brown fox j... │
# => ╰───┴───────┴──────────────────────────╯
```

当列在收缩之后仍放不下时，Nushell 会尽可能多地显示，每列至少 10 个字符宽，或若内容更窄则与其内容同宽，并把其余列替换为一个 `...` 列。该标记不是 `truncating_suffix`：

```nu
[{name: alpha, size: 1234, owner: someone, modified: "2024-01-01", note: "long text here"}] | table --width 40
# => ╭───┬───────┬──────┬─────────┬─────╮
# => │ # │ name  │ size │  owner  │ ... │
# => ├───┼───────┼──────┼─────────┼─────┤
# => │ 0 │ alpha │ 1234 │ someone │ ... │
# => ╰───┴───────┴──────┴─────────┴─────╯
```

### `table.header_on_separator`

为 `true` 时，列名绘制在顶部边框中，有页脚时也绘制在底部边框中：

```nu
$env.config.table.header_on_separator = true
[[name size]; [a 1] [b 2]]
# => ╭─#─┬─name─┬─size─╮
# => │ 0 │ a    │    1 │
# => │ 1 │ b    │    2 │
# => ╰───┴──────┴──────╯
```

一列始终至少与它的名字一样宽。如果列名含有不是单列宽的字符，例如 CJK 字符、emoji 或换行符，名字会回到自己那一行。`markdown` 和 `restructured` 模式始终把名字保留在自己那一行，以便输出保持为合法标记。

### `table.abbreviated_row_count`

设为 int `n` 时，超过 `2n` 行的列表或表格会显示前 `n` 行和后 `n` 行，中间用一行 `...` 分隔。`#` 列对显示的行编号，因此它与它们在数据中的位置不一致。超过 `2n + 1` 个字段的记录也以同样方式缩短。`null` 显示每一行。

```nu
$env.config.table.abbreviated_row_count = 2
1..10
# => ╭───┬─────╮
# => │ 0 │   1 │
# => │ 1 │   2 │
# => │ 2 │ ... │
# => │ 3 │   9 │
# => │ 4 │  10 │
# => ╰───┴─────╯
```

[`table --abbreviated`](/commands/docs/table.md)（`-a`）为单个表格设置该数量。启用缩写时，Nushell 会在打印任何内容之前读取整个流，因此 `batch_duration` 和 `stream_page_size` 不适用，无止境的流什么都不打印。

### `footer_mode` 和 `table.footer_inheritance`

页脚在最后一行下面重复列名。`footer_mode` 决定表格何时获得页脚：

- `"always"` 和 `"never"` 顾名思义。
- 一个 int `n`，例如默认的 `25`，在表格有 `n` 行或更多时添加页脚。
- `"auto"` 在表格（计入表头行）的行数至少与终端行数一样多时添加页脚，这样表头就会滚出视野。

`table.footer_inheritance` 对嵌套表格很重要，如 [`table --expand`](/commands/docs/table.md) 所绘制的，以及终端有 100 列或更多时的默认显示。为 `false` 时，每个表格只计算自己的行数。为 `true` 时，一个表格也会把嵌套在其中的表格的行数计算在内，因此包裹长内层表格的短外层表格也会获得页脚。

### `table.missing_value_symbol`

当行没有某列的值时，表格在单元格中显示什么。默认是叉号 emoji U+274E。它的颜色来自 `color_config.empty`。`null` 值不同，显示为空单元格。

```nu
$env.config.table.missing_value_symbol = "-"
[{name: a, size: 1} {name: b}]
# => ╭───┬──────┬──────╮
# => │ # │ name │ size │
# => ├───┼──────┼──────┤
# => │ 0 │ a    │    1 │
# => │ 1 │ b    │  -   │
# => ╰───┴──────┴──────╯
```

### `table.batch_duration` 和 `table.stream_page_size`

Nushell 分批打印列表，作为单独的表格，以便在流结束之前慢速流的行就能显示出来。一批在拥有 `stream_page_size` 行时或从它开始起经过 `batch_duration` 时结束，以先到者为准。`stream_page_size` 必须在 1 到 65535 之间。

已经完整的列表也按 `stream_page_size` 拆分。用默认值，1500 行的列表打印为一个 1000 行的表格和一个 500 行的表格，二者的列宽可能不同。[`collect`](/commands/docs/collect.md) 不改变这一点。

```nu
$env.config.table.stream_page_size = 2
1..5
# => ╭───┬───╮
# => │ 0 │ 1 │
# => │ 1 │ 2 │
# => ╰───┴───╯
# => ╭───┬───╮
# => │ 2 │ 3 │
# => │ 3 │ 4 │
# => ╰───┴───╯
# => ╭───┬───╮
# => │ 4 │ 5 │
# => ╰───┴───╯
```

## 日期、文件大小和数字

| 设置                     | 类型             | 默认值     |
| ------------------------ | ---------------- | ---------- |
| `datetime_format.normal` | string 或 `null` | `null`     |
| `datetime_format.table`  | string 或 `null` | `null`     |
| `filesize.unit`          | string           | `"metric"` |
| `filesize.show_unit`     | bool             | `true`     |
| `filesize.precision`     | int 或 `null`    | `1`        |
| `duration_max_unit`      | string           | `"wk"`     |
| `float_precision`        | int              | `2`        |

### `datetime_format`

`normal` 格式化单独打印的日期以及字符串插值中的日期。`table` 格式化表格、列表和记录内部的日期。每一个都是 [`format date`](/commands/docs/format_date.md) 使用的格式字符串；`format date --list` 列出各说明符。Nushell 无法使用的格式字符串会打印为 `Invalid format string` 后跟该字符串。

为 `null` 时，单独一个日期打印为 RFC 2822 日期后跟它是多久以前，例如 `Tue, 2 Jan 2024 03:04:05 +0000 (2 years ago)`，而表格中的日期只打印相对部分，例如 `2 years ago`。

```nu
$env.config.datetime_format.normal = "%Y-%m-%d %H:%M"
2024-01-02T03:04:05Z
# => 2024-01-02 03:04
$env.config.datetime_format.table = "%Y-%m-%d"
[2024-01-02T03:04:05Z]
# => ╭───┬────────────╮
# => │ 0 │ 2024-01-02 │
# => ╰───┴────────────╯
```

[`into string`](/commands/docs/into_string.md) 和 [`format date`](/commands/docs/format_date.md) 不使用这些设置。

### `filesize`

`filesize.unit` 是 `"metric"`（默认）、`"binary"` 或一个固定单位。`"metric"` 按 1000 的幂为每个值挑选单位（kB、MB、GB），`"binary"` 按 1024 的幂（KiB、MiB、GiB）。固定单位用该单位显示每个值，是 `"B"`、`"kB"`、`"MB"`、`"GB"`、`"TB"`、`"PB"`、`"EB"`、`"KiB"`、`"MiB"`、`"GiB"`、`"TiB"`、`"PiB"` 或 `"EiB"` 之一。名称区分大小写。

`filesize.precision` 是小数位数。多余的数字被截掉而不是四舍五入，因此 1,999,999 字节显示为 `1.9 MB`。以字节为单位的值永远不带小数。`null` 显示每一位有效数字。该值不能为负。

`filesize.show_unit: false` 省略单位。请配合固定单位使用，因为用 `"metric"` 或 `"binary"` 时数字不再说明它们处于哪个单位。

```nu
[1_999_999b 1_000b 500b]
# => ╭───┬────────╮
# => │ 0 │ 1.9 MB │
# => │ 1 │ 1.0 kB │
# => │ 2 │  500 B │
# => ╰───┴────────╯
$env.config.filesize.precision = null
[1_999_999b 1_000b 500b]
# => ╭───┬─────────────╮
# => │ 0 │ 1.999999 MB │
# => │ 1 │        1 kB │
# => │ 2 │       500 B │
# => ╰───┴─────────────╯
$env.config.filesize = {unit: "kB", show_unit: false, precision: 1}
[1_999_999b 1_000b 500b]
# => ╭───┬─────────╮
# => │ 0 │ 1,999.9 │
# => │ 1 │     1.0 │
# => │ 2 │     0.5 │
# => ╰───┴─────────╯
```

### `duration_max_unit`

打印时长时使用的最大单位。Nushell 把时长从该单位往下拆分为各单位。取值有 `"wk"`、`"day"`、`"hr"`、`"min"`、`"sec"`、`"ms"`、`"us"`（也写作 `"µs"`）和 `"ns"`。

```nu
365day
# => 52wk 1day
$env.config.duration_max_unit = "day"
[365day 90min]
# => ╭───┬───────────╮
# => │ 0 │    365day │
# => │ 1 │ 1hr 30min │
# => ╰───┴───────────╯
```

[`into string`](/commands/docs/into_string.md) 也使用该设置。

### `float_precision`

表格、列表和记录中浮点数的小数位数。Nushell 四舍五入到该位数并用零补齐。单独打印的浮点数显示它的所有数字。

```nu
[3.14159 2.0]
# => ╭───┬──────╮
# => │ 0 │ 3.14 │
# => │ 1 │ 2.00 │
# => ╰───┴──────╯
3.14159
# => 3.14159
```

## `ls`

| 设置                 | 类型 | 默认值 |
| -------------------- | ---- | ------ |
| `ls.use_ls_colors`   | bool | `true` |
| `ls.clickable_links` | bool | `true` |

`ls.use_ls_colors` 用 `LS_COLORS` 环境变量为 [`ls`](/commands/docs/ls.md) 输出中的文件名着色。为 `false` 时，Nushell 不为它们使用 `LS_COLORS`。见[`ls` 命令的 `LS_COLORS` 颜色](./coloring_and_theming.md)。

`ls.clickable_links` 让 `ls` 输出中的每个文件名成为指向该文件的 OSC 8 超链接，支持 OSC 8 的终端可让你点击它。链接目标是该文件绝对路径的 `file://` URL，例如 `file:///home/me/notes.txt`。

这两个设置涵盖的范围不止 `ls`。绘制表格时，Nushell 会为管道的元数据标记为保存路径的每一列着色并加链接：`ls` 的 `name` 列、[`du`](/commands/docs/du.md) 和 [`which`](/commands/docs/which.md) 的 `path` 列，以及使用 `sqlite` 历史格式时 [`history`](/commands/docs/history.md) 的 `cwd` 列。`where`、`select` 和 `sort-by` 等过滤器会保留元数据，因此它们的输出保留链接。要标记你自己的数据的某一列，请使用 [`metadata set --path-columns`](/commands/docs/metadata_set.md)：

```nu
[[file size]; [notes.txt 0b]] | metadata set --path-columns [file]
# => ╭───┬───────────┬──────╮
# => │ # │   file    │ size │
# => ├───┼───────────┼──────┤
# => │ 0 │ notes.txt │  0 B │
# => ╰───┴───────────┴──────╯
```

只有以下全部成立时，Nushell 才会添加链接：

- `ls.clickable_links` 和 `shell_integration.osc8` 都为 `true`。
- `ls.use_ls_colors` 为 `true` 且输出带颜色（见 [`use_ansi_coloring`](#use-ansi-coloring)）。
- 未设置 `SSH_CLIENT` 环境变量。Nushell 在 SSH 会话中会省略链接，因为它们在其中不起作用。
- 文件存在。

## 提示符与高亮

| 设置                               | 类型   | 默认值   |
| ---------------------------------- | ------ | -------- |
| `render_right_prompt_on_last_line` | bool   | `false`  |
| `highlight_resolved_externals`     | bool   | `false`  |
| `color_config`                     | record | 内置主题 |

`render_right_prompt_on_last_line: true` 把右提示符绘制在多行左提示符的最后一行而不是第一行。见[提示符配置与着色](./coloring_and_theming.md)。

`highlight_resolved_externals: true` 在 Nushell 于 `PATH` 上找到该命令时，用 `color_config.shape_external_resolved`（默认 `light_yellow_bold`）为提示符下的外部命令名着色，这样你在按 <kbd>Enter</kbd> 之前就能发现拼写错误。为 `false` 时，每个外部命令名都用 `shape_external`。该设置默认关闭，因为在你输入时在 `PATH` 上查找名称会拖慢高亮。

`color_config` 设置输出值、语法高亮和界面各部分的颜色。它是一个自由格式的记录，因此赋值整个记录会替换掉全部内容；请改为更改单个条目，例如 `$env.config.color_config.string = "red"`。见[着色与主题](./coloring_and_theming.md)。

## 钩子、键绑定、菜单和缩写

| 设置                      | 类型                    | 默认值                                                        | 文档                       |
| ------------------------- | ----------------------- | ------------------------------------------------------------- | -------------------------- |
| `hooks.pre_prompt`        | list                    | `[]`                                                          | [钩子](./hooks.md)         |
| `hooks.pre_execution`     | list                    | `[]`                                                          | [钩子](./hooks.md)         |
| `hooks.env_change`        | record                  | `{}`                                                          | [钩子](./hooks.md)         |
| `hooks.display_output`    | string、closure、`null` | `"if (term size).columns >= 100 { table -e } else { table }"` | [钩子](./hooks.md)         |
| `hooks.command_not_found` | closure 或 `null`       | `null`                                                        | [钩子](./hooks.md)         |
| `keybindings`             | list                    | Nushell 的菜单和历史搜索键绑定                                | [键绑定](./line_editor.md) |
| `menus`                   | list                    | 补全、IDE 补全、历史和帮助菜单                                | [菜单](./line_editor.md)   |
| `abbreviations`           | record                  | `{}`                                                          | [缩写](./line_editor.md)   |

`keybindings`、`menus`、各钩子列表、`hooks.env_change` 和 `abbreviations` 在赋值时会被整体替换。请如那些页面所示用 `++=` 或 [`merge`](/commands/docs/merge.md) 向其中追加，以保留已有的条目。

## 插件

| 设置                           | 类型     | 默认值  |
| ------------------------------ | -------- | ------- |
| `plugins`                      | record   | `{}`    |
| `plugin_gc.default.enabled`    | bool     | `true`  |
| `plugin_gc.default.stop_after` | duration | `10sec` |
| `plugin_gc.plugins`            | record   | `{}`    |

`plugins` 按插件名保存每个插件的设置（见[插件配置](./plugins.md)）。给它赋值整个记录会替换所有插件的设置。`plugin_gc` 决定 Nushell 何时停止已空闲的插件。见[插件垃圾回收器](./plugins.md)。

## `explore` 和 `tui`

`explore` 保存 [`explore`](/commands/docs/explore.md) 查看器的颜色，`tui` 保存 [`tui`](./tui.md) 命令的颜色和 `border_type`。二者都是自由格式的，因此赋值整个记录会替换它。见 [`explore` 配置](./explore.md) 和[为 `tui` 命令设置主题](./tui.md)。
