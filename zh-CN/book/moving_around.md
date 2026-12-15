# 在系统中四处移动

Shell 的一个决定性特征是能够在文件系统中导航和交互。Nushell 当然也不例外。以下是你在与文件系统交互时可能会用到的一些常用命令。

## 查看目录内容

```nu
ls
```

正如在快速入门中看到的，[`ls`](/commands/docs/ls.md) 命令返回目录的内容。Nushell 的 `ls` 将以[表格](types_of_data.md#表格)的形式返回内容。

[`ls`](/commands/docs/ls.md) 命令也接受一个可选参数，用来改变你想查看的内容。例如，我们可以列出以 ".md" 结尾的文件：

```nu
ls *.md
# => ╭───┬────────────────────┬──────┬─────────┬──────────────╮
# => │ # │        name        │ type │  size   │   modified   │
# => ├───┼────────────────────┼──────┼─────────┼──────────────┤
# => │ 0 │ CODE_OF_CONDUCT.md │ file │  3.4 kB │ 9 months ago │
# => │ 1 │ CONTRIBUTING.md    │ file │ 11.2 kB │ 5 months ago │
# => │ 2 │ README.md          │ file │ 12.2 kB │ 6 days ago   │
# => │ 3 │ SECURITY.md        │ file │  2.6 kB │ 2 months ago │
# => ╰───┴────────────────────┴──────┴─────────┴──────────────╯
```

你可以一次传入多个模式，例如 `ls *.md docs`。没有任何匹配的模式会产生 "No matches found" 错误，而空目录则给出空列表。一个目录名会列出该目录中的内容，且每个 `name` 保留目录部分，如 `docs/intro.md`。`--short-names`（`-s`）会去掉目录部分，`--full-paths`（`-f`）把每个名字变成绝对路径，`--directory`（`-D`）则列出目录本身而不是它的内容：

```nu
ls --short-names docs
# => ╭───┬───────────┬─────────┬──────┬───────────────╮
# => │ # │   name    │  type   │ size │   modified    │
# => ├───┼───────────┼─────────┼──────┼───────────────┤
# => │ 0 │ img       │ dir     │ 96 B │ 6 minutes ago │
# => │ 1 │ intro.md  │ file    │  5 B │ 6 minutes ago │
# => │ 2 │ latest.md │ symlink │  8 B │ 6 minutes ago │
# => ╰───┴───────────┴─────────┴──────┴───────────────╯
ls --directory docs
# => ╭───┬──────┬──────┬───────┬───────────────╮
# => │ # │ name │ type │ size  │   modified    │
# => ├───┼──────┼──────┼───────┼───────────────┤
# => │ 0 │ docs │ dir  │ 192 B │ 6 minutes ago │
# => ╰───┴──────┴──────┴───────┴───────────────╯
```

目录的 `size` 是目录条目自身的大小，几乎不能说明里面有什么。`ls --du`（`-d`）会把它换成其中所有内容的总大小，也就是 [`du`](#检查磁盘使用量) 报告为 `apparent` 的那个数值。它必须遍历整棵目录树，因此在大目录上很慢。

`ls --mime-type`（`-m`）会在每个文件的 `type` 列中放入诸如 `text/markdown` 的 MIME 类型。类型根据文件名猜测，`ls` 从不读取文件。`ls --threads`（`-t`）用多个线程读取目录，对于大量列表可能更快，但每次运行返回的行顺序都不同，所以顺序重要时请加上 [`sort-by`](/commands/docs/sort-by.md)。

`ls --long`（`-l`）会增加更多列。在所有平台上你都会得到 `target`（符号链接指向的位置）、`readonly`、`created` 和 `accessed`。Linux、macOS 和 BSD 还额外有 `mode`（权限位）、`num_links`（硬链接数）、`inode`、`user` 和 `group`。Windows 没有这五列。当查不到名称时，`user` 和 `group` 回退为数字 id；在不记录创建时间的文件系统上，`created` 为空。

```nu
ls --long docs | select name type target readonly mode num_links
# => ╭───┬────────────────┬─────────┬──────────┬──────────┬───────────┬───────────╮
# => │ # │      name      │  type   │  target  │ readonly │   mode    │ num_links │
# => ├───┼────────────────┼─────────┼──────────┼──────────┼───────────┼───────────┤
# => │ 0 │ docs/img       │ dir     │          │ false    │ rwxr-xr-x │         3 │
# => │ 1 │ docs/intro.md  │ file    │          │ false    │ rw-r--r-- │         1 │
# => │ 2 │ docs/latest.md │ symlink │ intro.md │ false    │ rwxr-xr-x │         1 │
# => ╰───┴────────────────┴─────────┴──────────┴──────────┴───────────┴───────────╯
```

## 通配符模式 (wildcards)

上述可选参数 `*.md` 中的星号（\*）有时被称为通配符（wildcard）或 glob。它让我们可以匹配任何东西。你可以把 glob `*.md` 理解为"_匹配任何以 '.md' 结尾的文件名_"。

最通用的 glob 是 `*`，它会匹配所有路径。更常见的是把它作为另一个模式的一部分使用，例如 `*.bak` 和 `temp*`。

Nushell 也支持双 `**`，它可以穿过嵌套在其他目录中的路径。例如，`ls **/*` 会列出当前目录下嵌套的所有非隐藏路径。

```nu
ls **/*.md
# => ╭───┬───────────────────────────────┬──────┬─────────┬──────────────╮
# => │ # │             name              │ type │  size   │   modified   │
# => ├───┼───────────────────────────────┼──────┼─────────┼──────────────┤
# => │ 0 │ CODE_OF_CONDUCT.md            │ file │  3.4 kB │ 9 months ago │
# => │ 1 │ CONTRIBUTING.md               │ file │ 11.2 kB │ 5 months ago │
# => │ 2 │ README.md                     │ file │ 12.2 kB │ 6 days ago   │
# => │ 3 │ SECURITY.md                   │ file │  2.6 kB │ 2 months ago │
# => │ 4 │ benches/README.md             │ file │   249 B │ 2 months ago │
# => │ 5 │ crates/README.md              │ file │   795 B │ 5 months ago │
# => │ 6 │ crates/nu-cli/README.md       │ file │   388 B │ 5 hours ago  │
# => │ 7 │ crates/nu-cmd-base/README.md  │ file │   262 B │ 5 hours ago  │
# => │ 8 │ crates/nu-cmd-extra/README.md │ file │   669 B │ 2 months ago │
# => │ 9 │ crates/nu-cmd-lang/README.md  │ file │  1.5 kB │ a month ago  │
# => ╰───┴───────────────────────────────┴──────┴─────────┴──────────────╯
```

这里，我们要找的是任何以 ".md" 结尾的文件。双星号进一步指定了"_从这里开始的任何目录中_"。

Nushell 的 glob 语法不仅支持 `*`，还支持[用 `?` 匹配单个字符和用 `[...]` 匹配字符组](https://docs.rs/nu-glob/latest/nu_glob/struct.Pattern.html)。

这套语法正是 `ls`、`cp`、`mv`、`rm`、`du` 以及其他文件命令所使用的。[`glob` 命令](/commands/docs/glob.md) 用另一个库 [wax](https://docs.rs/wax/latest/wax/) 读取它的模式，后者增加了 `{a,b}` 备选项，并且有自己的规则。例如，`glob **/*.rs --exclude [target]` 仍会列出 `target` 下的文件，因为排除模式必须匹配目录内部的路径。请改写成 `--exclude [target/**]`。两者的差异参见 [`glob` 命令的模式语法](/lang-guide/chapters/types/basic_types/glob.md#pattern-syntax-of-the-glob-command)。

转义 `*`、`?` 和 `[]` 模式的方法是把它放在单引号、双引号或[原始字符串](working_with_strings.md#原始字符串)中。例如，要显示名为 `[slug]` 的目录的内容，请使用 `ls "[slug]"` 或 `ls '[slug]'`。

然而，*反引号*引用的字符串不会转义 glob。例如，比较下面几种情形：

1. 未引用：glob 模式

   一个带有 glob 字符的未引用的[裸词字符串](working_with_strings.md#裸词字符串)会被解释为 glob 模式，所以下面的命令会删除当前目录中文件名任意位置包含 `myfile` 的所有文件：

   ```nu
   rm *myfile*
   ```

2. 引用：带星号的字符串字面量

   使用单引号或双引号引用，或使用[原始字符串](working_with_strings.md#原始字符串)时，传给命令的是一个带有字面量、已转义星号（或其他 glob 字符）的*字符串*。结果不再是 glob。下面的命令只会删除一个字面量名为 `*myfile*`（含星号）的文件。名称中含 `myfile` 的其他文件不受影响：

   ```nu
   rm "*myfile*"
   ```

3. 反引号引用：glob 模式

   [反引号引用的字符串](working_with_strings.md#反引号字符串)中的星号（和其他 glob 模式）会被解释为 glob 模式。注意这与上面 #1 中裸词字符串示例的行为完全相同。

   与第一个示例一样，下面的命令会删除当前目录中文件名中含 `myfile` 的所有文件：

   ```nu
   rm `*myfile*`
   ```

同样的规则决定 Nushell 是否为[外部命令](running_externals.md)的参数展开 glob。`^echo *.txt` 传入匹配到的文件名，而 `^echo "*.txt"` 传入文本 `*.txt`。有一点不同：当模式没有任何匹配时，`ls` 和其他文件命令会报错，但外部命令会像 Bash 那样原样收到该模式。变量和插值字符串的行为参见[外部命令的 glob 展开](/lang-guide/chapters/types/basic_types/glob.md#additional-language-notes)。

```nu
^echo *.txt
# => a.txt b.txt
^echo "*.txt"
# => *.txt
^echo *.zip
# => *.zip
```

::: tip
当 glob 传给 [`ls`](/commands/docs/ls.md)、[`cp`](/commands/docs/cp.md)、[`mv`](/commands/docs/mv.md)、[`rm`](/commands/docs/rm.md) 或 [`du`](/commands/docs/du.md) 时，它不匹配隐藏文件（以 `.` 开头的名称）。要包含它们，请传 `--all`（`-a`）。例如，`rm *myfile*` 不会动名为 `.myfile.bak` 的文件，但 `rm --all *myfile*` 会连它一起删除。

在 Windows 上，`ls` 依据文件的隐藏属性而不是开头的 `.` 来判断。除非传入 `--all`，它会显示 `.gitignore` 这样的文件，并略过被标记为隐藏的文件。
:::

::: tip
Nushell 还提供了一个专用的 [`glob` 命令](/commands/docs/glob.md)，支持更复杂的 glob 场景。
:::

### 将字符串转换为通配符

上面的引用技术在构造 glob 字面量时很有用，但你可能需要以编程方式构造 glob。有几种技术可用于此目的：

1. `into glob`

   [`into glob` 命令](/commands/docs/into_glob.md)可用于把字符串（以及其他类型）转换为 glob。例如：

   ```nu
   # 查找文件名包含当前月份（格式为 YYYY-mm）的文件
   let current_month = (date now | format date '%Y-%m')
   let glob_pattern = ($"*($current_month)*" | into glob)
   ls $glob_pattern
   ```

   直接把插值字符串写成参数时不需要 `into glob`。Nushell 会把它作为 glob 展开，所以 `ls $"*($current_month)*"` 找到的是同样的文件。当模式先存入变量（如上例）或来自另一条命令时，才需要这种转换。

   这只在插值字符串至少有一个 `( )` 部分时才有效。`ls $"*.txt"` 没有要插值的内容，因此它是普通字符串，`ls` 会去查找一个字面量名为 `*.txt` 的文件。带 `( )` 的[裸词](working_with_strings.md)同样会展开：`ls *($current_month)*` 找到的文件与上面的示例相同。

   `into glob` 也能转换整个字符串列表。把结果展开传给可接受多个模式的命令。若不用 `into glob`，每一项仍是字符串，`ls` 就会去查找字面量名为 `*.md` 的文件：

   ```nu
   let patterns = ["*.md" "img/*"]
   ls ...($patterns | into glob) | get name
   # => ╭───┬──────────────╮
   # => │ 0 │ intro.md     │
   # => │ 1 │ latest.md    │
   # => │ 2 │ img/logo.png │
   # => ╰───┴──────────────╯
   ```

   对于记录或表格，请指定要转换的列名，如 `$rules | into glob pattern`。只有那些列会变成 glob，其余列保持不变。不指定列名时，`into glob` 会报 `can't convert record<...> to glob` 错误。

2. 展开运算符与 [`glob` 命令](/commands/docs/glob.md) 结合使用：

   [`glob` 命令](/commands/docs/glob.md)（注意：与 `into glob` 不同）生成一个与 glob 模式匹配的[`列表`](types_of_data.md#列表)文件名。可以用[展开运算符](operators.md#展开运算符)把这个列表展开并传给文件系统命令：

   ```nu
   # 查找文件名包含当前月份（格式为 YYYY-mm）的文件
   let current_month = (date now | format date '%Y-%m')
   ls ...(glob $"*($current_month)*")
   ```

3. 通过注解强制 `glob` 类型：

   ```nu
   # 查找文件名包含当前月份（格式为 YYYY-mm）的文件
   let current_month = (date now | format date '%Y-%m')
   let glob_pattern: glob = ($"*($current_month)*")
   ls $glob_pattern
   ```

## 创建目录

与大多数其他 shell 一样，[`mkdir` 命令](/commands/docs/mkdir.md) 用于创建新目录。一个细微的区别是，Nushell 内置的 `mkdir` 命令默认就像 Unix/Linux 的 `mkdir -p` 那样工作，因为它：

- 会自动创建多级目录。例如：

  ```nu
  mkdir modules/my/new_module
  ```

  即使这些目录当前都不存在，也会把三个目录全部创建出来。在 Linux/Unix 上这需要 `mkdir -p`。

- 目录已存在时不会报错。例如：

  ```nu
  mkdir modules/my/new_module
  mkdir modules/my/new_module  # 没有错误
  ```

  如果你希望目录已存在时报错，请用 `mkdir --fail-if-exists`。

  ::: tip
  刚接触 Nushell 时一个常见的错误是，像在原生 Linux/Unix 版本中那样尝试使用 `mkdir -p <directory>`。然而，这在 Nushell 中会产生一个 `Unknown Flag` 错误。

  只要去掉 `-p` 重复该命令即可达到相同效果。
  :::

一次 `mkdir` 可以创建多个目录。如果其中某个失败，例如它的路径中有一段是已存在的文件，`mkdir` 仍会创建其余目录，然后抛出错误。当有多个路径失败时，你会看到最后一个的错误。使用 `--verbose`（`-v`）时，`mkdir` 不抛出任何错误，而是返回一个表格，每个路径一行。失败的路径其 `created` 为 `false`，原因写在 `error` 列中。示例参见 [Files 实用手册](/cookbook/files.md#reports-from-mkdir-mv-and-rm)。

## 改变当前目录

```nu
cd cookbook
```

要从当前目录换到一个新目录，请使用 [`cd`](/commands/docs/cd.md) 命令。

如果省略 [`cd`](/commands/docs/cd.md)，只给出一个路径本身，也能改变当前工作目录：

```nu
cookbook/
```

就像在其他 shell 中一样，你可以使用目录名，如果想进入上一级目录，可以使用 `..` 快捷方式。

你还可以添加额外的点来进入更上层的目录：

```nu
# 切换到父目录
cd ..
# 上移两层（父目录的父目录）
cd ...
# 上移三层（父目录的父目录的父目录）
cd ....
# 等等
```

与输入目录名一样，你也可以省略 `cd`，在提示符下只输入点（例如 `..` 或 `...`）。

::: tip
多点快捷方式既可用于 Nushell 内部的[文件系统命令](/commands/categories/filesystem.md)，也可用于外部命令。例如，在 Linux/Unix 系统上运行 `^stat ....` 会显示路径被展开为 `../../..`。

外部命令也会展开 `~`。一个未加引号、值为 `~` 或以 `~/` 开头的参数会变成你主目录下的路径，就像在 Bash 中那样。单引号或双引号会保留原样输入的 `~`。反引号引用的参数像未加引号的参数一样被展开。只有开头的 `~` 才算数，因此 `--out=~/x` 原样传入，来自变量的 `~` 也原样传入：

```nu
^echo ~/notes.txt "~/notes.txt" `~/notes.txt` --out=~/x
# => /Users/me/notes.txt ~/notes.txt /Users/me/notes.txt --out=~/x
```

:::

你也可以把相对目录层级与目录名结合起来：

```nu
cd ../sibling
```

不带参数的 `cd` 会带你到主目录，`cd -` 会带你回到之前所在的目录。每次 `cd` 都会把它离开的目录保存到 `$env.OLDPWD`，所以 `cd -` 等同于 `cd $env.OLDPWD`。再运行一次 `cd -` 会回到你出发的地方。如果 `$env.OLDPWD` 未设置，`cd -` 会停在原地。

当你通过符号链接 `cd` 时，Nushell 会保留你输入时的路径形态。`$env.PWD` 包含链接名，`..` 回到包含该链接的目录。`cd --physical`（`-P`）在应用 `..` 之前解析符号链接，因此会移动到真正的父目录：

```nu
# current 是指向 releases/v2 的符号链接
cd current
$env.PWD | path basename
# => current
cd ..
$env.PWD | path basename
# => site
cd current
cd --physical ..
$env.PWD | path basename
# => releases
```

`cd --physical current` 也会解析链接本身，因此 `$env.PWD` 以 `releases/v2` 而不是 `current` 结尾。

在 Windows 上，`cd d:` 会切换到 D: 盘。如果你已经在 D: 盘上，什么都不会改变。否则你会进入 Windows 记录的 D: 盘当前目录，Nushell 从启动它的程序继承该目录；若没有，则是 D: 盘根目录。像 `cd d:projects` 这样的盘符相对路径也从同一个目录开始。

如果路径不存在，`cd` 会报 "Directory not found" 错误。指向文件的路径报 "Not a directory"，无权进入的目录报 "Permission denied"。每种情况下你都留在原地。

::: tip 重要提示
用 [`cd`](/commands/docs/cd.md) 改变目录会改变 `PWD` 环境变量。这意味着在闭包（例如 `do { cd somewhere }`）或自定义命令中改变目录，其作用范围仅限该闭包或命令。闭包结束后，你会回到之前的目录。`if`、`for` 这类关键字的代码块不是闭包，因此在其中执行的 `cd` 会一直生效。你可以在[环境](./environment.md)章节中了解更多。
:::

## 文件系统命令

Nu 还提供了一些可以跨平台工作的基本[文件系统命令](/commands/categories/filesystem.md)，例如：

- [`mv`](/commands/docs/mv.md) 用于重命名文件或目录，或把它移动到新位置
- [`cp`](/commands/docs/cp.md) 用于把项目复制到新位置
- [`rm`](/commands/docs/rm.md) 用于从文件系统中删除项目

`path` 系列命令用于拆分、拼接和检查这些命令所接受的路径。参见[处理路径](./working_with_paths.md)。

::: tip 注意
在 Bash 和许多其他 shell 中，大多数文件系统命令（`cd` 除外）实际上是系统中的独立二进制文件。例如，在 Linux 系统上，`cp` 是 `/usr/bin/cp` 二进制文件。在 Nushell 中，这些命令是内置的。这有几个优点：

- 它们在可能没有二进制版本的平台（例如 Windows）上工作一致。这允许创建跨平台的脚本、模块和自定义命令。
- 它们与 Nushell 更紧密地集成，能够理解 Nushell 类型和其他构造。
- 如[快速入门](quick_tour.md)中所述，它们在 Nushell 帮助系统中有文档记录。运行 `help <command>` 或 `<command> --help` 将显示该命令的 Nushell 文档。

虽然通常建议使用 Nushell 内置版本，但也可以访问 Linux 二进制文件。有关详细信息，请参阅[运行外部命令](./running_externals.md)。
:::

### 复制文件

[`cp`](/commands/docs/cp.md) 把一个或多个源复制到一个目标。源多于一个时，目标必须是已存在的目录，副本以其原有名称放在其中。以 `/` 结尾的目标也必须是目录。

```nu
cp a.txt b.txt backup
cp *.log archive/
```

除非传入 `--recursive`（`-r`），否则 `cp` 不会复制目录。如果目标目录已存在，源会放到它里面，因此 `cp -r src dest` 会创建 `dest/src`；否则 `dest` 本身成为副本。

不带 `-r` 时，`cp` 会跟随符号链接并复制它指向的文件。在递归复制中，链接按链接复制。`--no-dereference`（`-P`）在两种情况下都把链接按链接复制。

`cp` 会不经询问直接覆盖已有文件。`--no-clobber`（`-n`）跳过已存在的文件，`--update`（`-u`）仅在源较新时才覆盖（否则跳过），`--interactive`（`-i`）在每次覆盖前询问。`--force`（`-f`）处理无法以写方式打开的目标文件（例如只读文件）：先删除它再重新复制。它与 `-n` 一起使用时不起作用，并且在 Windows 上未实现。

副本会保留源的权限位（mode）。`--preserve` 用一个列表替换它，指定要保留的属性：`mode`、`ownership`（Windows 上不支持）、`timestamps`、`context`（SELinux 安全上下文）、`links`（或 `link`）和 `xattr`。空列表表示都不保留，因此 `cp --preserve [] a.txt b.txt` 会让 `b.txt` 拥有新文件的默认权限。

```nu
cp --preserve [mode timestamps] report.pdf archive/
```

`--verbose`（`-v`）为每个文件打印一行，如 `'/home/me/a.txt' -> '/home/me/backup/a.txt'`。`--debug` 打印同一行并附上文件是如何被复制的，例如文件系统是否能克隆它。与 `mkdir`、`mv` 和 `rm` 不同，`cp --verbose` 打印文本而不是返回表格。`--progress`（`-p`）显示进度条，对大文件很有用。

### 移动和重命名文件

[`mv`](/commands/docs/mv.md) 重命名文件或目录，或把它移入一个已存在的目录。目录移动不需要任何额外标志。与 `cp` 一样，多个源需要一个目录作为目标：

```nu
mv draft.md final.md
mv *.log archive
```

`mv` 会不经询问直接覆盖已有目标。`--no-clobber`（`-n`）、`--update`（`-u`）和 `--interactive`（`-i`）的行为与 `cp` 中相同。`--progress`（`-p`）显示进度条。

`mv --verbose`（`-v`）返回一个包含 `source`、`destination` 和 `message` 列的表格，每个源一行，路径为绝对路径。

### 删除文件

[`rm`](/commands/docs/rm.md) 删除文件、符号链接和空目录。里面有内容的目录需要 `--recursive`（`-r`）；不带它时，`rm` 会报 "Cannot remove ... try --recursive"。`rm` 删除的是符号链接本身，不动它指向的目标。指向目录的链接带尾部 `/`（`rm mylink/`）是一个错误，会提示你去掉 `/`。

`rm` 把缺失的文件报告为错误；`--force`（`-f`）忽略缺失文件。`--interactive`（`-i`）在每个文件前询问，`--interactive-once`（`-I`）对整批只询问一次。没有这两个标志之一，你无法删除自己的主目录。

`rm` 出错后会继续。它会删除所有能删的，然后抛出第一个错误并打印其余错误。使用 `--verbose`（`-v`）时，它不抛出任何错误，而是返回一个包含 `path`、`deleted` 和 `error` 列的表格，每个路径一行。行的顺序不固定。

当你以 `.` 或绝对路径指名当前目录，或包含当前目录的目录时，`rm` 拒绝删除。错误为 "Cannot remove any parent directory"。

默认情况下，`rm` 永久删除文件。如果你更希望把它们移到系统回收站（Windows 上为回收站），请在配置中设置 `rm.always_trash`：

```nu
$env.config.rm.always_trash = true
```

`--trash`（`-t`）和 `--permanent`（`-p`）可为单次调用覆盖该设置。如果文件无法移入回收站，错误会建议使用 `--permanent`。回收站支持属于默认构建的一部分，但未启用 `trash-support` 特性的 Nushell 构建中没有它，在 Android 或 iOS 上也永远不可用。没有它时，`rm --trash` 会失败，请把 `rm.always_trash` 保持为 `false`。

### 检查磁盘使用量

[`du`](/commands/docs/du.md) 报告文件和目录占用了多少空间。不带参数时，它报告当前目录中的每个条目，包括隐藏的。像 `du *` 这样的 glob 会跳过隐藏名称，除非你加上 `--all`。每行有一个绝对路径 `path` 和两个大小：

- `apparent` 把文件大小相加，是大多数工具显示为文件大小的那个数字。
- `physical` 是磁盘上占用的空间。它通常更大，因为文件系统按整块分配空间，但对于稀疏文件或压缩文件也可能更小。

```nu
du site | update path { path basename }
# => ╭───┬──────┬──────────┬──────────╮
# => │ # │ path │ apparent │ physical │
# => ├───┼──────┼──────────┼──────────┤
# => │ 0 │ site │  73.3 kB │  77.8 kB │
# => ╰───┴──────┴──────────┴──────────╯
```

有多个硬链接的文件只计一次。符号链接按链接本身计入；`--deref`（`-r`）改为计入它指向的文件。

`--max-depth`（`-d`）设置 `du` 遍历多少层子目录。在 GNU `du` 中，`--max-depth` 只缩短报告；在 Nushell 中，超出限制的层级也不计入总计。在本例中，大部分数据是一张位于 `site/assets/img` 的 50 kB 图片，而 `--max-depth 1` 在进入该目录之前就停止：

```nu
du site --max-depth 1 | update path { path basename }
# => ╭───┬──────┬──────────┬──────────╮
# => │ # │ path │ apparent │ physical │
# => ├───┼──────┼──────────┼──────────┤
# => │ 0 │ site │  23.2 kB │  24.5 kB │
# => ╰───┴──────┴──────────┴──────────╯
```

`--exclude`（`-x`）跳过路径匹配某个 glob 的文件，如 `du --exclude *.log`；`--min-size`（`-m`）跳过小于指定字节数的文件。两者都会改变总计。`--long`（`-l`）增加 `directories` 和 `files` 列。每列都包含一张表格，列出直接位于其中的子目录或文件，列结构相同，因此你可以用 [`get`](/commands/docs/get.md) 逐层向下查看。

### 创建文件与设置时间戳

[`touch`](/commands/docs/touch.md) 对你指名的每个文件，若不存在则创建为空文件，若存在则设置它的访问时间和修改时间。它从不创建目录，所以当 `logs` 不存在时，`touch logs/today.txt` 会报 "Could not touch"。请先运行 `mkdir logs`。

带 `*`、`?` 或 `[` 的未加引号名称是 glob。`touch *.log` 会更新所有已存在的 `.log` 文件；若一个都没有，它会报 "No matches found for glob"，而不是创建一个名为 `*.log` 的文件。如果你想要那个文件，请给名称加引号。像 `touch [a.txt b.txt]` 这样的列表字面量也会被读作 glob，所以请改为展开列表：`touch ...$names`。

默认情况下两个时间都变成当前时间。下面这些标志可以选择另一个时间：

- `--timestamp`（`-t`）接受一个日期时间值。不带偏移的字面量（如 `2024-01-15T12:00:00`）按 UTC 处理，所以要表示本地时间请写成 `2024-01-15T12:00:00-06:00`。
- `--date`（`-d`）接受 GNU `touch` 能识别格式的文本：日期加时间，如 `"2024-03-01 12:00"`；或相对当前的时间，如 `yesterday`、`"2 hours ago"` 或 `"-1 month"`。无法识别的文本会产生 "Invalid date" 错误。
- `--reference`（`-r`）复制另一个文件的时间。与相对 `--date` 一起使用时，日期以参考文件的时间而非当前时间为基准。

`--timestamp` 不能与 `--date` 或 `--reference` 同时使用。`--modified`（`-m`）只改修改时间，`--access`（`-a`）只改访问时间。两者都给等同于都不给：

```nu
touch notes.txt
touch --timestamp 2024-01-15T12:00:00 notes.txt
touch --modified --date "2024-03-01 12:00" notes.txt
touch --reference notes.txt --date "-1 day" copy.txt
ls --long *.txt | select name modified accessed | update modified { format date "%F" } | update accessed { format date "%F" }
# => ╭───┬───────────┬────────────┬────────────╮
# => │ # │   name    │  modified  │  accessed  │
# => ├───┼───────────┼────────────┼────────────┤
# => │ 0 │ copy.txt  │ 2024-02-29 │ 2024-01-14 │
# => │ 1 │ notes.txt │ 2024-03-01 │ 2024-01-15 │
# => ╰───┴───────────┴────────────┴────────────╯
```

`--no-create`（`-c`）跳过不存在的名称，且不报错。当名称是符号链接时，`touch` 改变链接所指文件的时间；在支持的系统上，`--no-deref`（`-s`）改为改变链接自身的时间。名称 `-` 代表标准输出，所以 `touch -` 改变 stdout 所连接对象的时间。

### 临时文件与目录

[`mktemp`](/commands/docs/mktemp.md) 创建一个随机名称的文件并返回它的绝对路径。`--directory`（`-d`）改为创建目录。在 Linux 和 macOS 上，只有你能使用它创建的东西：文件获得 `rw-------` 权限，目录获得 `rwx------`。Nushell 之后不会删除它们，所以用完请自行删除：

```nu
let work = mktemp --directory
"hello" | save ($work | path join input.txt)
# ... 使用 $work 中的文件 ...
rm --recursive $work
```

不带参数时，名称是 `tmp.` 后跟十个随机字符，位于系统的临时目录中。在 Linux 和 macOS 上是 `TMPDIR`，在 Windows 上是 `TMP` 或 `TEMP`，均以 Nushell 启动时的设置为准。未设置 `TMPDIR` 时，Linux 使用 `/tmp`，macOS 使用 `/var/folders` 下你的临时目录。它与 [`$nu.temp-dir`](./special_variables.md#nu) 是同一个目录，但 `mktemp` 不解析其中的符号链接，因此在 macOS 上它的路径以 `/var/folders` 开头，而 `$nu.temp-dir` 是 `/private/var/folders`。

模板参数用于设定名称。其中最后一段连续的 `X`（至少三个）会变成随机字符。使用模板时，文件放在当前目录中，除非你加上 `--tmpdir`（`-t`）放到临时目录，或加上 `--tmpdir-path`（`-p`）放到别的目录。相对的 `--tmpdir-path` 给出相对结果。`--suffix` 在随机部分之后添加文本，此时模板必须以 `X` 结尾。`--dry` 只返回名称而不创建任何东西：

```nu
mktemp --dry
# => /tmp/tmp.GwOUqXVkaY
mktemp --dry --suffix .csv
# => /tmp/tmp.moSjapA94V.csv
mktemp --dry --tmpdir report.XXX
# => /tmp/report.Uh1
mktemp --dry --tmpdir-path logs run-XXXXXX.log
# => logs/run-xvB1Rp.log
```

模板是文件名，不是路径。请把目录放到 `--tmpdir-path` 中：

```nu
try { mktemp logs/report.XXX } catch {|e| $e.msg }
# => invalid template, 'logs/report.XXX', contains directory separator
try { mktemp report.XX } catch {|e| $e.msg }
# => too few X's in template 'report.XX'
```

含 `/` 的 `--suffix` 同样会报错，不存在的 `--tmpdir-path` 目录也会报错，除非你加上 `--dry`。
