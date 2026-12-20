---
title: 外部命令补全器
---

# 外部命令补全器

外部补全器是赋值给 `$env.config.completions.external.completer` 的闭包。Nushell 调用它来补全外部命令的参数。与其他[自定义补全器](/zh-CN/book/custom_completions.md#上下文感知的自定义补全)一样，闭包通过命名参数来声明它需要哪些输入。本页的示例使用 `place`，其 `command` 字段是正在补全的命令，以单词列表的形式表示。例如，补全 `git checkout ma` 时 `$place.command` 的值为 `[git, checkout, ma]`，补全 `git ` 时为 `[git, ""]`。

## 补全器

### Carapace 补全器

```nu
let carapace_completer = {|place|
    carapace $place.command.0 nushell ...$place.command | from json
}
```

### Fish 补全器

此补全器将使用 [fish shell](https://fishshell.com/) 来处理补全。Fish 为许多流行工具和命令提供了开箱即用的补全功能。

```nu
let fish_completer = {|place|
    fish --command $"complete '--do-complete=($place.command | str replace --all "'" "\\'" | str join ' ')'"
    | from tsv --flexible --noheaders
    | rename value description
    | update value {|row|
      let value = $row.value
      let need_quote = ['\' ',' '[' ']' '(' ')' ' ' '\t' "'" '"' "`"] | any {$in in $value}
      if ($need_quote and ($value | path exists)) {
        let expanded_path = if ($value starts-with '~') {$value | path expand --no-symlink} else {$value}
        $'"($expanded_path | str replace --all "\"" "\\\"")"'
      } else {$value}
    }
}
```

关于此命令的几点说明：

- Fish 补全器将返回文本行，每行包含用制表符分隔的 `value` 和 `description`。`description` 可能缺失，在这种情况下，`value` 后面不会有制表符。如果发生这种情况，`from tsv` 会失败，因此我们添加 `--flexible` 标志。
- Fish 补全器的输出不包含标题（列名），因此我们添加 `--noheaders` 以防止 `from tsv` 将第一行视为标题，然后使用 `rename` 为列命名。
- 由于 fish 仅支持 POSIX 样式的文件路径转义（`file\ name.txt` 等），由 fish 补全的文件路径在外部命令上不会被正确引用或转义。Nushell 不解析 POSIX 转义，因此我们需要手动进行此转换，例如像示例中那样测试项目是否为有效路径。为了最小化路径查找的开销，我们首先检查字符串中常见的转义字符。如果字符串需要转义，并且它是文件系统上的路径，则该值会用双引号括起来。此外，在给文件路径加双引号之前，我们会展开路径开头的任何 `~`，以便补全继续工作。这种简单的方法并不完美，但它应该能覆盖 99.9% 的使用场景。

要使用其中一个补全器，将其赋值给配置：

```nu
$env.config.completions.external.completer = $fish_completer
```

你可以无需按下 <kbd>Tab</kbd>，通过 [`commandline complete`](/commands/docs/commandline_complete.md) 查看结果：

```nu
'git swi' | commandline complete --detailed | select value description
# => ╭───┬────────┬────────────────────╮
# => │ # │ value  │    description     │
# => ├───┼────────┼────────────────────┤
# => │ 0 │ switch │ Switch to a branch │
# => ╰───┴────────┴────────────────────╯
```

### 多重补全器

有时，单个外部补全器不够灵活。幸运的是，可以根据需要将任意多个补全器组合成一个。以下示例对 `git` 使用上文的 `$fish_completer`，对所有其他命令使用 `$carapace_completer`：

```nu
let multiple_completers = {|place|
    match $place.command.0 {
        git => $fish_completer
        _ => $carapace_completer
    } | do $in $place
}
$env.config.completions.external.completer = $multiple_completers
```

> **注意**
> 在上面的示例中，`$place.command.0` 是当时运行的命令。补全器将匹配所需的补全器，并回退到 `$carapace_completer`。
>
> - 如果我们尝试自动补全 `git <tab>`，`$place.command` 将是 `[git, ""]`。`match $place.command.0 { ... }` 将返回 `$fish_completer`。
> - 如果我们尝试自动补全 `other_command <tab>`，`$place.command` 将是 `[other_command, ""]`。匹配将回退到默认情况（`_`）并返回 `$carapace_completer`。

### fzf 选择器

此补全器将 carapace 的建议交给 [fzf](https://github.com/junegunn/fzf)，因此你可以从 fzf 的可搜索列表中选择补全项，而不是从补全菜单中选择。fzf 需要终端，所以工作在一个标注了 [`@interactive`](/zh-CN/book/custom_completions.md#交互式补全器) 的命令中完成，闭包调用它：

```nu
@interactive
def "nu-complete carapace-fzf" [place: record] {
    carapace $place.command.0 nushell ...$place.command
    | from json
    | get value
    | to text
    | ^fzf --height=40% --select-1 --exit-0
    | lines
}

