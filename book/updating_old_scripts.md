---
prev:
  text: Best Practices
  link: /book/style_guide.md
next:
  text: Nu as a Shell
  link: /book/nu_as_a_shell.md
---

# Updating Old Scripts

Nushell changes between versions, and a script that was written for an older one may need a few edits. This page lists commands, flags and syntax that were removed or renamed, and code that still runs but returns something else.

If an error message points at a name that Nushell doesn't know, search for that name on this page. The version in the tables is the first one in which the old code no longer works or behaves differently.

This page was last updated for Nu 0.118.0. It starts with Nu 0.71 and doesn't cover every change. The [release notes](/blog/) describe the breaking changes of each version in detail.

[[toc]]

## Same Code, Different Result

Check these first, because most of them don't cause an error.

| Version | Code                              | What changed                                                       | To get the old result                                           |
| ------- | --------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| 0.118   | `from csv`, `from tsv`            | Numbers stay strings                                               | `from csv --infer`                                              |
| 0.117   | `group-by a --to-table`           | The group column keeps its type instead of being a string          | `group-by a --to-table \| update a { into string }`             |
| 0.116   | `mktemp --directory name.XXX`     | Creates the directory in the current directory                     | `mktemp --directory --tmpdir name.XXX`                          |
| 0.112   | `into value`                      | No longer turns strings into numbers, dates and so on              | `update cells { detect type }`                                  |
| 0.111   | `^cmd1 \| ^cmd2`, `^cmd \| lines` | An error in any external command of the pipeline stops the script  | Put the pipeline into `try { ... }`                             |
| 0.110   | `[a b] \| to md`                  | Lists become Markdown lists                                        | `str join (char newline)`                                       |
| 0.109   | `split column`                    | Columns without a name start at `column0` instead of `column1`     | Name the columns: `split column " " first second`               |
| 0.102   | `1000000b \| into string`         | File sizes are shown in metric units (`1.0 MB`)                    | `format filesize KiB`                                           |
| 0.101   | `group-by a --to-table`           | The first column is called `a` instead of `group`                  | `group-by a --to-table \| rename group items`                   |
| 0.100   | `10 / 2`                          | Always returns a float                                             | `10 // 2`, which rounds down                                    |
| 0.100   | `-5 mod 3`                        | Returns `1` instead of `-2`                                        |                                                                 |
| 0.99    | `decode base64`                   | Returns binary data                                                | `decode base64 \| decode`                                       |
| 0.98    | `let x = (^cmd)`                  | An error in the external command stops the script                  | `let x = (do { ^cmd } \| complete \| get stdout)`               |
| 0.96    | `from csv --noheaders`            | Columns start at `column0` instead of `column1`                    | Name the columns: `from csv --noheaders \| rename first second` |
| 0.94    | `str substring 0..2`              | Includes the character at the end of the range, as does `bytes at` | `str substring 0..<2`                                           |
| 0.91    | `let g = "*.txt"; ls $g`          | A string in a variable is a file name, not a glob pattern          | `ls ($g \| into glob)`                                          |
| 0.84    | `str replace "a." b`              | Searches for the text itself instead of a regular expression       | `str replace --regex "a." b`                                    |

## Syntax

| Version | Old                                | New                                   |
| ------- | ---------------------------------- | ------------------------------------- |
| 0.114   | `use std log`                      | `use std/log`                         |
| 0.105   | `$record.name` for a column `Name` | `$record.Name` or `$record.name!`     |
| 0.101   | `$list ++ 3`                       | `$list ++ [3]` or `$list \| append 3` |
| 0.101   | `def f [] -> int { ... }`          | `def f []: nothing -> int { ... }`    |
| 0.94    | `with-env [NAME value] { ... }`    | `with-env {NAME: value} { ... }`      |
| 0.91    | `^cmd $list`                       | `^cmd ...$list`                       |
| 0.90    | `def f [--flag: bool] { ... }`     | `def f [--flag] { ... }`              |
| 0.83    | `let-env NAME = value`             | `$env.NAME = value`                   |
| 0.73    | `$a && $b`, `$a \|\| $b`           | `$a and $b`, `$a or $b`               |

`$record.name!` ignores the case of the column name.

## Commands

