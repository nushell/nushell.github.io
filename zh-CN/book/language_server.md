# 语言服务器

运行 `nu --lsp` 会启动 Nushell 内置的[语言服务器协议](https://microsoft.github.io/language-server-protocol/)（LSP）服务器。支持 LSP 的编辑器用它来在你输入时给错误加下划线、补全命令和路径、在悬停时显示命令的帮助、跳转到定义，以及跨文件重命名变量或自定义命令。服务器用 Nushell 自己的解析器分析你的代码，因此它报告的错误就是 `nu` 在运行脚本前会报告的错误。

语言服务器是默认构建的一部分（`lsp` [Cargo 特性](./installation.md)）。要在脚本运行时逐句调试，请改用调试器（参见[调试脚本](./debugging.md)）。

## 启动服务器

你不需要手动运行服务器。编辑器启动 `nu --lsp`，并通过进程的标准输入和输出与它通信。不需要其他参数。

在回应编辑器之前，服务器会加载与交互式会话相同的启动文件：插件注册表、`env.nu`、`config.nu` 以及自动加载目录。其中定义的自定义命令、别名和模块，以及已注册插件的命令，服务器全都知晓。它会补全它们、显示它们的帮助，并且不会把对它们的调用当作外部命令。在参数中加上 `-n`（`--no-config-file`）可改为从默认配置启动。其他启动标志，例如 `--config`、`--env-config`、`--plugin-config` 和 `--plugins`，也能与 `--lsp` 一起使用。

启动文件运行期间，[`$nu.is-lsp`](./special_variables.md#nu) 为 `true`。在此模式下 [`print`](/commands/docs/print.md) 写到 stderr，但外部命令的输出仍会进入 stdout，夹在编辑器从那里读取的协议消息之间。语言服务器启动时要跳过这类命令：

```nu
# 在 config.nu 中
if not $nu.is-lsp {
    ^echo "hello from config.nu"
}
```

服务器以每个文件自身所在目录作为当前目录来解析该文件。`use` 和 `source` 中的相对路径以及文件路径补全都从文件所在位置开始，而不是从编辑器启动的位置开始。

## 编辑器设置

### VS Code

[VS Code 的 Nushell 扩展](https://marketplace.visualstudio.com/items?itemName=TheNuProjectContributors.vscode-nushell-lang) 会为 `.nu` 文件启动 `nu --lsp`。

### Neovim

Neovim 0.11 及更高版本可以用内置的 LSP 客户端启动服务器。Neovim 为 `.nu` 文件设置 `nu` 文件类型：

```lua
vim.lsp.config('nushell', {
  cmd = { 'nu', '--lsp' },
  filetypes = { 'nu' },
  root_markers = { '.git' },
})
vim.lsp.enable('nushell')
```

Neovim 从该文件向上查找 `root_markers` 中的名称之一，并把找到的目录作为工作区文件夹发送给服务器。没有任何匹配时不发送文件夹，查找引用和重命名就只能看到当前文件。

### Helix

Helix 已自带配置好的服务器。它内置的 `languages.toml` 把 `.nu` 和 `.nuon` 文件设为 `nu` 语言，其语言服务器 `nu-lsp` 运行 `nu --lsp`。只要 `nu` 在你的 `PATH` 上就能工作。运行 `hx --health nu` 可查看 Helix 是否找到了它。

要修改参数或 `nu` 二进制文件，请在你自己的 `languages.toml` 中重新定义 `nu-lsp`，在 Linux 和 macOS 上该文件位于 `~/.config/helix/`，在 Windows 上位于 `%AppData%\helix\`。Helix 会把你的表与内置表合并，因此你省略的键（例如此处的 `command`）会保留其内置值。下面这样启动服务器时不加载你的配置文件：

```toml
[language-server.nu-lsp]
args = ["--lsp", "--no-config-file"]
```

### Zed

从 Zed 的扩展面板安装 Nu 扩展。它把 `.nu` 和 `.nuon` 文件设为 Nu 语言，并用它在你的 `PATH` 上找到的 `nu` 启动 `nu --lsp`。当 `PATH` 上没有 `nu` 时，它报告 `nu is not installed`。这里描述的是该[扩展](https://github.com/zed-extensions/nu) 的 0.0.10 版本。

要运行不同的 `nu` 或传递更多参数，请在 Zed 设置中覆盖 `nu` 语言服务器的二进制配置。扩展的 README 用它来加载一个更小的配置文件，而不是你完整的配置，因为大型配置会拖慢服务器。把 `<file>` 替换为该文件的路径：

```json
{
  "lsp": {
    "nu": {
      "binary": {
        "path": "nu",
        "arguments": ["--config", "<file>", "--lsp"]
      }
    }
  }
}
```

### 其他编辑器

任何带 LSP 客户端的编辑器都可以使用该服务器。把它配置为对 `.nu` 文件运行带 `--lsp` 参数的 `nu`，并确认它会发送工作区文件夹，如下一节所述。

## 编辑器发送什么

服务器在 stdin 和 stdout 上使用标准 LSP：每条 JSON-RPC 消息前都有一个 `Content-Length` 头。带 LSP 客户端的编辑器会处理这些细节，但当某个功能不工作时，以下几点很关键：

- 服务器从 `initialize` 请求的 `workspaceFolders` 字段读取项目目录。它忽略 `rootUri` 和 `rootPath`，因此只发送这两者的客户端无法获得工作区范围的搜索。之后的 `workspace/didChangeWorkspaceFolders` 通知会添加和移除文件夹。当文件的 URI 以某文件夹的 URI 开头时，该文件属于该文件夹。
- 编辑器为你编辑的文件发送 `textDocument/didOpen`、`didChange` 和 `didClose`。服务器请求增量变更，因此每个 `didChange` 只携带被编辑的范围。服务器基于发给它的文本工作，包括尚未保存的编辑。
- 服务器用 `$/progress` 通知报告工作区范围搜索的进度，并以 `window/logMessage` 通知发送警告。
- 服务器不为补全或签名帮助注册触发字符。大多数编辑器在你输入单词时会请求补全，但签名帮助是否无需你主动请求就出现取决于编辑器。

带一个工作区文件夹的 `initialize` 请求如下：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "processId": null,
    "capabilities": {},
    "workspaceFolders": [
      { "uri": "file:///home/me/project", "name": "project" }
    ]
  }
}
```

响应在 `capabilities` 中列出下面的功能，其 `serverInfo` 给出名称 `Nushell` 和 `nu` 的版本。

## 功能

| 功能       | LSP 方法                                                 |
| ---------- | -------------------------------------------------------- |
| 诊断       | `textDocument/publishDiagnostics`（由服务器发送）        |
| 补全       | `textDocument/completion`                                |
| 悬停       | `textDocument/hover`                                     |
| 签名帮助   | `textDocument/signatureHelp`                             |
| 转到定义   | `textDocument/definition`                                |
| 文档高亮   | `textDocument/documentHighlight`                         |
| 查找引用   | `textDocument/references`                                |
| 重命名     | `textDocument/prepareRename`，然后 `textDocument/rename` |
| 文档符号   | `textDocument/documentSymbol`                            |
| 工作区符号 | `workspace/symbol`                                       |
| 内嵌提示   | `textDocument/inlayHint`                                 |
| 语义标记   | `textDocument/semanticTokens/full`                       |

服务器没有格式化或代码操作功能。

### 诊断

每次打开或更改文件时，服务器都会解析它，并在 `textDocument/publishDiagnostics` 通知中发送发现的问题。解析错误成为 error，解析警告（例如调用已弃用的命令）成为 warning。这些就是 `nu` 在运行脚本前发现的问题：语法错误、未知标志、缺少参数、不存在的变量，以及解析器能检测到的类型不匹配。只在脚本运行时才出现的错误不会报告。在这个文件中：

```nu
ls --al
$greting
```

服务器报告两个错误：在 `--al` 上的 ``The `ls` command doesn't have flag `al`.`` 以及在 `$greting` 上的 `Variable not found.`。

诊断只有简短消息，没有 `nu` 打印的帮助文本和标签。本文件通过 `use` 或 `source` 导入的文件内部的问题，会报告在本文件上，位于其末尾。

### 补全

补全来自与 REPL 中 <kbd>Tab</kbd> 补全相同的引擎。它们包括命令、标志、文件和目录路径、`use` 之后的模块名、变量、单元格路径中记录的字段，以及运算符。[自定义补全](./custom_completions.md) 和 `config.nu` 中设置的外部补全器（`$env.config.completions.external.completer`）也同样适用。

每个条目都有一个种类，多数编辑器会显示为图标：

| 建议                        | 补全条目种类 |
| --------------------------- | ------------ |
| 内置命令                    | Function     |
| 自定义命令或插件命令        | Method       |
| 关键字，例如 `let` 或 `def` | Keyword      |
| 别名                        | Reference    |
| 外部命令                    | Interface    |
| 标志                        | Field        |
| 文件                        | File         |
| 目录                        | Folder       |
| 模块                        | Module       |
| 变量                        | Variable     |
| 单元格路径成员              | Property     |
| 运算符                      | Operator     |
| 字符串值，例如标志的可选值  | Value        |

选中一个命令会插入一个片段，每个位置参数有一个占位符。可选参数的占位符以 `?` 结尾，剩余（rest）参数的以 `...` 开头，代码块参数会得到花括号。条目的文档就是命令的帮助。补全 `str jo` 返回（省略了部分字段）：

```json
{
  "label": "str join",
  "labelDetails": { "description": "built-in" },
  "kind": 3,
  "detail": "Concatenate multiple strings into a single string, with an optional separator between each.",
  "insertTextFormat": 2,
  "textEdit": {
    "range": {
      "start": { "line": 1, "character": 0 },
      "end": { "line": 1, "character": 6 }
    },
    "newText": "str join ${1:separator?}"
  }
}
```

### 悬停

悬停显示什么取决于光标下的内容：

- 命令：其帮助以 Markdown 呈现，含描述、用法、标志、参数、输入和输出类型，以及示例。这涵盖内置、自定义和插件命令。
- 变量：其类型；如果它是常量且值能以文本显示（例如字符串或数字），还显示其值。否则悬停会说明变量是 `mutable` 还是 `immutable`，因此常量列表或记录会显示 `immutable`。
- 单元格路径，例如 `$person.name`：该字段的类型，以及当变量为常量且该字段能以文本显示时的值。
- 模块名：模块的文档注释。
- 外部命令：来自 `man` 的手册页。在 Windows 上，服务器改为运行 PowerShell 的 `help`。
- 其他任意表达式，例如字面量：其类型。

### 签名帮助

光标位于某命令的参数中时，签名帮助显示该命令的用法行，例如 `str join {flags} (separator)`，并描述每个参数。位置参数按顺序在前，标志跟随其后。活动参数是光标所在的位置参数，按它之前的位置参数个数计算。

### 转到定义

转到定义会跳转到：

- 自定义命令的主体
- 变量的声明，包括命令参数和闭包参数
- 模块的定义
- 对常量取单元格路径时，某字段的值

对于整个文件即一个模块的情况，例如 `overlay use lib.nu`，定义就是该文件的开头。定义可以位于当前文件用 `use` 或 `source` 导入的另一个文件中，无论该文件是否在编辑器中打开。内置命令、插件命令和外部命令都没有可跳转的定义。来自[标准库](./standard_library.md) 的命令也没有，它内置于 `nu`。对于标准库命令，服务器会记录一条警告并返回空结果。

### 文档高亮

文档高亮标记当前文件中光标下的变量、命令或模块出现的每一处，包括其定义。

### 查找引用

查找引用列出光标下的变量、命令或模块出现的每一处，包括其定义。

当文件位于工作区文件夹中时，服务器会搜索该文件夹下任意深度的每个 `.nu` 文件，以及编辑器中打开的文件。它只解析文本中包含该名称的文件，并在过程中报告进度（`Finding references ...`）。搜索有五秒的时间预算。超时后服务器停止，记录 `Workspace-wide search took too long!`，并返回到目前为止找到的引用。

当文件不在工作区文件夹中时，只搜索当前文件。

### 重命名

重命名需要两次请求。`textDocument/prepareRename` 检查光标下的内容并启动对每一处出现的搜索，`textDocument/rename` 把搜索结果转换为编辑。

只有你代码中定义的变量、自定义命令和模块可以重命名。对内置命令或任何其他没有定义的内容，准备阶段会报 `Definition not found. Not allowed to rename built-ins.`；对字面量或其他表达式，会报 `Rename only works for variable/command.`。

搜索覆盖与查找引用相同的文件，并以 `Preparing rename ...` 报告进度。它没有时间限制，但来自编辑器的任何其他消息都会中止它，例如悬停请求或按键触发的 `didChange`。此时服务器记录 `Workspace-wide search took too long!`，并以 `interrupted.` 结束进度报告。在搜索完成前到达的重命名请求会被拒绝并报 `Please wait for renaming preparation to complete.`，同时也会中止搜索。在中止的搜索之后做重命名只会编辑搜索停止前找到的内容，可能什么都没有。请重新开始重命名以搜索每个文件。

没有工作区文件夹时，只编辑当前文件。当命令定义在另一个文件中时，其定义会保留旧名称。

### 符号

文档符号列出文件中定义的自定义命令、变量和模块，作为一个扁平列表，命令在前。编辑器用它们生成大纲视图并跳转到某个符号。

工作区符号搜索编辑器中打开的文件以及它们用 `use` 或 `source` 导入的文件的符号，对查询做模糊匹配。查询不区分大小写，除非它含有大写字母。工作区文件夹中未打开也未导入的文件不会被搜索。

### 内嵌提示

内嵌提示是编辑器画在代码内部、不改变代码的简短标签。服务器会添加：

- 在 `let`、`mut` 或 `const` 声明的名称之后以及 `for` 循环变量之后的类型，除非代码已经有类型标注，例如 `let count: int = 0`，
- 赋值中变量之后的类型，例如 `$count += 1`，
- 你代码中定义的自定义命令的每个位置参数之前显示参数名，参数的类型和描述作为工具提示。

列表、记录和表格显示为 `list`、`record` 和 `table`，不带元素类型。内置或插件命令、标志以及剩余参数都不显示参数名。在展开参数（`...$args`）之后，不再显示更多参数名。对于这个文件：

```nu
def greet [name: string] { $"hello ($name)" }
let names = [Ada Grace]
$names | each {|n| greet $n }
```

编辑器会在 `names` 后显示 `: list`，在 `$n` 前显示 `name:`。

服务器在文件打开或更改时计算这些提示，并且无论编辑器请求哪个范围，始终返回整个文件的提示。

### 语义标记

多数编辑器用只看文本的语法文法给 Nushell 代码着色。这样的文法无法知道哪些多词名称（例如 `str join`）是单个命令，因此可能把第二个词着色为参数。语义标记专门覆盖这一种情况。服务器把对名称含多个单词的命令的每次调用（包括自定义命令，如 `git sync`，或标准库中的 `assert equal`）标记为 `function` 标记类型。名称以 `export` 或 `overlay` 开头的命令调用不会被标记，其他任何内容也不会，因此文件其余部分仍由文法着色。只支持全文档请求。

## 一次性 IDE 标志

在语言服务器出现之前，编辑器扩展通过五个命令行标志向 `nu` 询问某个文件的信息，`nu` 至今仍保留它们。每个标志解析一个文件，以 JSON 打印一个答案，然后退出。当前的 VS Code 扩展改用 `--lsp`，但这些标志便于从脚本快速检查，或用于没有 LSP 客户端的工具。

这五个标志都把要检查的文件作为最后一个参数并从磁盘读取，因此看不到编辑器中未保存的改动。它们只解析文件而不运行它。它们不加载 `env.nu`、`config.nu` 或插件注册表，因此你的自定义命令和插件命令是未知的，对它们的调用看起来像外部命令。标准库会被加载。`use` 和 `source` 中的相对路径从文件所在目录开始。如果文件无法读取，`--ide-goto-def`、`--ide-hover` 和 `--ide-check` 会打印 `File not found` 错误并以状态 1 退出，`--ide-complete` 不打任何消息以状态 1 退出，`--ide-ast` 不打印任何内容并以状态 0 退出。否则退出状态为 0，即便文件有错误。

`--ide-goto-def`、`--ide-hover` 和 `--ide-complete` 接受一个光标位置，即从文件开头算起、从 0 开始计数的字节偏移量。按行和列追踪光标的编辑器必须做转换，ASCII 之外的字符会占用多个字节。示例使用这个 `script.nu`，其中最后一行的 `$names` 起始于字节 70，`each` 在字节 79，对 `greet` 的调用在字节 89：

```nu
def greet [name: string] { $"hello ($name)" }
let names = [Ada Grace]
$names | each {|n| greet $n }
```

### `--ide-goto-def`

`--ide-goto-def <offset>` 打印该偏移处条目的定义位置，形式为 `{file, start, end}`。对于自定义命令，`start` 和 `end` 是命令主体的字节范围。对于变量，则是其名称在声明处的范围。两者都从 `file` 的开头算起。定义在同一文件时，`file` 是你给出的路径；定义在用 `use` 或 `source` 加载的文件中时，是绝对路径。内置命令、外部命令以及任何其他没有定义的内容给出 `{}`：

```nu
nu --ide-goto-def 89 script.nu
# => {"file":"script.nu","start":25,"end":45}
nu --ide-goto-def 70 script.nu
# => {"file":"script.nu","start":50,"end":55}
nu --ide-goto-def 79 script.nu
# => {}
```

### `--ide-hover`

`--ide-hover <offset>` 打印 `{hover, span: {start, end}}`。对于命令（内置或自定义），`hover` 是其帮助以 Markdown 呈现，含描述、用法、标志、参数、输入和输出类型，以及示例。对于变量，是变量的类型，`mut` 变量会在前面加上 `mutable` 一词。对于字面量，是值的种类，例如 `string`、`int` 或 `file path`。`span` 是光标下条目的字节范围。当没有可描述的内容时，例如在管道符号处或文件末尾之后，它完全不打印：

```nu
nu --ide-hover 70 script.nu
# => {"hover":"list<string>","span":{"start":70,"end":76}}
```

### `--ide-complete`

`--ide-complete <offset>` 补全该偏移之前的代码，就像你在 REPL 中于此处按下 <kbd>Tab</kbd>，并打印 `{completions: [...]}`，含每条建议的文本。超出文件末尾的偏移在末尾补全。对于仅含 `str jo` 的文件：

```nu
nu --ide-complete 6 partial.nu
# => {"completions":["str join"]}
```

### `--ide-check`

`--ide-check <max-errors>` 接受的是要报告的最大错误数，而不是偏移。它每行打印一个 JSON 对象。首先是每个解析错误对应一个 `{type: diagnostic, severity, message, span}` 对象，直到达到上限。`severity` 总是 `Error`，警告（例如调用已弃用的命令）不报告。然后是用 `let`、`mut`、`const` 或 `for` 声明的每个变量对应一个 `{type: hint, typename, position}` 对象，含解析器推断的类型和变量名称的字节范围。提示不计入上限，即便上限为 0 也会打印。对于这个 `check.nu`：

```nu
ls --al
let count = 0
$greting
```

```nu
nu --ide-check 10 check.nu
# => {"type":"diagnostic","severity":"Error","message":"The `ls` command doesn't have flag `al`.","span":{"start":3,"end":7}}
# => {"type":"diagnostic","severity":"Error","message":"Variable not found.","span":{"start":22,"end":30}}
# => {"type":"hint","typename":"int","position":{"start":12,"end":17}}
```

### `--ide-ast`

`--ide-ast` 不接受数字参数。它把文件的标记打印为一个 JSON 数组，每个标记对应一个 `{type: ast, span, shape, content}` 对象。`shape` 是标记的语法形状，如 [`ast --flatten`](/lang-guide/chapters/helpers_and_debugging.md#ast) 中所示，`content` 是它的文本。对于仅含 `ls | length` 的文件：

```nu
nu --ide-ast small.nu
# => [{"type":"ast","span":{"start":0,"end":2},"shape":"shape_internalcall","content":"ls"},{"type":"ast","span":{"start":3,"end":4},"shape":"shape_pipe","content":"|"},{"type":"ast","span":{"start":5,"end":11},"shape":"shape_internalcall","content":"length"}]
```
