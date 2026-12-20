# 使用 SQLite

Nushell 内置了 SQLite。你可以打开一个 SQLite 数据库文件并对它运行 SQL，也可以把表格放在由 `stor` 命令管理的内存数据库中。[`query db`](/commands/docs/query_db.md) 和 [`schema`](/commands/docs/schema.md) 命令对两者都适用。

## 数据库文件与内存数据库

大多数任务对两种数据库来说都一样。区别在于如何取得数据库值以及如何向其中写入：

| 任务                 | 数据库文件                                         | 内存数据库                                         |
| -------------------- | -------------------------------------------------- | -------------------------------------------------- |
| 取得数据库           | `open app.db`                                      | `stor open`                                        |
| 运行 SQL             | `open app.db \| query db "..."`                    | `stor open \| query db "..."`                      |
| 读取一张表           | `open app.db \| get users`                         | `stor open \| get users`                           |
| 创建一张表           | `into sqlite`，或用 `query db` 执行 `create table` | `stor create`，或用 `query db` 执行 `create table` |
| 添加行               | `into sqlite`，或用 `query db` 执行 `insert`       | `stor insert`                                      |
| 修改或删除行         | 用 `query db` 执行 `update` 或 `delete`            | `stor update`、`stor delete`                       |
| 列出表和列           | `schema`                                           | `schema`                                           |
| 在 Nu 退出后保留数据 | 它本来就是文件                                     | `stor export`，并用 `stor import` 加载             |

