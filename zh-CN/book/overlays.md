# 覆盖层

覆盖层作为各种定义（自定义命令、别名、环境变量）的"层"，可以根据需要激活和停用。
它们类似于某些语言中的虚拟环境，如 Python。

_注意：要了解覆盖层，请确保先查看[模块](modules.md)，因为覆盖层是建立在模块之上的。_

[`overlay`](/commands/docs/overlay.md) 有四个子命令：`overlay use`、`overlay hide`、`overlay new` 和 `overlay list`，它本身只打印帮助信息。与 `use` 一样，`overlay use`、`overlay hide` 和 `overlay new` 是解析器关键字，因此它们在代码被解析时就起作用，不能成为管道的一部分。`overlay list` 是一个普通命令，返回一个表格。

## 基础

首先，Nushell 带有一个名为 `zero` 的默认覆盖层。
你可以用 [`overlay list`](/commands/docs/overlay_list.md) 命令列出覆盖层并查看哪些是活动的。
你应该能看到默认覆盖层列在其中：

```nu
overlay list
# => ╭───┬──────┬────────╮
# => │ # │ name │ active │
# => ├───┼──────┼────────┤
# => │ 0 │ zero │ true   │
# => ╰───┴──────┴────────╯
```

要创建一个新的覆盖层，首先需要一个模块：

```nu
module spam {
    export def foo [] {
        "foo"
    }

    export alias bar = echo "bar"

    export-env {
        load-env { BAZ: "baz" }
    }
}
```

我们将在本章全程使用这个模块，所以每当你看到 `overlay use spam`，就假定 `spam` 指的是这个模块。

::: tip
该模块可以通过[创建模块](modules/creating_modules.md)中描述的三种方法中的任意一种来创建：

- "内联"模块（本例中使用）
- 文件
- 目录

对于文件或目录，把它的路径传给 `overlay use`。覆盖层以去掉 `.nu` 扩展名后的文件名或目录名命名。与 [`use`](modules/using_modules.md) 一样，相对路径先从发起调用的文件所在目录（在提示符下则为当前目录）查找，然后再到 `$NU_LIB_DIRS` 和 `$env.NU_LIB_DIRS` 中查找。例如，在一个新 shell 中，有一个包含 `export def foo [] { "foo from file" }` 的文件 `spam-file.nu`：

```nu
overlay use ./spam-file.nu
foo
# => foo from file

overlay list
# => ╭───┬───────────┬────────╮
# => │ # │   name    │ active │
# => ├───┼───────────┼────────┤
# => │ 0 │ zero      │ true   │
# => │ 1 │ spam-file │ true   │
# => ╰───┴───────────┴────────╯
```

此后，该覆盖层就叫 `spam-file`，例如在 `overlay hide spam-file` 中。

路径也可以是一个[常量](variables.md)。如果它的值为 `null`，`overlay use` 什么也不做，因此配置文件可以只在文件存在时激活覆盖层。带 `use` 的示例参见[模块路径](modules/using_modules.md)下的 `null` 条目。
:::

要创建覆盖层，请调用 [`overlay use`](/commands/docs/overlay_use.md)：

```nu
overlay use spam

foo
# => foo

bar
# => bar

$env.BAZ
# => baz

overlay list
# => ╭───┬──────┬────────╮
# => │ # │ name │ active │
# => ├───┼──────┼────────┤
# => │ 0 │ zero │ true   │
# => │ 1 │ spam │ true   │
# => ╰───┴──────┴────────╯
```

