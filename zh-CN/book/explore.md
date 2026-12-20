# `explore`

[`explore`](/commands/docs/explore.md) 是一个表格分页器，类似于 `less`，但面向结构化数据。把任意值用管道传给它，就可以滚动浏览、深入查看嵌套的记录和表格、搜索，并对你正在查看的内容运行 Nushell 命令。

## 签名

`> explore --head <bool> --index --tail --peek`

### 参数

- `--head <bool>`：显示或隐藏列标题（默认 `true`）
- `--index, -i`：查看列表时显示行索引
- `--tail, -t`：视口初始滚动到底部
- `--peek, -p`：退出时输出光标所在单元格的值

## 快速开始

```nu
ls | explore -i
```

![explore-ls-png](https://user-images.githubusercontent.com/20165848/207849604-421312e3-537f-4b2e-b83e-f1f83f2a79d5.png)

还有几种启动方式：

```nu
# 浏览系统主机信息记录
sys host | explore

# 浏览不带列名的 ls 输出
ls | explore --head false

# 从长列表的末尾开始
help commands | explore --tail

# 浏览一个 JSON 文件，退出时保存你当时正在查看的部分
open file.json | explore --peek | to json | save part.json
```

输入决定了首个视图：

- 列表或表格以表格形式打开。
- 记录以转置形式打开，键沿第一列向下排列。
- 单个普通值，例如数字、单行字符串或只有一项的列表，以纯文本形式打开。只有一个字段且该字段是普通值的记录也以同样方式打开，并只显示该值。
- 含多行的字符串以一列、每行一条的表格形式打开。
- 二进制数据和字节流以[十六进制视图](#查看二进制数据)打开。
- 没有输入，或空列表、空记录，则打开帮助页面。

## 移动浏览

| 按键                                                           | 动作                                         |
| -------------------------------------------------------------- | -------------------------------------------- |
| 方向键，或 `h` `j` `k` `l`                                     | 移动光标                                     |
| `Ctrl+p` / `Ctrl+n`                                            | 向上 / 向下移动（Emacs 风格）                |
| `PageUp` / `PageDown`、`Ctrl+b` / `Ctrl+f`、`Alt+v` / `Ctrl+v` | 向上 / 向下翻页                              |
| `Home` / `End`，或 `g` / `G`                                   | 跳到第一行 / 最后一行                        |
| `Enter` 或 `i`                                                 | 进入光标模式；在光标模式下深入查看所选单元格 |
| `Esc` 或 `q`                                                   | 退出光标模式；否则返回上一层，在顶层则退出   |
| `t`                                                            | 转置（行列互换），在视图模式下               |
| `e`                                                            | 展开（显示所有嵌套数据）                     |
| `Ctrl+C`、`Ctrl+D` 或 `Ctrl+Q`                                 | 从任何视图退出，即便正在输入命令或搜索       |

`explore` 以 _视图_ 模式启动（状态栏显示 `VIEW`），此时方向键滚动表格。按 `Enter`（或 `i`）切换到 _光标_ 模式（状态栏显示 `EDIT`），此时方向键让光标在单元格之间移动。在存放记录或列表的单元格上再按一次 `Enter`，会在新视图中打开它，这样你就能逐层深入嵌套数据。按 `Esc` 退出光标模式，再按一次则返回上一层。

## 搜索

按 `/` 向前搜索，或按 `?` 向后搜索。随着你的输入，视图会跳到第一个匹配并高亮屏幕上的匹配项。`Enter` 保留该查询，之后 `n` 和 `N` 移动到下一个和上一个匹配，到两端会回绕。底部的命令栏会显示查询和类似 `[2/5]` 的计数器。向后搜索从最后一个匹配开始，`n` 向上移动。

`Esc` 关闭提示并丢弃你输入的内容，但用 `Enter` 保留的最后一个查询仍供 `n` 和 `N` 使用。空提示下按 `Backspace` 也会关闭它。当 `Enter` 找不到任何内容时，命令栏会显示 `Pattern not found:` 和该查询。

搜索是区分大小写的普通子串匹配，不是正则表达式，因此 `/alp` 能找到 `alphabet` 但找不到 `Alpha`。在表格中，它分别测试每个列名和每个单元格。在文本中，例如帮助页面或普通值，它逐行测试。十六进制视图无法搜索。

## 命令

[`explore`](/commands/docs/explore.md) 带有几个内置命令。按 `:` 然后输入命令名称：

| 命令                 | 动作                          |
| -------------------- | ----------------------------- |
| `:help`、`:h`        | 显示帮助页面                  |
| `:try`               | 在当前数据上打开交互式 REPL   |
| `:nu <cmd>`          | 在当前数据上运行 Nushell 命令 |
| `:table`             | 在新表格视图中打开当前值      |
| `:expand`、`:e`      | 展开所有嵌套数据后显示当前值  |
| `:q`、`:quit`、`:q!` | 退出 `explore`                |

在你输入命令时，`Left` 和 `Right` 移动光标，`Up` 和 `Down` 调出本次 `explore` 会话中此前运行过的命令。`Esc`，或空行上的 `Backspace`，会关闭命令行。未知名称会显示 `Error: command "foo" was not recognized`。

`:table` 和 `:expand` 作用于当前值，也就是光标模式下的所选单元格，或视图模式下你正在查看的整张表格。两者都会在当前视图之上打开一个新视图，`Esc` 会返回。

`:table` 把该值显示为可以在其中移动的表格，即便它是字符串这样的普通值。`:expand`（`e` 键也会运行它）把该值按文本绘制，就像 [`table --expand`](/commands/docs/table.md) 那样。每个嵌套的列表和记录都会按 `$env.config.table.mode` 所设的样式，在单元格内完整绘制。

`:nu` 把当前值用管道传给你给出的命令，例如 `:nu where size > 1kb | get name`。命令在后台运行，其输出作为一个新视图打开，随着行的到达逐步填充。运行时状态栏显示一个转圈指示器，之后显示行数。`Esc` 关闭该视图并返回。命令运行在你的会话的一个副本上，因此它定义的变量之后就不存在了。`:nu` 和 `:try` 会拒绝包含作为独立单词的 `clear`、`explore`、`exit` 或 `nu` 的命令。`:nu` 随后报告 `Command failed: Command ignored`，而 `:try` 报告一个以 `Command ignored` 结尾的错误。

## 查看二进制数据

当输入是二进制数据时，`explore` 会显示十六进制转储而不是表格。每行有其首字节的偏移量、接下来十六个字节的十六进制，以及同样这些字节对应的字符：

```nu
0x[48 65 6c 6c 6f 2c 20 4e 75 21 00 09 0a 7f c3 a9] | explore
# =>  00000000 │ 4865 6c6c 6f2c 204e 7521 0009 0a7f c3a9 │ Hello, Nu!0__•××
```

在字符列中，可打印的 ASCII 字符表示其自身，`0` 是空字节，`_` 是空格以外的空白（如制表符或换行），`•` 是其他任何 ASCII 控制字符，`×` 是 ASCII 之外的字节。

字节流也会以十六进制视图打开，即便它装的是文本。这包括外部命令的输出，以及用 [`open`](/commands/docs/open.md) 读取的文本文件：

```nu
^echo hi there | explore
# =>  00000000 │ 6869 2074 6865 7265 0a                  │ hi there_
```

要查看文本，先转换它，例如用 [`lines`](/commands/docs/lines.md) 或 [`decode`](/commands/docs/decode.md)。`explore` 在显示任何内容之前会把整个流读入内存。

在十六进制视图中，方向键滚动，没有光标模式。输入 `:q` 或按 `Ctrl+C` 退出。

## 配置

`explore` 的颜色在 `$env.config.explore` 中配置。每个取值都与 [`color_config`](coloring_and_theming.md) 的形式相同：颜色名、`#RRGGBB` 十六进制代码，或 `{fg, bg, attr}` 记录。例如：

```nu
$env.config.explore = {
    selected_cell: { bg: light_blue }
    highlight: { fg: black, bg: yellow }
    title_bar_text: { fg: white }
    title_bar_background: { bg: blue }
    status: {
        success: { fg: black, bg: green }
        error: { fg: white, bg: red }
    }
    try: { reactive: false }
}
```

以下是支持的键。没有默认值的键使用终端自身的颜色：

| 键                                           | 效果                                                                   | 默认值                      |
| -------------------------------------------- | ---------------------------------------------------------------------- | --------------------------- |
| `selected_cell`                              | 光标模式下光标所在的单元格                                             | `{ bg: light_blue }`        |
| `highlight`                                  | 搜索匹配                                                               | `{ fg: black, bg: yellow }` |
| `title_bar_text`、`title_bar_background`     | 顶部的标题栏                                                           | 无                          |
| `status_bar_text`、`status_bar_background`   | 倒数第二行的状态栏，显示模式和位置                                     | 无                          |
| `command_bar_text`、`command_bar_background` | 底部的命令栏，你在此输入 `:` 命令和搜索                                | 无                          |
| `status.success`                             | 某个 `:` 命令打开视图之后，该命令的名称                                | `{ fg: black, bg: green }`  |
| `status.error`                               | 错误消息，例如未知命令或失败的 `:nu` 命令                              | `{ fg: white, bg: red }`    |
| `try.reactive`                               | 为 `true` 时，`:try` 会在你输入时重新运行命令，而不是在 `Enter` 时运行 | `false`                     |

运行 `config nu --doc` 可以查看每个键的文档。

## 示例

### 查看值

```nu
$nu | explore --peek
```

![explore-peek-gif](https://user-images.githubusercontent.com/20165848/207854897-35cb7b1d-7f7d-4ae2-9ec8-df19ac04ac99.gif)

### `:try` 命令

`:try` 会在结果窗格上方打开一个命令行。输入命令并按 `Enter` 即可在当前值上运行它，或设置 `try.reactive` 让它随输入运行。错误显示在命令栏中。`:try <command>` 打开该视图并立即运行那条命令。命令行接受输入的字符和 `Backspace`，但不能移动光标。

`Tab` 或 `Down` 进入结果，在那里常用的按键都有效，包括用 `Enter` 进入光标模式。在最上面一行按 `Tab`、`Esc` 或 `Up` 会回到命令行。在命令行中按 `Esc` 会关闭 `:try`。

![explore-try-gif](https://user-images.githubusercontent.com/20165848/208159049-0954c327-9cdf-4cb3-a6e9-e3ba86fde55c.gif)

#### 用 `$nu` 保留所选的值

记住你可以将它与 `--peek` 结合使用。从 `:try` 退出会输出光标模式下光标所在的结果单元格，否则输出整个结果。

![explore-try-nu-gif](https://user-images.githubusercontent.com/20165848/208161203-96b51209-726d-449a-959a-48b205c6f55a.gif)

## 浏览你的配置

[`explore config`](/commands/docs/explore_config.md) 会把你当前的 `$env.config` 作为一棵树打开，旁边带一个编辑器窗格。编辑器窗格显示所选键的路径、类型和值，以及来自 `config nu --doc` 的该键文档。

在树中，方向键或 `j`/`k` 移动，`Right`/`Left`（或 `l`/`h`）展开和折叠节点，`Space` 切换它。`Home`、`End`、`PageUp` 和 `PageDown` 在列表中跳转。按 `/` 或 `Ctrl+F` 并输入，可以把树过滤到路径包含该文本的键，忽略大小写。`Enter` 保留过滤，`Esc` 清除它。

在某个值上按 `Enter` 开始编辑它，`Tab` 在树和编辑器窗格之间切换，在编辑器窗格中 `Enter` 或 `e` 开始编辑。在编辑器中 `Enter` 会添加一行，所以按 `Ctrl+S` 或 `Alt+Enter` 把编辑应用到树，或按 `Esc` 取消。文本按旧值的类型读取：字符串按纯文本，数字或 `true`/`false` 按对应类型，记录或列表按 JSON。`explore config` 会以解析错误拒绝无效 JSON。

编辑之后，在你不再编辑某个值时再按一次 `Ctrl+S` 暂存改动之前，`q` 不会退出，并显示 "Unsaved changes!"。当 `explore config` 退出时，你应用到树的每个编辑都会写入运行会话中的 `$env.config`。树中保存的是 JSON，它没有闭包、时长、文件大小或日期。它把闭包和日期显示为字符串，把时长和文件大小显示为纳秒和字节的普通数字。应用改动时它们都会恢复各自的 Nushell 类型。

用管道传入输入会把 `explore config` 切换成 JSON 查看器。输入必须是 JSON 文本，所以用 `open --raw` 或 `to json`，而不是用管道传入表格或记录。`--use-example-data`（`-e`）改为加载内置的示例配置。两者都不会触碰 `$env.config`。`Ctrl+S` 把整个文档以缩进 JSON 保存到 `--output`（`-o`）指定的文件，或当前目录下的 `output.json`。在编辑配置时使用 `--output` 是 `Invalid flag combination` 错误。

```nu
# 浏览并编辑正在运行的配置
explore config

# 以树的形式浏览任意 JSON 数据，并用 Ctrl+S 保存编辑
open --raw data.json | explore config --output edited.json

# 用示例数据试用编辑器
explore config --use-example-data

# 不启动 TUI 而打印树
open --raw data.json | explore config --tree
```

## 构建正则表达式

[`explore regex`](/commands/docs/explore_regex.md) 会打开一个交互式编辑器，用于在示例文本上构建和测试正则表达式。用管道传入的文本会填充测试字符串窗格。其上方的模式窗格只有一行，测试字符串中的每个匹配都会被高亮，匹配数显示在窗格标题中。模式使用与 `=~` 相同的正则引擎，因此前后查找和反向引用都能用。按 `Ctrl+Q` 退出，模式窗格的文本会被返回：

```nu
let pattern = open notes.txt | explore regex
open notes.txt | lines | where $it =~ $pattern
```

`Tab` 在两个窗格之间切换，`Esc` 回到模式。`F1` 打开一份按主题分组的正则语法速查。用方向键或 `j`/`k` 在其中移动，用 `Left`/`Right`（或 `h`/`l`）横向滚动，按 `Enter` 把高亮的模式插入到光标处。`Esc`、`Tab` 或 `F1` 关闭它。`F2` 显示所有按键的列表，按任意键关闭该列表。

窗格使用 Emacs 风格的编辑按键：

| 按键                                     | 动作                                          |
| ---------------------------------------- | --------------------------------------------- |
| `Ctrl+A` / `Ctrl+E`                      | 行首 / 行尾                                   |
| `Ctrl+B` / `Ctrl+F`、`Alt+B` / `Alt+F`   | 后退 / 前进一个字符，或一个单词               |
| `Ctrl+K`、`Alt+U`                        | 删除到行尾，或删除到行首                      |
| `Alt+Backspace`、`Alt+D`                 | 删除光标之前，或之后的单词                    |
| `Ctrl+U` / `Ctrl+R`                      | 撤销 / 重做                                   |
| `Ctrl+V` 或 `Ctrl+Y`                     | 从剪贴板粘贴                                  |
| `Enter` 或 `Ctrl+J`、`Ctrl+N` / `Ctrl+P` | 在测试字符串中添加一行，或移动到下一 / 上一行 |

在国际键盘布局上用 AltGr 输入的字符，终端会将其报告为 `Ctrl`+`Alt` 组合，它们会作为文本插入。

## 构建你自己的界面

`explore` 是一个现成的查看器。要构建你自己的交互式界面，例如选择器、表单或仪表板，请参阅[用 `tui` 构建终端用户界面](tui.md)。