| Version | Old                                            | New                                                                               |
| ------- | ---------------------------------------------- | --------------------------------------------------------------------------------- |
| 0.117   | `filter`                                       | `where`                                                                           |
| 0.112   | `job tag`                                      | `job describe`                                                                    |
| 0.112   | `random dice`                                  | `use std/random; random dice`                                                     |
| 0.103   | `fmt`                                          | `format number`                                                                   |
| 0.103   | `into bits`                                    | `format bits`                                                                     |
| 0.103   | `range 0..1`                                   | `slice 0..1`                                                                      |
| 0.102   | `date to-record`, `date to-table`              | `into record`                                                                     |
| 0.102   | `split-by`                                     | `group-by` with more than one column                                              |
| 0.100   | `enter`, `shells`, `n`, `p`, `g`               | `use std/dirs`, then `dirs add`, `dirs`, `dirs next`, `dirs prev`, `dirs goto`    |
| 0.99    | `decode new-base64`, `encode new-base64`       | `decode base64`, `encode base64`                                                  |
| 0.99    | `group 2`                                      | `chunks 2`                                                                        |
| 0.96    | `register`                                     | `plugin add`, then `plugin use`                                                   |
| 0.95    | `sys`                                          | `sys host`, `sys cpu`, `sys disks`, `sys mem`, `sys net`, `sys temp`, `sys users` |
| 0.92    | `str escape-glob`                              | Not needed, strings in variables are no longer glob patterns                      |
| 0.88    | `def-env`, `export def-env`                    | `def --env`, `export def --env`                                                   |
| 0.88    | `extern-wrapped`                               | `def --wrapped`                                                                   |
| 0.88    | `size`                                         | `str stats`                                                                       |
| 0.88    | `unfold 0 { ... }`                             | `generate { ... } 0`                                                              |
| 0.87    | `profile`                                      | `debug profile`                                                                   |
| 0.87    | `random integer`                               | `random int`                                                                      |
| 0.86    | `into decimal`                                 | `into float`                                                                      |
| 0.86    | `random decimal`                               | `random float`                                                                    |
| 0.84    | `date format`                                  | `format date`                                                                     |
| 0.83    | `format "{name}"`                              | `format pattern "{name}"`                                                         |
| 0.83    | `math pi`, `math e`, `math tau`                | `use std/math`, then `$math.PI`, `$math.E`, `$math.TAU`                           |
| 0.78    | `str collect`                                  | `str join`                                                                        |
| 0.76    | `benchmark`                                    | `timeit`                                                                          |
| 0.76    | `from eml`, `from ics`, `from ini`, `from vcf` | The plugin `nu_plugin_formats`                                                    |
| 0.76    | `str lpad --length 5 --character "0"`          | `fill --alignment right --width 5 --character "0"`                                |
| 0.76    | `str rpad --length 5 --character " "`          | `fill --alignment left --width 5 --character " "`                                 |
| 0.76    | `view-source`                                  | `view source`                                                                     |
| 0.75    | `fetch`, `post`                                | `http get`, `http post`                                                           |
| 0.74    | `math eval`                                    | Write the calculation as code: `1 + 1`                                            |
| 0.72    | `build-string a b`                             | `[a b] \| str join`                                                               |

## Flags

| Version | Old                                                      | New                                                  |
| ------- | -------------------------------------------------------- | ---------------------------------------------------- |
| 0.117   | `get`, `select`, `reject` with `--ignore-errors` (`-i`)  | `--optional` (`-o`)                                  |
| 0.117   | `get --sensitive`                                        | Not needed, this is the default                      |
| 0.116   | `to yaml --compact-list-indent`                          | `to yaml --list-indent compact`                      |
| 0.112   | `job spawn --tag`                                        | `job spawn --description`                            |
| 0.112   | `watch --debounce-ms 500`                                | `watch --debounce 500ms`                             |
| 0.104   | `do --ignore-shell-errors`, `do --ignore-program-errors` | `do --ignore-errors`                                 |
| 0.104   | `into datetime --list-human`                             | `date from-human --list`                             |
| 0.99    | `encode base64 --character-set url-safe`                 | `encode base64 --url`                                |
| 0.99    | `decode base64 --binary`                                 | Not needed, this is the default                      |
| 0.96    | `for --numbered x in $list { ... }`                      | `for x in ($list \| enumerate) { ... }`              |
| 0.95    | `str contains --not "a"`                                 | `not ($text \| str contains "a")`                    |
| 0.94    | `explore --reverse`                                      | `explore --tail`                                     |
| 0.93    | `commandline --append`, `--insert`, `--replace`          | `commandline edit --append`, `--insert`, `--replace` |
| 0.93    | `commandline --cursor`                                   | `commandline get-cursor`, `commandline set-cursor`   |
| 0.93    | `run-external --redirect-stdout` and similar             | Not needed, use pipes and redirections               |
| 0.88    | `glob --not`                                             | `glob --exclude`                                     |
| 0.88    | `table --start-number 1`                                 | `table --index 1`                                    |
| 0.87    | `to xml --pretty 2`                                      | `to xml --indent 2`                                  |
| 0.85    | `length --column`                                        | `columns \| length`                                  |
| 0.84    | `into duration --convert sec`                            | `into duration \| format duration sec`               |
| 0.76    | `each --numbered`, `par-each --numbered`                 | `enumerate \| each`, `enumerate \| par-each`         |

## Fields of `$nu`

| Version | Old                  | New              |
| ------- | -------------------- | ---------------- |
| 0.110   | `$nu.home-path`      | `$nu.home-dir`   |
| 0.110   | `$nu.temp-path`      | `$nu.temp-dir`   |
| 0.82    | `$nu.scope.commands` | `scope commands` |

The same goes for the other fields of `$nu.scope`, such as `$nu.scope.aliases`.

## Deprecated

These still work, but show a warning and will be removed at some point.

| Since | Old                                    | New                              |
| ----- | -------------------------------------- | -------------------------------- |
| 0.118 | `du --min-size 1MB`                    | `du \| where apparent >= 1MB`    |
| 0.118 | `from csv --no-infer`                  | Not needed, this is the default  |
| 0.117 | `update cells --columns [a b] { ... }` | `update cells { ... } a b`       |
| 0.114 | `str downcase`, `str upcase`           | `str lowercase`, `str uppercase` |