$env.config.completions.external.completer = {|place| nu-complete carapace-fzf $place }
```

输入 `git sw` 并按下 <kbd>Tab</kbd> 会直接插入 `switch`，因为 `--select-1` 让 fzf 在只有一个匹配项时不显示列表直接选取。在 `git ` 之后，<kbd>Tab</kbd> 会对 git 的所有子命令打开 fzf。在 fzf 中按下 <kbd>Esc</kbd> 会让命令行保持原样，而 `--exit-0` 让 fzf 在 carapace 没有任何建议时立即退出。无论哪种情况，Nushell 都不会回退到文件名补全。

只有当 `@interactive` 命令是闭包调用的最后一个命令时，Nushell 才会把该闭包视为交互式。将结果继续通过管道传递，或者像[多重补全器](#多重补全器)那样用 `match ... | do $in $place` 选择补全器的闭包，会像其他补全器一样在后台运行，此时 fzf 无法使用终端。设置了这个补全器后，脚本中的 `commandline complete` 对外部命令会以错误停止，而不是运行 fzf。

## 故障排除

### 别名补全

外部补全器接收到的别名已被展开。如果 `gco` 是 `git checkout` 的别名，补全 `gco ma` 会给补全器的 `$place.command` 传入 `[git, checkout, ma]`，因此无需额外的代码来支持别名。

### 使用 carapace 时出现 `ERR unknown shorthand flag`

当提供不支持的标志时，Carapace 将返回此错误。例如，使用 `cargo -1`：

| value | description                       |
| ----- | --------------------------------- |
| -1ERR | unknown shorthand flag: "1" in -1 |
| -1\_  |                                   |

解决此问题的方法是设置 `$env.CARAPACE_LENIENT = 1`，参见 [carapace 文档](https://carapace-sh.github.io/carapace-bin/setup/environment.html#carapace_lenient)。

## 整合所有内容

这是一个外部补全器定义可能看起来的示例：

```nu
let fish_completer = {|place|
    fish --command $"complete '--do-complete=($place.command | str replace --all "'" "\\'" | str join ' ')'"
    | from tsv --flexible --noheaders
    | rename value description
    | update value {|row|
      let value = $row.value
      let need_quote = ['\' ',' '[' ']' '(' ')' ' ' '\t' "'" '"' "`"] | any {$in in $value}
      if ($need_quote and ($value | path exists)) {
        let expanded_path = if ($value starts-with '~') {$value | path expand --no-symlink} else {$value}
        $'"($expanded_path | str replace --all "\"" "\\\"")"'
      } else {$value}
    }
}

let carapace_completer = {|place|
    CARAPACE_LENIENT=1 carapace $place.command.0 nushell ...$place.command | from json
}

# 此补全器默认使用 carapace
let external_completer = {|place|
    match $place.command.0 {
        # carapace 补全对于 nu 不正确
        nu => $fish_completer
        # fish 以更好的方式补全提交和分支名称
        git => $fish_completer
        # carapace 没有 asdf 的补全
        asdf => $fish_completer
        _ => $carapace_completer
    } | do $in $place
}

$env.config.completions.external.completer = $external_completer
```