[加载数据](./loading_data.md#sqlite) 展示了如何打开文件、用参数运行查询，以及用 [`into sqlite`](/commands/docs/into_sqlite.md) 写出表格，还包括 `into sqlite` 为每种 Nushell 类型选取的 SQLite 列类型。当你 `get` 一张表时，`select`、`first` 等部分过滤器会成为 SQL 查询的一部分，内存数据库也是如此，正如[来自 SQLite 文件的表格](/lang-guide/chapters/filters/selecting_data.md#tables-from-a-sqlite-file) 所述。

两种数据库是同一种值，`describe` 会把它显示为 `SQLiteDatabase`。`query db`、`schema`、`get` 和 `columns` 都能接受任一种。`query db` 和 `schema` 对任何其他输入都会报 `Can't convert to database` 错误。

## 内存数据库

`stor` 命令作用于一个驻留在内存中的 SQLite 数据库。当你在一个会话中收集数据、又想对其使用 SQL（例如连接 `join` 或 `group by`）而不想生成文件时，就用它。每条 `stor` 命令都会返回整个数据库，因此在 REPL 中它们每一个都会打印出所有表格。不想这样时加上 `| ignore`。

```nu
stor create --table-name people --columns {name: str, age: int, admin: bool}
# => ╭────────┬────────────────╮
# => │ people │ [list 0 items] │
# => ╰────────┴────────────────╯
stor insert --table-name people --data-record {name: Alice, age: 30, admin: true} | ignore
[[name age]; [Bob 25] [Carol 41]] | stor insert --table-name people | ignore
stor open | query db "select * from people where age > ?" --params [26]
# => ╭───┬───────┬─────┬───────╮
# => │ # │ name  │ age │ admin │
# => ├───┼───────┼─────┼───────┤
# => │ 0 │ Alice │  30 │     1 │
# => │ 1 │ Carol │  41 │       │
# => ╰───┴───────┴─────┴───────╯
```

### 存活时长

Nushell 在启动时、读取[配置文件](./configuration.md) 之前就创建该数据库，因此 `config.nu` 里已经可以使用 `stor`。数据库一直存在到该 Nushell 进程退出。没有任何机制替你保存它，所以想保留数据就用 [`stor export`](#保存与加载)。

在同一个 Nushell 进程中运行的一切都共享这个数据库：你在 REPL 中输入的每一行、`source` 的脚本、自定义命令和闭包，包括 `par-each` 在其他线程上运行的闭包，以及用 `job spawn` 启动的后台任务：

```nu
stor create --table-name hits --columns {n: int} | ignore
1..5 | par-each {|n| stor insert --table-name hits --data-record {n: $n} } | ignore
stor open | query db "select count(*) as rows from hits"
# => ╭───┬──────╮
# => │ # │ rows │
# => ├───┼──────┤
# => │ 0 │    5 │
# => ╰───┴──────╯
```

另一个 Nushell 进程有它自己的数据库，初始为空。这包括你以 `nu script.nu` 运行的脚本，以及用 `nu -c` 运行的命令。

### 创建表

[`stor create`](/commands/docs/stor_create.md) 根据 `--table-name` 和一个把每个列名映射到类型名的 `--columns` 记录来创建表格。这些类型名不是 Nushell 类型，每一个都会变成一种 SQLite 列类型：

| 类型名     | SQLite 列类型  | 说明                                                 |
| ---------- | -------------- | ---------------------------------------------------- |
| `int`      | `INTEGER`      |                                                      |
| `float`    | `REAL`         |                                                      |
| `str`      | `VARCHAR(255)` | SQLite 不强制 255 的限制，因此更长的字符串会完整存储 |
| `bool`     | `BOOLEAN`      | 存储为 `1` 或 `0`                                    |
| `datetime` | `DATETIME`     | 插入时未带此列的行会得到当前 UTC 时间                |
| `json`     | `JSON`         | 列表和记录存储为 JSON 文本，并作为 Nushell 值读回    |
| `jsonb`    | `JSONB`        | 与 `json` 相同                                       |

类型名不区分大小写。任何其他名称都会报 `Unsupported column data type. Please use: int, float, str, bool, datetime, json, jsonb`。[`schema`](#用-schema-查看数据库) 会显示创建了什么，包括 `datetime` 列得到的默认值：

```nu
stor create --table-name events --columns {id: int, score: float, title: str, done: bool, at: datetime, meta: json, tags: jsonb} | ignore
stor open | schema | get tables.events.columns | select name type default
# => ╭───┬───────┬──────────────┬──────────────────────────────────────╮
# => │ # │ name  │     type     │               default                │
# => ├───┼───────┼──────────────┼──────────────────────────────────────┤
# => │ 0 │ id    │ INTEGER      │                                      │
# => │ 1 │ score │ REAL         │                                      │
# => │ 2 │ title │ VARCHAR(255) │                                      │
# => │ 3 │ done  │ BOOLEAN      │                                      │
# => │ 4 │ at    │ DATETIME     │ STRFTIME('%Y-%m-%d %H:%M:%f', 'NOW') │
# => │ 5 │ meta  │ JSON         │                                      │
# => │ 6 │ tags  │ JSONB        │                                      │
# => ╰───┴───────┴──────────────┴──────────────────────────────────────╯
```

表名和列名会原样进入 SQL 语句，不带引号。含空格的名称，或像 `order`、`group` 这样是 SQL 关键字的名称，会报语法错误。创建已存在的表会报 `table people already exists`。

`stor create` 无法声明主键、`NOT NULL` 或 `UNIQUE` 列、外键或索引。需要这些时，用 `query db` 发送你自己的 `CREATE TABLE` 语句。`stor` 命令对结果的处理与任何其他表一样：

```nu
stor open | query db "create table owners (name text primary key)" | ignore
stor open | query db "create table pets (id integer primary key, name text not null unique, owner text references owners(name))" | ignore
stor open | query db "create index pets_owner on pets (owner)" | ignore
```

Nushell 内置的 SQLite 从一开始就检查外键。SQLite 自身默认不检查，因此像 `sqlite3` 命令行 shell 这样的工具在你运行 `pragma foreign_keys = on` 之前不会检查它们。在内存数据库中，指向不存在父行的行，例如 `stor insert --table-name pets --data-record {name: Rex, owner: Nobody}`，会报 `FOREIGN KEY constraint failed`。要关闭检查，运行 `stor open | query db "pragma foreign_keys = off"`。它们会一直保持关闭，直到你重新打开或运行 `stor reset`。

### 添加行

[`stor insert`](/commands/docs/stor_insert.md) 从一条记录（用 `--data-record` 给出或作为输入）添加一行，或者为输入中列表或表格里的每条记录各添加一行。记录的键决定所用列，因此顺序可以任意，记录也可以省略某些列。被省略的列是 `NULL`，但 `datetime` 列会得到当前时间。

两者同时给出时，`--data-record` 优先，输入被忽略。这在闭包内部很重要，因为第一个命令会在你不显式传入的情况下得到闭包的输入。`$rows | each {|row| stor insert --table-name people --data-record $row }` 会为每一行插入一次 `$row`。

每一行都是一条独立的 `INSERT` 语句。当某一行失败时，它之前的行仍留在表中，而它之后的行不会被插入。这里 `Eve` 报 `table people has no column named email`，所以 `Dan` 进入而 `Fay` 没有：

```nu
[{name: Dan, age: 31} {name: Eve, email: eve@example.com} {name: Fay, age: 27}] | stor insert --table-name people
stor open | query db "select name, age from people"
# => ╭───┬───────┬─────╮
# => │ # │ name  │ age │
# => ├───┼───────┼─────┤
# => │ 0 │ Alice │  30 │
# => │ 1 │ Bob   │  25 │
# => │ 2 │ Carol │  41 │
# => │ 3 │ Dan   │  31 │
# => ╰───┴───────┴─────╯
```

要让一批操作要么全成要么全不成，请把它包在事务里：之前运行 `stor open | query db "begin"`，之后运行 `"commit"` 或 `"rollback"`。

你可能遇到的其他错误还有：表不存在时报 `no such table`，输入中含有记录以外的值时报 `only record input data is supported`，既没有输入也没有 `--data-record` 时报 `requires a table or a record`。

### 值的存储方式

`stor insert` 和 `stor update` 转换值的方式与 `into sqlite` 相同，如[加载数据](./loading_data.md#sqlite) 中的表格所示。`into sqlite` 无法为其创建列的范围（range）会存储为 JSON 文本，例如 `"1..3"`。闭包会报错。

随后 SQLite 应用列的类型。放进 `INTEGER` 列的数字字符串会存为整数，放进 `str` 列的整数会存为文本。不是数字的字符串仍是文本，即便在 `INTEGER` 列中，SQLite 也不会拒绝它。

`query db` 返回实际存储的内容：整数、浮点数、字符串、二进制和 `null`。声明为 `JSON` 或 `JSONB` 的列会作为 Nushell 列表和记录返回。其他什么都不做反向转换，因此 `bool` 列读出来是 `1` 或 `0`，`datetime` 列读出来是字符串。需要 Nushell 类型时使用 [`into bool`](/commands/docs/into_bool.md) 和 [`into datetime`](/commands/docs/into_datetime.md)：

```nu
stor insert --table-name events --data-record {id: "7", title: Launch, done: true, tags: [beta web]} | ignore
stor open | query db "select id, title, done, tags from events"
# => ╭───┬────┬────────┬──────┬──────────────╮
# => │ # │ id │ title  │ done │     tags     │
# => ├───┼────┼────────┼──────┼──────────────┤
# => │ 0 │  7 │ Launch │    1 │ ╭───┬──────╮ │
# => │   │    │        │      │ │ 0 │ beta │ │
# => │   │    │        │      │ │ 1 │ web  │ │
# => │   │    │        │      │ ╰───┴──────╯ │
# => ╰───┴────┴────────┴──────┴──────────────╯
```

`datetime` 列默认填入的时间，例如 `2026-11-14 23:30:42.144`，是 UTC 但没有偏移量，因此 `into datetime` 会把它读作本地时间。转换前加上 `Z`：`$row.at + "Z" | into datetime`。

### 读取数据库

[`stor open`](/commands/docs/stor_open.md) 返回该数据库。把它通过管道传给 `query db` 运行 SQL，传给 `get` 读取某张表，或传给 [`schema`](#用-schema-查看数据库) 查看其结构。单独使用 `stor open` 会显示每一张表，`stor open | columns` 列出它们的名称。`query db` 可以在其上执行任意 SQL 语句，例如 `create view`、`alter table` 或 `begin`。

### 修改与删除行

[`stor update`](/commands/docs/stor_update.md) 把一条记录（用 `--update-record` 给出或作为输入）中的列设置到所有匹配 `--where-clause` 的行上。它只接受单条记录，输入为表格时报 `only record input data is supported`。[`stor delete`](/commands/docs/stor_delete.md) 删除匹配 `--where-clause` 的行。

where 子句是不带 `WHERE` 关键字的 SQL 字符串，会原样进入语句。其中的字符串要加单引号。更新记录中的值会作为参数发送给 SQLite，因此不需要加引号：

```nu
stor update --table-name people --update-record {age: 26} --where-clause "name = 'Bob'" | ignore
stor delete --table-name people --where-clause "age > 40" | ignore
stor open | query db "select * from people"
# => ╭───┬───────┬─────┬───────╮
# => │ # │ name  │ age │ admin │
# => ├───┼───────┼─────┼───────┤
# => │ 0 │ Alice │  30 │     1 │
# => │ 1 │ Bob   │  26 │       │
# => │ 2 │ Dan   │  31 │       │
# => ╰───┴───────┴─────┴───────╯
```

::: warning
省略 `--where-clause` 时，两条命令都会作用于全部内容。`stor update` 修改每一行，而 `stor delete` 会删掉整张表，连列一起。

```nu
{admin: true} | stor update --table-name people | ignore
stor open | query db "select name, admin from people"
# => ╭───┬───────┬───────╮
# => │ # │ name  │ admin │
# => ├───┼───────┼───────┤
# => │ 0 │ Alice │     1 │
# => │ 1 │ Bob   │     1 │
# => │ 2 │ Dan   │     1 │
# => ╰───┴───────┴───────╯
```

:::

引用不存在列的 where 子句会报 `no such column`。表不存在时 `stor delete` 报 `no such table`；当另一张表中仍有行指向它而你要删除该表时，报 `FOREIGN KEY constraint failed`。

[`stor reset`](/commands/docs/stor_reset.md) 删除每一张表。它在这样做的过程中会关闭外键检查，因此互相引用的表不会阻碍它。完成后它会重新打开检查，即便你在重置之前曾把它们关掉。

### 保存与加载

[`stor export`](/commands/docs/stor_export.md) 把整个数据库写到一个新的 SQLite 文件，之后你可以用 `open` 读取它。它从不覆盖文件。当文件已存在时会报 `output file already exists`。

[`stor import`](/commands/docs/stor_import.md) 用某个 SQLite 文件的副本替换内存数据库。文件中没有的表随后就不存在了。路径不存在时报 `File not found`，文件不是 SQLite 数据库时报 `file is not a database`。这两种情况下内存数据库都不会改变。

两个命令都要给绝对路径，可由 [`path expand`](/commands/docs/path_expand.md) 从相对路径构造：

```nu
stor export --file-name ('backup.db' | path expand) | ignore
stor create --table-name notes --columns {text: str} | ignore
stor import --file-name ('backup.db' | path expand) | columns
# => ╭───┬────────╮
# => │ 0 │ people │
# => │ 1 │ hits   │
# => │ 2 │ events │
# => │ 3 │ owners │
# => │ 4 │ pets   │
# => ╰───┴────────╯
```

导出之后创建的 `notes` 表不见了。要从文件中复制一张表同时保留现有内容，请改用 SQL 挂载该文件：

```nu
[[sku price]; [A1 9.5] [B2 12.0]] | into sqlite prices.db --table-name prices
stor open | query db "attach database ? as saved" --params [('prices.db' | path expand)] | ignore
stor open | query db "create table prices as select * from saved.prices" | ignore
stor open | query db "detach database saved" | ignore
stor open | get prices
# => ╭───┬─────┬───────╮
# => │ # │ sku │ price │
# => ├───┼─────┼───────┤
# => │ 0 │ A1  │  9.50 │
# => │ 1 │ B2  │ 12.00 │
# => ╰───┴─────┴───────╯
```

要把数据库从一个会话带到下一个会话，请在退出前导出，并在 `config.nu` 中导入：

```nu
# 在 config.nu 中
let saved = $nu.data-dir | path join stor.db
if ($saved | path exists) { stor import --file-name $saved | ignore }
```

由于 `stor export` 不会覆盖，先删除旧文件：`rm --force $saved; stor export --file-name $saved`。

## 用 `schema` 查看数据库

[`schema`](/commands/docs/schema.md) 描述数据库文件或内存数据库中的表。它返回一个记录，内含一个 `tables` 记录，其中每张表有一个条目。每个条目包含四个列表：

- `columns`：每列的位置（`cid`）、`name`、声明的 `type`、是否 `notnull`、它的 `default`，以及它在主键中的位置（`pk`，不属于主键时为 `0`）
- `constraints`：SQLite 为 `UNIQUE` 约束创建的索引（`origin` 为 `u`），以及为非 `integer primary key` 的主键创建的索引（`origin` 为 `pk`）
- `foreign_keys`：每个指向另一张表的 `column_name`，连同它所指向的 `ref_table` 和 `ref_column`
- `indexes`：表上的每个索引，无论由约束还是 `create index` 创建，每个被索引的列占一行

对于[上文创建的](#创建表) `pets` 表：

```nu
stor open | schema | get tables.pets
# => ╭──────────────┬────────────────────────────────────────────────────────╮
# => │              │ ╭───┬─────┬───────┬─────────┬─────────┬─────────┬────╮ │
# => │ columns      │ │ # │ cid │ name  │  type   │ notnull │ default │ pk │ │
# => │              │ ├───┼─────┼───────┼─────────┼─────────┼─────────┼────┤ │
# => │              │ │ 0 │ 0   │ id    │ INTEGER │ 0       │         │ 1  │ │
# => │              │ │ 1 │ 1   │ name  │ TEXT    │ 1       │         │ 0  │ │
# => │              │ │ 2 │ 2   │ owner │ TEXT    │ 0       │         │ 0  │ │
# => │              │ ╰───┴─────┴───────┴─────────┴─────────┴─────────┴────╯ │
# => │              │ ╭───┬─────────────────────────┬─────────────┬────────╮ │
# => │ constraints  │ │ # │          name           │ column_name │ origin │ │
# => │              │ ├───┼─────────────────────────┼─────────────┼────────┤ │
# => │              │ │ 0 │ sqlite_autoindex_pets_1 │ name        │ u      │ │
# => │              │ ╰───┴─────────────────────────┴─────────────┴────────╯ │
# => │              │ ╭───┬─────────────┬───────────┬────────────╮           │
# => │ foreign_keys │ │ # │ column_name │ ref_table │ ref_column │           │
# => │              │ ├───┼─────────────┼───────────┼────────────┤           │
# => │              │ │ 0 │ owner       │ owners    │ name       │           │
# => │              │ ╰───┴─────────────┴───────────┴────────────╯           │
# => │              │ ╭───┬─────────────────────────┬─────────────┬───────╮  │
# => │ indexes      │ │ # │          name           │ column_name │ seqno │  │
# => │              │ ├───┼─────────────────────────┼─────────────┼───────┤  │
# => │              │ │ 0 │ sqlite_autoindex_pets_1 │ name        │ 0     │  │
# => │              │ │ 1 │ pets_owner              │ owner       │ 0     │  │
# => │              │ ╰───┴─────────────────────────┴─────────────┴───────╯  │
# => ╰──────────────┴────────────────────────────────────────────────────────╯
```

这些列表中的每个值都是字符串，数字也不例外，因此比较 `pk` 时要用 `"1"` 而不是 `1`。视图和触发器不会列出。文件的工作方式相同：

```nu
[[name age]; [Alice 30] [Bob 25]] | into sqlite people.db --table-name people
open people.db | schema | get tables.people.columns | select name type pk
# => ╭───┬──────┬─────────┬────╮
# => │ # │ name │  type   │ pk │
# => ├───┼──────┼─────────┼────┤
# => │ 0 │ name │ TEXT    │ 0  │
# => │ 1 │ age  │ INTEGER │ 0  │
# => ╰───┴──────┴─────────┴────╯
```