它把模块的定义带入当前作用域，并以 [`use`](/commands/docs/use.md) 命令同样的方式求值 [`export-env`](/commands/docs/export-env.md) 代码块（参见[创建模块](modules/creating_modules.md#环境变量)章节）。

::: tip
下面许多章节会提到_最后活动的_覆盖层。[`overlay list`](/commands/docs/overlay_list.md) 先显示隐藏的覆盖层，再按激活顺序列出活动的覆盖层，因此它的最后一行总是最后活动的覆盖层。
:::

## 移除覆盖层

如果你不再需要覆盖层的定义，请调用 [`overlay hide`](/commands/docs/overlay_hide.md)：

```nu
overlay hide spam
foo
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #7:2:1]
# =>  1 │ overlay hide spam
# =>  2 │ foo
# =>    · ─┬─
# =>    ·  ╰── Command `foo` not found
# =>    ╰────
# =>   help: A command with that name exists in module `spam`. Try importing it with `use`

overlay list
# => ╭───┬──────┬────────╮
# => │ # │ name │ active │
# => ├───┼──────┼────────┤
# => │ 0 │ spam │ false  │
# => │ 1 │ zero │ true   │
# => ╰───┴──────┴────────╯
```

被隐藏的覆盖层仍然列出，但不再是活动状态。

覆盖层也是有作用域的。
任何添加的覆盖层都会在作用域结束时被移除。
例如，用另一个模块 `ham`：

```nu
module ham {
    export def greet [] { "hello from ham" }
}

do { overlay use ham; greet }  # 覆盖层仅在代码块内活动
# => hello from ham

overlay list
# => ╭───┬──────┬────────╮
# => │ # │ name │ active │
# => ├───┼──────┼────────┤
# => │ 0 │ spam │ false  │
# => │ 1 │ zero │ true   │
# => ╰───┴──────┴────────╯
```

移除覆盖层的最后一种方法是调用不带参数的 [`overlay hide`](/commands/docs/overlay_hide.md)，它会移除最后活动的覆盖层。

默认的 `zero` 覆盖层不能被隐藏。`overlay hide zero` 会报 `nu::parser::cant_hide_default_overlay`，当 `zero` 是最后活动的覆盖层时，不带参数的 `overlay hide` 同样如此。指名一个未活动或不存在的覆盖层会报 `nu::parser::active_overlay_not_found`。

## 覆盖层是可记录的

任何新的定义（命令、别名、环境变量）都会记录到最后活动的覆盖层中：

```nu
overlay use spam

def eggs [] { "eggs" }
```

现在，`eggs` 命令属于 `spam` 覆盖层。
如果我们移除该覆盖层，就不能再调用它：

```nu
overlay hide spam
eggs
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #11:2:1]
# =>  1 │ overlay hide spam
# =>  2 │ eggs
# =>    · ──┬─
# =>    ·   ╰── Command `eggs` not found
# =>    ╰────
# =>   help: `eggs` is neither a Nushell built-in or a known external command
```

但是，我们可以把它找回来！

```nu
overlay use spam
```

```nu
eggs
# => eggs
```

覆盖层会记住你添加到其中的内容，即使你移除了它们也会保存这些信息。
这可以让你在不同的上下文之间反复切换。

::: tip
有时，添加覆盖层后，你可能不希望自定义定义被加进它里面。
解决办法是创建一个新的空覆盖层，只用来记录自定义改动：

```nu
overlay use spam

module scratchpad { }

overlay use scratchpad

def eggs [] { "eggs" }
```

`eggs` 命令被添加到 `scratchpad` 中，同时保持 `spam` 不变。

为了让上述步骤不那么冗长，你可以使用 [`overlay new`](/commands/docs/overlay_new.md) 命令：

```nu
overlay use spam

overlay new scratchpad

def eggs [] { "eggs" }
```

如果同名的覆盖层已经存在，`overlay new` 会像 `overlay use` 那样带着它记录的一切把它带回来。使用 `--reload`（`-r`）时，它保留记录的定义，但丢弃仅存在于该覆盖层中的环境变量：

```nu
overlay new scratchpad
$env.SCRATCH = "set in scratchpad"
def eggs [] { "eggs" }
overlay hide scratchpad

overlay new --reload scratchpad
'SCRATCH' in $env
# => false
eggs
# => eggs
```

不带 `--reload` 时，`$env.SCRATCH` 也会一起回来。对于还不是一个覆盖层的名字，`--reload` 没有任何区别。在仍处于活动状态的覆盖层上，无论是否带 `--reload`，`overlay new` 都会像 `overlay use` 那样把该覆盖层移到栈顶。参见[覆盖层顺序](#覆盖层顺序)。

:::

## 重新加载覆盖层

用已经存在的覆盖层名称调用 `overlay use`，会带回该覆盖层记录的内容。它不会再次运行模块的 `export-env` 代码块，并且你在覆盖层活动期间重新定义过的命令会保留你的定义。使用 `--reload`（`-r`）时，覆盖层改为从它的模块重新开始。Nushell 再次加入模块的命令和别名，替换掉你的版本，并再次运行 `export-env`。你自己添加到覆盖层中的命令会保留：

```nu
module dev {
    export def build [] { "build from dev" }
    export-env { $env.MODE = "debug" }
}
overlay use dev
def build [] { "my build" }; def deploy [] { "deploying" }; $env.MODE = "release"

overlay use dev
[(build) (deploy) $env.MODE]
# => ╭───┬───────────╮
# => │ 0 │ my build  │
# => │ 1 │ deploying │
# => │ 2 │ release   │
# => ╰───┴───────────╯

overlay use --reload dev
[(build) (deploy) $env.MODE]
# => ╭───┬────────────────╮
# => │ 0 │ build from dev │
# => │ 1 │ deploying      │
# => │ 2 │ debug          │
# => ╰───┴────────────────╯
```

如果在重新加载时覆盖层是活动的，你在其中设置的其他环境变量会保留。如果它已被隐藏且模块带有 `export-env` 代码块，它们会被丢弃，只有 `export-env` 设置的变量回来。

`--reload` 依据的是 Nushell 最初读取模块时的内容，不会重新读取模块文件。要获取模块文件的改动，请再次把文件路径传给 `overlay use`，如 `overlay use ./spam-file.nu`。每次带路径的调用都会重新读取文件，然后像 `--reload` 那样工作，因此新定义会替换旧定义，而你添加到覆盖层中的命令会保留。

## 带前缀的覆盖层

[`overlay use`](/commands/docs/overlay_use.md) 命令会把模块中的所有命令和别名直接放进当前命名空间。
然而，你可能希望把它们作为子命令保留在模块名称之后。
这就是 `--prefix` 的用途：

```nu
module ham {
    export def greet [] { "hello from ham" }
}

overlay use --prefix ham

ham greet
# => hello from ham
```

注意这不适用于环境变量。

覆盖层会保留它首次添加时所用的前缀设置。如果它是不带前缀添加的，却用带 `--prefix` 的 `overlay use` 把它带回来（或反过来），会报 `nu::parser::overlay_prefix_mismatch`：

```nu
overlay hide ham
overlay use ham
# => Error: nu::parser::overlay_prefix_mismatch
# =>
# =>   × Overlay prefix mismatch.
# =>    ╭─[repl_entry #5:1:13]
# =>  1 │ overlay use ham
# =>    ·             ─┬─
# =>    ·              ╰── already exists with a prefix
# =>    ╰────
# =>   help: Overlay ham already exists with a prefix. To add it again, do it with
# =>         the --prefix flag.
```

## 重命名覆盖层

你可以用 `as` 关键字更改所添加覆盖层的名称：

```nu
module bacon { export def cook [] { "cooking bacon" } }

overlay use bacon as breakfast

cook
# => cooking bacon

overlay list | last | get name
# => breakfast

overlay hide breakfast
```

如果你有一个通用的脚本名称，例如 virtualenv 的 `activate.nu`，但希望为覆盖层取一个更具描述性的名字，这可能很有用。

覆盖层会保留它首次添加时使用的名称。一旦 `bacon` 以 `breakfast` 之名添加，就用 `overlay use breakfast` 把它带回来。覆盖层也不能以另一个名字再次添加。在 `overlay use spam` 添加了名为 `spam` 的覆盖层之后，`overlay use spam as eggs` 会报 `nu::parser::cant_add_overlay_help`（"Cannot add overlay as 'eggs' because it already exists under the name 'spam'"），无论 `spam` 是活动还是隐藏。

## 保留定义

有时，你可能想移除一个覆盖层，但保留你添加的所有自定义定义，而不必在下一个活动的覆盖层中重新定义它们：

```nu
overlay use spam

def eggs [] { "eggs" }

overlay hide --keep-custom spam

eggs
# => eggs
```

`--keep-custom` 标志正是用来做这个的。

也可以用 `--keep-env` 标志保留在覆盖层内定义的一组环境变量，而移除其余部分：

```nu
module spam {
    export def foo [] { "foo" }
    export-env { $env.FOO = "foo" }
}

overlay use spam

overlay hide spam --keep-env [ FOO ]
foo
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>     ╭─[repl_entry #20:10:1]
# =>   9 │ overlay hide spam --keep-env [ FOO ]
# =>  10 │ foo
# =>     · ─┬─
# =>     ·  ╰── Command `foo` not found
# =>     ╰────
# =>   help: A command with that name exists in module `spam`. Try importing it with `use`

$env.FOO
# => foo
```

当前目录是环境变量 `$env.PWD`，因此在某个覆盖层是最后活动覆盖层时执行的 `cd` 会记录到该覆盖层中。隐藏覆盖层会把你带回激活它时所在的目录，而用 `overlay use` 把它带回来则会回到你离开它时的目录。想留在原地，请用 `overlay hide <name> --keep-env [PWD]` 隐藏它。

## 覆盖层顺序

覆盖层被排成一个栈。
如果多个覆盖层包含相同的定义，比如 `foo`，来自最后活动覆盖层的那个优先。
要把某个覆盖层放到栈顶，可以再次调用 [`overlay use`](/commands/docs/overlay_use.md)。

例如，把 `zero` 覆盖层放到栈顶，并在其中定义一个 `foo` 命令：

```nu
overlay use zero
def foo [] { "foo-in-zero" }
```

然后激活同样带有 `foo` 命令的 `spam`：

```nu
overlay use spam
```

来自 `spam` 的 `foo` 优先：

```nu
foo
# => foo
```

现在再次把 `zero` 放到栈顶：

```nu
overlay use zero
```

```nu
foo
# => foo-in-zero

overlay list | last 2
# => ╭───┬──────┬────────╮
# => │ # │ name │ active │
# => ├───┼──────┼────────┤
# => │ 0 │ spam │ true   │
# => │ 1 │ zero │ true   │
# => ╰───┴──────┴────────╯
```

现在，`zero` 覆盖层优先。
