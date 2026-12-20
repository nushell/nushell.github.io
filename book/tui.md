# Building TUIs with `tui`

The `tui` family of commands lets you build interactive terminal user interfaces (TUIs) and pop-up dialogs from a Nushell pipeline, without writing any Rust. You compose widgets such as tables, trees, search boxes, previews, images, menus, text boxes, and buttons, then hand the result to [`tui run`](/commands/docs/tui_run.md). When the user quits or makes a selection, `tui run` returns a record describing what they picked and the state of every widget.

```nu
ls | tui label --titlebar "files" | tui table | tui run
```

That one line opens a full-screen, scrollable file list. Use the arrow keys (or `j`/`k`) to move, press `Enter` to return the highlighted row, or press `q` or `Esc` to quit without a selection.

::: tip `tui` or `explore`?
[`explore`](explore.md) is a ready-made pager for looking through any structured value. `tui` is a toolkit for building your own interface: a file picker, a confirmation dialog, a history search, a dashboard, or a small form. Both commands use the same color conversions, so Nushell styles look the same in each.
:::

`tui run` always draws on the terminal's alternate screen, so your shell and scrollback come back untouched when the TUI closes. When you pipe or capture the output of a script, the TUI still draws on the terminal. If `pick.nu` ends in `ls | tui table | tui run | get selected.name`, then `let file = nu pick.nu | str trim` gets only the name. [`tui debug`](/commands/docs/tui_debug.md) draws the same interface into a string instead of the terminal. That makes it useful for scripts and tests, and every example on this page that shows output uses it.

## Commands at a Glance

Every `tui` command except `tui run` and `tui debug` is a _builder_: it adds a widget to a `tui` value and returns the updated value.

| Command                                          | Positional       | Notable flags                                                                                                     | Purpose                                                                                     |
| ------------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`tui label`](/commands/docs/tui_label.md)       | text or closure  | `--titlebar`, `--status`                                                                                          | Static text, the title bar, or the status bar. A closure follows a row.                     |
| [`tui table`](/commands/docs/tui_table.md)       | source closure   | `--columns`, `--column-sizes`, `--multi`, `--index`, `--icons`, `--path-columns`, `--capture-keys`, `--on-select` | A navigable table. Scalars show as a single `item` column.                                  |
| [`tui tree`](/commands/docs/tui_tree.md)         | source closure   | `--walk`, `--column`, `--multi`, `--on-select`                                                                    | Nested records and lists, or a directory walk.                                              |
| [`tui select`](/commands/docs/tui_select.md)     | list of items    | `--display`, `--multi`, `--index`, `--on-select`                                                                  | A radio list, or a checkbox list with `--multi`.                                            |
| [`tui log`](/commands/docs/tui_log.md)           | source closure   | `--max-lines`                                                                                                     | An append-only log that follows the end of a stream.                                        |
| [`tui progress`](/commands/docs/tui_progress.md) | source closure   | `--value`, `--total`, `--label`                                                                                   | A progress bar.                                                                             |
| [`tui preview`](/commands/docs/tui_preview.md)   | closure          | `--from`, `--max-bytes`, `--threads`, `--on-change`, `--image-fit`                                                | Text or an image for the highlighted row: a file's contents, or whatever a closure returns. |
| [`tui image`](/commands/docs/tui_image.md)       | path or bytes    | `--image-fit`, `--image-width`, `--image-height`                                                                  | One fixed image.                                                                            |
| [`tui search`](/commands/docs/tui_search.md)     |                  | `--bind`, `--placeholder`, `--fuzzy`, `--case-sensitive`, `--columns`                                             | A search box that filters the lists in its scope as you type.                               |
| [`tui textbox`](/commands/docs/tui_textbox.md)   |                  | `--placeholder`, `--value`                                                                                        | An editable text field.                                                                     |
| [`tui button`](/commands/docs/tui_button.md)     | label, hook      |                                                                                                                   | Runs a hook, or submits its label, when activated.                                          |
| [`tui menu`](/commands/docs/tui_menu.md)         | list of entries  |                                                                                                                   | A menu bar with mnemonics, drop-downs, and actions.                                         |
| [`tui split`](/commands/docs/tui_split.md)       | list of children | `--vertical`, `--sizes`, `--ratio`                                                                                | Side-by-side (or stacked) panes with draggable dividers.                                    |
| [`tui box`](/commands/docs/tui_box.md)           | title, children  |                                                                                                                   | A titled, bordered group of widgets.                                                        |
| [`tui tab`](/commands/docs/tui_tab.md)           | title, children  |                                                                                                                   | A page in the tab bar.                                                                      |
| [`tui bind`](/commands/docs/tui_bind.md)         | key, hook        | `--when`, `--label`                                                                                               | Runs a hook when a key or a sequence of keys is pressed.                                    |
| [`tui context`](/commands/docs/tui_context.md)   | record           |                                                                                                                   | State that the hooks share.                                                                 |
| [`tui theme`](/commands/docs/tui_theme.md)       | record           |                                                                                                                   | Colors and glyphs for this TUI only.                                                        |
| [`tui run`](/commands/docs/tui_run.md)           | hook             | `--dialog`, `--size`, `--refresh`, `--no-mouse`                                                                   | Runs the interface until the user submits or quits.                                         |
| [`tui debug`](/commands/docs/tui_debug.md)       | hook             | `--keys`, `--until`, `--size`, `--dialog`                                                                         | Renders without a terminal and reports the layout, focus order, and pages.                  |

In addition, every command that adds a widget accepts `--id` (a stable name for the widget) and `--focus` (start with this widget focused). The data widgets (`label`, `table`, `tree`, `select`, `log`, and `progress`) also accept `--data` and `--from`, which are described in [Where Widgets Get Their Data](#where-widgets-get-their-data). The widgets that draw a titled border (`table`, `tree`, `select`, `log`, `preview`, `image`, `search`, and `textbox`) accept `--title` and `--border`, which are described in [Border Titles](#border-titles) and [Border Lines](#border-lines). `tui box` and `tui menu` accept `--border` too.

## Your First TUI

### Inspecting a `tui` Value

Because builders only describe the interface, you can look at what you have built before running it:

```nu
tui label --titlebar "App" | tui table | describe
# => tui

tui label --titlebar "App" | tui table | get widgets.type
# => ╭───┬───────╮
# => │ 0 │ label │
# => │ 1 │ table │
# => ╰───┴───────╯
```

Each widget record has an `id`, a `type`, and, for containers, `children`. Other fields depend on the kind of widget. For example, a label's `slot` is `titlebar`, `status`, or `content` (inline text), and a widget built with `--title` or `--border` has a `title` or `border` field.

### Rendering Without a Terminal

`tui debug` returns a record. Its `screen` field holds the painted text:

```nu
tui label --titlebar "hello" | tui label --status "ready" | tui debug --size [40 6] | get screen
# =>  hello
# =>
# =>
# =>
# =>
# =>  ready  q:quit
```

The status bar appends short hints about the keys that do something: `tab:focus` needs two widgets that can take the focus, and `[:page` needs tabs. ANSI colors in the text are drawn. The default canvas is 80×24; `--size [width height]` changes it.

### Getting a Selection Back

Pipe rows into [`tui table`](/commands/docs/tui_table.md) and run it. `Enter` submits the highlighted row:

```nu
let picked = ls | tui table --columns [name type size] | tui run
if $picked.action == "submit" {
    $picked.selected
}
```

`tui debug --keys` replays key presses, so you can check the same behavior in a script:

```nu
[{name: a}, {name: b}] | tui table | tui debug --keys [down enter] | get selected.name
# => b
```

If you don't pass `--columns`, the table shows every column of the input. Lists of scalars and ranges get a single `item` column:

```nu
1..20 | tui table | tui run
```

The highlighted row is drawn in reverse video, which the plain text of `screen` doesn't show. To check which row it is, read `values`:

```nu
[a b c] | tui table --id letters | tui debug --keys [down] | get values.letters | to nuon
# => {index: 1, row: b}
```

### Table Columns

`--column-sizes` sets the widths of the columns, with the same sizes as [`tui split --sizes`](#splits). Columns without an entry get `1fr`, an equal share of what is left:

```nu
[{name: a, size: 1kb, note: first}] | tui table --column-sizes [20 10] | tui debug --size [50 4] | get screen
# => ┌ table (1) ─────────────────────────────────────┐
# => │name                 size       note            │
# => │a                    1.0 kB     first           │
# => └────────────────────────────────────────────────┘
```

`--icons` (`-o`) puts an icon in front of file names, as [`table --icons`](/commands/docs/table.md) does. The icons need a [Nerd Font](https://www.nerdfonts.com/). Path columns, such as the `name` column of `ls`, get the icons and the colors of `LS_COLORS`. `--path-columns` names other columns to treat as paths:

```nu
ls | insert base { get name | path basename } | tui table --columns [base size] --path-columns [base] --icons | tui run
```

Cells can contain ANSI colors, so `nu-highlight` and [`ansi`](/commands/docs/ansi.md) work in a table too. A search matches the text of the cell, not its color codes. Hyperlinks, in a table as in other widgets, show their text and can't be clicked:

```nu
["ls | where size > 1kb" "open data.json | get items"] | each { nu-highlight } | tui table | tui run
```

## Layout

### Stacking Widgets

Widgets in the outer pipeline stack from top to bottom in the order they are added. Adjacent [`tui button`](/commands/docs/tui_button.md)s are the exception: they share one row, left to right.

```nu
tui label "Delete everything?" | tui button Yes | tui button No | tui debug --size [30 4] | get screen
# => Delete everything?
# =>  [ Yes ]  [ No ]
```

A few widgets are _chrome_ that belongs to the whole interface, and they can only be used in the outer pipeline:

- `tui label --titlebar` (the title bar at the top)
- `tui label --status` (the status bar at the bottom)
- `tui menu` (the menu bar)
- `tui tab` (pages)

Using one of them inside a container is an error.

### Splits

[`tui split`](/commands/docs/tui_split.md) divides its area between a list of child widgets: side by side by default, or stacked with `--vertical`. Children are built inside parentheses:

```nu
ls | tui split [ (tui table --columns [name type]) (tui preview) ] | tui run
```

`--sizes` gives one size per child. Missing entries default to `1fr`:

| Size                   | Meaning                                                |
| ---------------------- | ------------------------------------------------------ |
| `20`                   | 20 cells                                               |
| `"30%"` or `30%`       | 30 percent of the split                                |
| `"1fr"`, `"2fr"`       | A share of the remaining space; `2fr` gets twice `1fr` |
| `"min:10"`, `"max:40"` | At least, or at most, that many cells                  |

`--ratio 60` is shorthand for `--sizes [60% 1fr]`. Splits can be nested:

```nu
ls
| tui split --sizes [30 1fr] [
    (tui tree --walk)
    (tui split --vertical --ratio 70 [ (tui preview) (tui log) ])
  ]
| tui run
```

A one-cell handle sits between each pair of panes. Drag any handle with the mouse, and it lands as close to the pointer as the neighboring panes allow. From the keyboard, `Tab` to the split and use the arrow keys (or `hjkl`) to move the first divider. Each press moves it one cell, or a few cells on splits wider or taller than 100 cells. Every pane keeps at least one cell. `tui debug` reports the current sizes under `values`:

```nu
ls | tui split --ratio 60 [ (tui table) (tui preview) ] | tui debug | get values.split-0
# => ╭───┬─────╮
# => │ 0 │ 60% │
# => │ 1 │ 1fr │
# => ╰───┴─────╯
```

A split whose children all have a fixed height (buttons, labels, text boxes, and progress bars) is not divided into panes. It takes exactly the height of its children, draws no handle, and doesn't resize from the keyboard. Use this to stack buttons, or to place a text box next to a button:

```nu
tui split --vertical [ (tui button Yes) (tui button No) ] | tui debug --size [30 4] | get screen
# =>  [ Yes ]
# =>  [ No ]

tui label "name" | tui split [ (tui textbox --id name) (tui button Go) ] | tui debug --size [40 4] | get screen
# => name
# => ┌ input ───────────┐ [ Go ]
# => │▌                 │
# => └──────────────────┘
```

### Boxes

[`tui box`](/commands/docs/tui_box.md) draws a titled border around its children and can go anywhere, including inside a split:

```nu
ls | tui split [ (tui box "list" [ (tui search) (tui table) ]) (tui preview) ] | tui run
```

The children stack from top to bottom inside the border, and a box can hold other boxes:

```nu
tui box "outer" [ (tui label "first") (tui box "inner" [ (tui label "nested") ]) (tui label "last") ] | tui debug --size [30 7] | get screen
# => ┌ outer ─────────────────────┐
# => │first                       │
# => │┌ inner ───────────────────┐│
# => ││nested                    ││
# => │└──────────────────────────┘│
# => │last                        │
# => └────────────────────────────┘
```

### Border Titles

A bordered widget writes its name in the top border, followed by any state in parentheses, such as a row count. `--title` replaces the name and keeps the state:

```nu
[a b c] | tui table --title letters | tui debug --size [30 6] | get screen
# => ┌ letters (3) ───────────────┐
# => │item                        │
# => │a                           │
# => │b                           │
# => │c                           │
# => └────────────────────────────┘
```

| Widget         | Default title                         | With `--title files`                      |
| -------------- | ------------------------------------- | ----------------------------------------- |
| table          | `table (12)`, `table (12, 3 checked)` | `files (12)`, `files (12, 3 checked)`     |
| select, tree   | `select (4)`, `tree (40)`             | `files (4)`, `files (40)`                 |
| log            | `log`, `log (live)`, `log (paused)`   | `files`, `files (live)`, `files (paused)` |
| search         | `search`, `search (fuzzy)`            | `files`, `files (fuzzy)`                  |
| textbox        | `input`                               | `files`                                   |
| preview, image | The file's name, or `preview`         | `files (Cargo.toml)`, or `files`          |

A preview has no fixed name, because its border shows the file being previewed. With `--title`, the title comes first and the file name follows in parentheses. A search box also uses its `--title` as the placeholder, unless `--placeholder` is given. An empty `--title` is an error.

`tui box` takes its title as its first argument, and `tui label --titlebar` sets the bar at the top of the whole interface.

::: tip
`tui label --titlebar` used to be spelled `tui label --title`. The old spelling still works but prints a deprecation warning. Switch to `--titlebar`, because a later release will remove it.
:::

### Tabs

[`tui tab`](/commands/docs/tui_tab.md) turns a group of widgets into a page. The tab bar appears whenever there is at least one top-level tab:

```nu
ls
| tui tab "table" [ (tui table --columns [name type size]) ]
| tui tab "tree" [ (tui split [ (tui tree --walk) (tui preview) ]) ]
| tui run
```

Switch pages by clicking a tab, with `[` and `]`, with `Ctrl+Left` and `Ctrl+Right`, with `Ctrl+Tab` and `Ctrl+Shift+Tab`, or by pressing a digit (`1` to `9`) to jump to that page. Tabs cannot be nested.

```nu
ls | tui tab "a" [ (tui table) ] | tui tab "b" [ (tui table) ] | tui debug --keys ["2"] | get page
# => 1
```

Only the tab contents change from page to page. The title bar, menu bar, search boxes, and status bar from the outer pipeline stay on screen for every page:

```nu
[a b] | tui label --titlebar "app" | tui tab "one" [ (tui table) ] | tui tab "two" [ (tui label "page two") ] | tui label --status "ready" | tui debug --keys ["2"] --size [40 6] | get screen
# =>  app
# =>  one                 two
# => page two
# =>
# =>
# =>  ready  rows:2  page:2/2 two  [:page  q:
```

### Widget IDs

Each widget gets an automatic id made of its type and a number, such as `table-0` or `search-0`, counted separately for each kind of widget. When two containers each hold a `table-0`, the second is renumbered to `table-1`:

```nu
tui split [ (tui box "a" [(tui table)]) (tui box "b" [(tui table)]) ] | tui debug | get focus.order
# => ╭───┬─────────╮
# => │ 0 │ table-0 │
# => │ 1 │ table-1 │
# => │ 2 │ split-0 │
# => ╰───┴─────────╯
```

An explicit `--id` is never renumbered, and using the same explicit id twice is an error. Give a widget an `--id` whenever something else needs to refer to it, such as a `--from` flag, or when you want to read its state from the result record by a predictable name.

## Where Widgets Get Their Data

Each data widget shows the first of these that exists:

1. What its `--from` source or closure produces (see [Following a Row](#following-a-row)).
2. Its own `--data`, or the value piped into it inside a container's child list, as in `[(ls | tui table)]`.
3. The data of the nearest enclosing container.
4. The data piped into the outer pipeline.

`--data` can't be combined with `--from` or a closure, because the widget would never show it. `tui progress --value` follows the same rule.

This means one pipeline can feed every widget, or each pane can have its own rows:

```nu
ls | tui split [ (tui table) (tui tree) ] | tui run           # both show ls
tui split [ (ps | tui table) (ls | tui table) ] | tui run      # each has its own rows
tui split [ (tui table --data (ps)) (tui table --data (ls)) ] | tui run   # the same, spelled out
```

```nu
tui split [ ([1 2] | tui table) ([3] | tui table) ] | tui debug | get widgets.0.children.rows
# => ╭───┬───╮
# => │ 0 │ 2 │
# => │ 1 │ 1 │
# => ╰───┴───╯
```

Data piped into a child must have a widget to show it. If every widget in the child has its own `--data`, the piped rows have nowhere to go, and `tui run` and `tui debug` stop with an error:

```nu
tui split [ ([1 2] | tui table --data [a b]) ] | tui debug
# => Error: nu::shell::error
# =>
# =>   × piped data has no widget to show it
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ tui split [ ([1 2] | tui table --data [a b]) ] | tui debug
# =>    · ────┬────
# =>    ·     ╰── no widget in this child can show the data piped into it: each has its own --data or follows another widget's row, or there are none
# =>    ╰────
```

### Streams

Builders don't read the streams piped into them. `tui run` reads each stream on a background thread once the interface is open, so rows appear as they arrive. That includes external command output, ranges, and slow `each` pipelines:

```nu
# A new line every second, until you press q
1.. | each {|n| sleep 1sec; $"tick ($n)" } | tui log | tui run

# Follow a growing log file
^tail -f app.log | tui label --titlebar "app.log" | tui log | tui run

# A progress bar that moves as the stream runs
1..100 | each {|n| sleep 50ms; $n } | tui progress --total 100 | tui run
```

Streams piped into a widget in a child list are live too, so each pane can follow its own source:

```nu
tui split [ (^tail -f app.log | tui log) (ls | tui table) ] | tui run
```

When the interface closes, Nushell stops the streams that are still producing:

- An external command piped straight into a builder, as in `^tail -f app.log | tui log`, stops at once.
- An external command with other commands between it and the builder, as in `^tail -f app.log | lines | tui log`, stops at once in an interactive shell on Unix. In a script, with `nu -c`, or on Windows, it stops the next time it writes.
- Nushell code in the stream, such as an `each` closure, finishes the row it is on. Anything it prints while the TUI is open lands on the TUI's screen.

Each stream keeps about its newest 100,000 rows. Older rows are dropped in batches of 12,500, so up to 12,499 extra rows can be present between drops. `tui log --max-lines` raises the limit for a log when it is larger.

A few consequences of builders leaving the stream unread:

- A builder always returns a `tui` value, even when its input is a stream. `1.. | tui table | first` is an error, not the first input row.
- A `tui` value saved with `let` reads its stream on its first run. If the stream finished, later runs show the same rows. If the interface closed before the stream ended, later runs show no rows.
- When a hook returns data (see [The Hook Contract](#the-hook-contract)), that data replaces the piped data for the rest of the run, and the stream adds no more rows.

`tui debug` reads piped streams until they end (for up to five seconds) before painting, and keeps the newest rows just as `tui run` does. The `live` field of its result says whether a stream was still producing. Don't pipe an unbounded stream into it without a limit.

## Following a Row

### Previews

[`tui preview`](/commands/docs/tui_preview.md) shows text or an [image](#images) for the highlighted row of a list. Without a closure, it reads the file named in the row's `name` column, or by the row itself when the row is a plain string. Directories and binary files show a short note instead, and at most `--max-bytes` bytes (65536 by default) are read:

```nu
ls | tui split [ (tui table --columns [name type]) (tui preview) ] | tui run
```

The arrow keys stay on the table, and the preview follows along. To scroll the preview itself, move the focus to it with `Tab` or a click, then use the arrow keys, `j`/`k`, `PageUp`/`PageDown`, or `Home`/`End`. The preview follows the focused list, or else the nearest list in the same container, or else the first visible list. Use `--from <id>` to name the list explicitly.

A closure **without** parameters transforms the file text, which it receives as `$in`. ANSI colors in the result are drawn as colors, so `nu-highlight` or `bat` can add syntax highlighting:

```nu
ls | tui split [ (tui table) (tui preview { nu-highlight }) ] | tui run
```

The closure isn't run for directories and binary files. The text comes with metadata. Its `source` is the file's full path, and its `content_type` is a guess based on the file's extension, such as `text/x-toml` or `application/json`. [`nu-highlight`](/commands/docs/nu-highlight.md) ignores both. It takes only a string, and it always colors it as Nushell code, with the `shape_*` colors of `$env.config.color_config`. With `--reject-garbage`, it fails instead when part of the text would be colored as `shape_garbage`. To color only Nushell scripts, read the type with [`metadata access`](/commands/docs/metadata_access.md):

```nu
ls | tui split [ (tui table) (tui preview { metadata access {|m| if $m.content_type? == "application/x-nuscript" { nu-highlight } else { $in } } }) ] | tui run
```

If a preview closure fails, the pane shows `preview error:` and the error message.

A closure **with** one parameter receives the highlighted row. Nothing is read from disk; whatever the closure returns is shown:

```nu
$env.config.keybindings
| tui split [ (tui table --columns [name modifier keycode]) (tui preview {|row| $row.event | to nuon }) ]
| tui run
```

If reading the file or running the closure takes a while, add `--threads` (`-t`). The work then happens in the background, the pane shows `(loading...)`, and you can keep moving through the list. Moving on stops a closure that isn't done yet, along with any external command it started:

```nu
ls *.md | tui split [ (tui table --columns [name]) (tui preview --threads {|row| ^pandoc -t plain $row.name }) ] | tui run
```

A closure with a **second** parameter also receives a record of settings that your key bindings can change, see [Shared State](#shared-state).

### Images

An image file (PNG, JPEG, GIF, WebP, BMP, ICO, or TIFF) is drawn as a picture. The same goes for a closure that returns the bytes of one. The TUI uses the Kitty, Sixel, or iTerm2 graphics protocol when the terminal has one, and colored half blocks otherwise. `$env.config.tui.image_protocol` picks one yourself, or `none` to show a line of text such as `(image 64x32 png, 133 bytes)` instead.

These flags set the size. The picture keeps its proportions with all of them:

| Flag                              | Meaning                                                                  |
| --------------------------------- | ------------------------------------------------------------------------ |
| `--image-fit fit` (the default)   | Shrink it to fit the pane, but never enlarge it                          |
| `--image-fit scale`               | Shrink or enlarge it to fill the pane                                    |
| `--image-fit crop`                | Draw it at its own size and cut off what doesn't fit                     |
| `--image-width`, `--image-height` | Draw it at most this large, in cells or in percent of the pane (`"50%"`) |

```nu
ls *.png | tui split --sizes [30 1fr] [ (tui table --columns [name]) (tui preview --image-width "50%") ] | tui run
```

When the preview has the focus, `+` and `-` zoom, the arrow keys or `hjkl` move around, and `0` goes back to the first view.

[`tui image`](/commands/docs/tui_image.md) shows one fixed image, from a path or from bytes, and needs no list to follow:

```nu
tui split [ (tui image before.png) (tui image after.png) ] | tui run
```

`tui debug` can read the size and the format of an image without drawing it, as in `tui image logo.png | tui debug | get values.image-0.image`.

### Detail Views and Captions

Any data widget can follow a row in the same way. `--from <id>` names the source list, and a positional closure turns its highlighted row into this widget's data. A table becomes a detail view:

```nu
[{name: a, kids: [1 2]}, {name: b, kids: [3 4 5]}]
| tui split [ (tui table --id src --columns [name]) (tui table --from src {|r| $r.kids }) ]
| tui debug --keys [down] --size [50 7]
| get screen
# => ┌ table (2) ────────────┐│┌ table (3) ───────────┐
# => │name                   │││item                  │
# => │a                      │││3                     │
# => │b                      │││4                     │
# => │                       │││5                     │
# => │                       │││                      │
# => └───────────────────────┘│└──────────────────────┘
```

A label becomes a caption for the highlighted row:

```nu
[{name: a, size: 1kb} {name: b, size: 2kb}]
| tui table --columns [name]
| tui label {|row| $"size: ($row.size)" }
| tui debug --keys [down] --size [40 6]
| get screen
# => ┌ table (2) ───────────────────────────┐
# => │name                                  │
# => │a                                     │
# => │b                                     │
# => └──────────────────────────────────────┘
# => size: 2.0 kB
```

Without `--from`, a widget with a source closure follows the nearest list, just like a preview does. If the page shown has no table, tree, or select, it follows one on another [`tui tab`](#tabs) page. Without a closure, the row itself becomes the widget's data. A source closure re-runs only when the highlighted row changes or the pane is resized.

`tui run` and `tui debug` stop with an error when a closure has nothing to follow: there is no table, tree, or select at all, `--from` names a widget that doesn't exist or has no rows, `--from` names the widget itself, or the widgets could only follow each other. For example, a log of streamed lines with a closure but no list to follow:

```nu
1..5 | each {|n| $"tick ($n)"} | tui label --titlebar "ticks" | tui log { $in } | tui run
# => Error: nu::shell::error
# =>
# =>   × nothing for the closure to follow
# =>    ╭─[repl_entry #1:1:65]
# =>  1 │ 1..5 | each {|n| $"tick ($n)"} | tui label --titlebar "ticks" | tui log { $in } | tui run
# =>    ·                                                                 ───┬───
# =>    ·                                                                    ╰── `log-0` runs its closure on the highlighted row of a table, tree, or select, but none can be followed: a widget never follows its own row, or one that follows it. Add one, or drop the closure
# =>    ╰────
```

Drop the closure (`tui log`) to show the piped lines as they arrive.

### Fitting Output to a Pane

Preview and source closures see the inner size of their pane as `$env.TUI_WIDTH` and `$env.TUI_HEIGHT`:

```nu
[{name: a}]
| tui split [ (tui table) (tui preview {|row| $"w=($env.TUI_WIDTH) h=($env.TUI_HEIGHT)" }) ]
| tui debug --size [60 6]
| get screen
# => ┌ table (1) ─────────────────┐│┌ a ────────────────────────┐
# => │name                        │││w=27 h=4                   │
# => │a                           │││                           │
# => │                            │││                           │
# => │                            │││                           │
# => └────────────────────────────┘│└───────────────────────────┘
```

This matters for commands that size themselves to the terminal. [`table`](/commands/docs/table.md) without `-w` uses the full terminal width and overflows a pane, so pass the pane width instead:

```nu
ps | tui split [ (tui table --columns [pid name]) (tui preview {|p| $p | table -e -w $env.TUI_WIDTH }) ] | tui run
```

## Searching and Filtering

[`tui search`](/commands/docs/tui_search.md) adds a search box. As you type, it filters tables, logs, trees, and selects:

```nu
ls
| tui label --titlebar "files"
| tui search --placeholder "filter" --bind /
| tui table --columns [name type size]
| tui label --status "enter: pick  /: filter  q: quit"
| tui run
```

- Press the `--bind` key (here `/`) to focus the search box from anywhere except a text box. Give the search box `--focus` to start there, so typing filters right away.
- `Enter` submits the highlighted row of the filtered list, or the checked rows of a `--multi` list.
- The highlight and the checks stay on their rows while the list is filtered.
- `Esc` clears the query; pressing `Esc` again leaves the search box. While typing in the box, `q` is just the letter q.

By default, matching is a case-insensitive substring search over every field. `--fuzzy` uses the same matcher as `input list --fuzzy`, `--case-sensitive` respects case, and `--columns` limits matching to the listed columns:

```nu
[{name: alpha}, {name: gamma}]
| tui search --fuzzy --columns [name] --bind /
| tui table
| tui debug --keys "/,type:gm,enter"
| get selected.name
# => gamma
```

### Search Scope

A search box's position decides what it filters. In the outer pipeline, it filters every list. Inside a `tui split` or `tui box`, it only filters the lists in that container, and each search box keeps its own query:

```nu
ls
| tui split [
    (tui box "files" [ (tui search --bind /) (tui table --id files) ])   # filters only `files`
    (tui table --id other)                                               # never filtered
  ]
| tui run
```

`tui debug` shows the search each list is attached to in its `search_scope` field.

### Filtering by Key Chord

With `--capture-keys`, a key chord pressed while a table is focused becomes the filter query. Rows with reedline-style `modifier` and `keycode` fields match chords, so the `control` + `char_r` row in `$env.config.keybindings` matches `Ctrl+R`:

```nu
[
    {name: "history", modifier: "control", keycode: "char_r", mode: "emacs"}
    {name: "clear", modifier: "control", keycode: "char_l", mode: "emacs"}
]
| tui table --capture-keys
| tui debug --keys "ctrl+r,enter"
| get selected.name
# => history
```

This makes a quick keybinding explorer:

```nu
def "keys ui" [] {
    $env.config.keybindings
    | tui label --titlebar "keybindings"
    | tui search --placeholder "type to filter, or focus the list and press a chord" --bind /
    | tui table --capture-keys --columns [name modifier keycode]
    | tui label --status "/: search  chord: filter list  enter: pick  q: quit"
    | tui run
}
```

Some keys keep their normal meaning: the arrow keys, `hjkl`, `PageUp`/`PageDown`, `Home`/`End`, `Space`, `Tab`, `Shift+Tab`, `Enter`, `Esc`, `q`, `[`, and `]`, and the page digits when there are tabs. `Ctrl+C` always quits, and a chord bound with [`tui bind`](#key-bindings) runs its hook instead of becoming the query. Every other chord replaces the query, including `Ctrl+Left` and `Ctrl+Tab`, which switch pages elsewhere.

## Lists, Trees, and Pickers

### Choosing Several Rows

`--multi` turns a table, tree, or select into a checklist. `Space` checks the highlighted row, and `Enter` submits the checked rows (or the highlighted row, if nothing is checked). Checked rows that a search hides are submitted too. `--index` (on tables and selects) submits positions instead of rows, counted in the input and not in the filtered list:

```nu
[a b c] | tui table --multi | tui debug --keys [space down space enter] | get selected
# => ╭───┬───╮
# => │ 0 │ a │
# => │ 1 │ b │
# => ╰───┴───╯

[a b c] | tui table --index | tui debug --keys [down enter] | get selected
# => 1
```

### Select Lists

[`tui select`](/commands/docs/tui_select.md) shows a radio list of items from its argument, `--data`, or the pipeline:

```nu
tui select [small medium large] | tui debug --keys [down enter] | get selected
# => medium
```

`--display` chooses the label for each item: either a column name or a closure. The original item is what gets selected, just as with `input list --display`:

```nu
[{n: 1, label: one} {n: 2, label: two}] | tui select --display label | tui debug --keys [down enter] | get selected
# => ╭───────┬─────╮
# => │ n     │ 2   │
# => │ label │ two │
# => ╰───────┴─────╯
```

With `--multi`, it becomes a list of checkboxes:

```nu
tui select --multi [a b c] | tui debug --keys [space down] --size [26 5] | get screen
# => ┌ select (3, 1 checked) ─┐
# => │[x] a                   │
# => │[ ] b                   │
# => │[ ] c                   │
# => └────────────────────────┘
```

::: details When `input list` is enough
For a single question, [`input list`](/commands/docs/input_list.md) needs no `tui` pipeline. It draws the list below the prompt line instead of on the alternate screen, and returns the chosen item, or `null` when you cancel. A range as input returns the chosen number. While it waits, the list looks like this:

```nu
[alpha beta gamma] | input list --multi "pick"
# => pick
# => > [ ] alpha
# =>   [ ] beta
# =>   [ ] gamma
# => [1-3 of 3, 0 selected]
```

- Move with the arrow keys, `j`/`k`, or `Ctrl+N`/`Ctrl+P`, and jump with `Home`/`End` and `PageUp`/`PageDown`. `Enter` confirms. `Esc` and `Ctrl+C` cancel, and so does `q` outside fuzzy mode.
- `--multi` (`-m`) shows checkboxes. `Space` toggles the highlighted item, `a` toggles them all, and `Ctrl+R` narrows the list to the checked items, which you can then uncheck. The result is a list.
- `--fuzzy` (`-f`) adds a filter line. Typing filters the list and highlights the matching characters. The filter line takes readline-style keys: `Ctrl+A`/`Ctrl+E` for the start and end, `Ctrl+B`/`Ctrl+F` and `Alt+B`/`Alt+F` to move by character and word, `Ctrl+U`/`Ctrl+K` to delete to the start or end, `Ctrl+W` or `Alt+Backspace` to delete a word, and `Ctrl+D` or `Delete` to delete the character under the cursor. With `--multi` as well, `Tab` and `Shift+Tab` toggle an item and move down or up, and `Alt+A` toggles all.
- `--case-sensitive` (`-s`) is `true`, `false`, or `smart`. `smart`, the default, ignores case unless the filter has an uppercase letter. `Alt+C` cycles through the three while the list is open.
- `--index` (`-i`) returns positions instead of items.
- `--display` (`-d`) takes a cell path or a closure that gives the text to show and to filter on. The original item is still what you get back.
- A list of records shows aligned columns. `Left`/`Right` or `h`/`l` scroll them sideways, or `Shift+Left`/`Shift+Right` in fuzzy mode. `--no-table` (`-t`), or `--display`, shows each record on one line instead. `--per-column` (`-c`) matches the filter against each column on its own, so a match can't run across two columns. `Alt+P` toggles it in fuzzy mode.
- The footer shows the visible range and, with `--multi`, the number checked. `--no-footer` (`-n`) hides it, and `--no-separator` hides the line under the filter.
- Colors come from `$env.config.color_config`: `search_result` for matches, `hints` for the footer, `separator` for lines, `row_index` for the markers, and `header` for column headers.

When Nushell runs without any terminal, `input list` fails with an I/O error (`nu::shell::io::uncategorized_error`), the same as [`input`](/commands/docs/input.md).
:::

### Trees

[`tui tree`](/commands/docs/tui_tree.md) shows nested records and lists. The top-level keys are the roots, and leaves are shown as `key: value`. `Right` (or `l`) expands a node, `Left` (or `h`) collapses it, and `Enter` submits it:

```nu
{a: {b: 1, c: 2}, d: [3, 4]} | tui tree | tui debug --keys [right down down down right] --size [30 9] | get screen
# => ┌ tree (6) ──────────────────┐
# => │▾ a                         │
# => │    b: 1                    │
# => │    c: 2                    │
# => │▾ d                         │
# => │    3                       │
# => │    4                       │
# => │                            │
# => └────────────────────────────┘
```

Any record expands into its fields, so the rows of `ls` open up to show `name`, `type`, `size`, and `modified`.

With `--walk`, rows whose `type` is `dir` (or `directory`) are treated as folders, and their contents are listed from disk when they are expanded. Relative paths are resolved against the current directory, and `--column` selects the path column (`name` by default):

```nu
ls | tui split [ (tui tree --walk) (tui preview) ] | tui run
```

An opened folder lists one `{name, type}` record per entry, sorted by name. The `name` is the entry's full path, and the `type` is `dir` or `file`. A symbolic link is listed as `file`, even when it points to a folder. The `dir` entries open the same way, and a `file` entry opens into its two fields. A folder that can't be read opens to nothing.

### Logs

[`tui log`](/commands/docs/tui_log.md) is an append-only view that follows the end of its data. Scrolling up (with the arrow keys, `PageUp`/`PageDown`, or the mouse wheel) pauses following, and the title changes to `log (paused)`. Scroll to the bottom, or press `End`, to resume. `--max-lines` (10000 by default) limits how many of the newest lines the log shows. Each item takes one line, so line breaks inside it show as spaces. A log, like a table or a preview, has a scrollbar on its right border when not everything fits:

```nu
1..30 | each {|n| $"tick ($n)" } | tui log | tui debug --size [30 6] | get screen
# => ┌ log ───────────────────────┐
# => │tick 27                     │
# => │tick 28                     │
# => │tick 29                     │
# => │tick 30                     █
# => └────────────────────────────┘
```

### Progress Bars

[`tui progress`](/commands/docs/tui_progress.md) shows `--value`, or else reads a number from its data: a number, the `value` field of a record, or the last number in a list. Values up to 1 are fractions; larger values are read against `--total` (100 by default):

```nu
tui progress --value 0.4 --label copying | tui debug --size [40 4] | get screen
# => copying 40% ████████████████████████████

[10 20 30] | tui progress --label done | tui debug --size [30 4] | get screen
# => done 30% █████████████████████
```

Because the last number in a list is used, a stream of numbers drives the bar as it runs, as in `1..100 | each {|n| sleep 50ms; $n } | tui progress --total 100`. With `--from` and a closure, the bar follows another widget's highlighted row instead.

## Making It Interactive

### The Hook Contract

Every closure that reacts to the user follows the same contract. That includes `tui bind`, `tui button`, menu actions, `--on-select`, and the closure passed to `tui run` or `tui debug`. The hook receives the state record (the same record that `tui run` returns, described in [The Result Record](#the-result-record)) both as `$in` and as its first parameter, if it declares one. What the hook returns decides what happens next:

| The hook returns                  | Effect                                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| nothing                           | Nothing changes                                                                                             |
| `{action: submit, selected: ...}` | The TUI closes with that selection                                                                          |
| `{action: quit}`                  | The TUI closes without a selection                                                                          |
| another `{action: ...}` record    | Changes one widget or the shared state, see [Changing a Widget from a Hook](#changing-a-widget-from-a-hook) |
| a list of `{action: ...}` records | Does each in turn                                                                                           |
| anything else                     | Replaces the shared data list, and a piped stream adds no more rows; every widget that reads it redraws     |

If a hook raises an error, the error is shown on the status bar as `error:...` and the TUI stays open. A TUI without a status bar shows it on the bottom border:

```nu
[a b] | tui table | tui bind x {|| error make {msg: boom} } | tui label --status "ready" | tui debug --keys [x] --size [50 6] | get screen
# => ┌ table (2) ─────────────────────────────────────┐
# => │item                                            │
# => │a                                               │
# => │b                                               │
# => └────────────────────────────────────────────────┘
# =>  ready  error:boom  focus:table-0  rows:2  q:quit
```

### Changing a Widget from a Hook

Besides `submit` and `quit`, a hook can return these actions. `id` is the widget's [id](#widget-ids):

| Action                                   | Effect                                                                                                                      |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `{action: select, index: 4, id?, data?}` | Moves the highlight of a list to a row, counted from 0. Without `id`, it's the focused list. `data` replaces the rows first |
| `{action: focus, id}`                    | Moves the focus to the widget                                                                                               |
| `{action: scroll, id, line}`             | Scrolls a preview to a line. A negative number counts from the end                                                          |
| `{action: columns, id, columns}`         | Shows these columns of a table                                                                                              |
| `{action: resize, id, sizes}`            | Gives a split new sizes, in the same form as `--sizes`                                                                      |
| `{action: data, value}`                  | Replaces the shared data list, like returning the value itself                                                              |
| `{action: context, value, id?}`          | Changes the [shared state](#shared-state)                                                                                   |
| `{action: suspend, hook, area?}`         | Closes the TUI for a moment and runs `hook`, see [Running Another Program](#running-another-program)                        |

```nu
[a b c] | tui table --id t | tui bind g {|| {action: select, id: t, index: 2} } | tui debug --keys g | get values.t.row
# => c
```

A record with an `action` that isn't in the list is an error. If your own rows have an `action` column, return them as `{action: data, value: $rows}`.

### Asking for a Value

A hook can open a second TUI with `tui run --dialog`. The dialog appears over the first one, which carries on when the dialog closes. Here `g` asks for a row number and jumps to that row:

```nu
0..99
| tui table --id t
| tui bind g {||
    let answer = tui textbox --placeholder "row" | tui run --dialog --size [30 8]
    if $answer.action == submit { {action: select, id: t, index: ($answer.selected | into int)} }
  }
| tui run
```

`Esc` closes this dialog, because the text box is its only widget.

### Running Another Program

A full-screen program, such as an editor or `fzf`, needs the terminal for itself. Return `{action: suspend, hook: {|state| ... }}` to lend it out. The TUI comes back when the closure is done, and what the closure returns counts as the result of the hook:

```nu
ls
| tui table --id files
| tui bind e {|| {action: suspend, hook: {|state| ^vim $state.values.files.row.name; ls }} }
| tui run
```

With `area: <id>`, the TUI stays on the screen and the program's output starts in the top-left corner of that widget. The closure finds the widget's position and size in `$state.area`. A dialog that a hook opened can't use `suspend`.

### Shared State

[`tui context`](/commands/docs/tui_context.md) gives the TUI a record of its own, for anything that isn't in a widget, such as the directory that a file browser is in. Hooks read it as `$state.context` and change it with `{action: context, value: {...}}`, which replaces only the keys it names. Changes to `$env` inside a hook are gone when the hook ends, so keep such values here:

```nu
ls
| tui table
| tui context {dir: (pwd)}
| tui bind backspace {|state|
    let up = $state.context.dir | path dirname
    [ {action: context, value: {dir: $up}} {action: data, value: (ls $up)} ]
  }
| tui run
```

A preview can keep state too. Its `--on-change` closure returns a record whenever another row is shown, and the preview closure receives that record, together with the keys of `tui context`, as its second parameter. `{action: context, id: <preview id>, value: {...}}` changes it, and the preview runs again. This turns the pages of a PDF:

```nu
ls *.pdf
| tui split [
    (tui table --columns [name])
    (tui preview --id view --threads --on-change {|| {page: 1} } {|row, ctx|
        ^pdftoppm -png -singlefile -f $ctx.page -l $ctx.page $row.name | complete | get stdout
    })
  ]
| tui bind n {|state| {action: context, id: view, value: {page: ($state.context.views.view.page + 1)}} }
| tui run
```

### Key Bindings

[`tui bind`](/commands/docs/tui_bind.md) runs a hook when a key is pressed anywhere in the TUI. The key is a chord string such as `ctrl+s`, `alt+r`, `f5`, or `x`, or a reedline-style record like the ones in `$env.config.keybindings`:

```nu
ls
| tui table --columns [name type size]
| tui bind ctrl+r {|| ls }                                                  # reload
| tui bind s {|state| {action: submit, selected: $state.selected.name} }    # submit just the name
| tui run
```

```nu
[a b] | tui table | tui bind ctrl+r {|| [x y z] } | tui debug --keys ctrl+r | get rows
# => 3

[a b] | tui table | tui bind {modifier: control, keycode: char_q} {|| {action: quit} } | tui debug --keys ctrl+q | get action
# => quit
```

A chord string joins `ctrl+`, `alt+`, `shift+`, and `super+` to a key name, in any order and any case, so `Ctrl+Shift+S` and `shift+ctrl+s` are the same chord. Letters ignore case, so `X` binds the `x` key. Write `shift+x` for an uppercase X. Whether a `super+` chord reaches the TUI depends on the terminal. In a record, `modifier` is `none`, `control`, `alt`, `shift`, `super`, or `meta` (the same as `super`), or a combination such as `control_shift`. `keycode` is `char_` and a letter, or a key name such as `enter`, `tab`, or `f5`.

Bindings take precedence over the built-in keys, except `Ctrl+C`. A binding without a modifier doesn't fire while you are typing in a search box or text box.

Several keys with spaces between them make a sequence. After the first key, a panel lists the keys that can follow, with their `--label`. A key that isn't in the list cancels the sequence:

```nu
ls
| tui table --id files --columns [name size]
| tui bind "m s" --label size {|| {action: columns, id: files, columns: [name size]} }
| tui bind "m n" --label "name only" {|| {action: columns, id: files, columns: [name]} }
| tui debug --keys [m] --size [40 8]
| get screen
| lines
| last 3
| str join "\n"
# => ┌ m ───────────────────────────────────┐
# => │ n → name only  s → size              │
# => └──────────────────────────────────────┘
```

A key can't run a hook on its own and start a sequence as well, so binding both `m` and `m s` is an error.

`--when <id>` limits a binding to the time that widget has the focus. If the hook then returns nothing, the widget gets the key as if there were no binding, so a hook can take a key for some rows only:

```nu
ls
| tui table --id files
| tui bind enter --when files {|state|
    if $state.selected.type == dir { ls $state.selected.name }   # open folders, submit anything else
  }
| tui run
```

### Reacting to the Selection

`--on-select` on a table, tree, or select runs a hook whenever the highlight moves. Use it for side effects outside the interface; printing from a hook would draw over the screen:

```nu
ls | tui table --on-select {|s| $s.selected.name | save -f last-picked.txt } | tui run
```

To show something about the selection on screen, use a widget that [follows the row](#following-a-row) instead:

```nu
ls | tui table --columns [name] | tui label {|row| $"selected: ($row.name)  ($row.size)" } | tui run
```

### Refreshing on a Timer

The closure passed to `tui run` is a hook that runs once before the first frame. With `--refresh`, it runs again at every interval, and its output replaces the shared data list (a piped stream then stops adding rows). The highlight and any search query are kept, and a failing refresh keeps the last good rows:

```nu
ls | tui table | tui run --refresh 1sec { ls }
```

`tui debug` runs its closure once before painting:

```nu
[{name: old}] | tui table --columns [name] | tui debug { [{name: new}] } --size [30 4] | get screen
# => ┌ table (1) ─────────────────┐
# => │name                        │
# => │new                         │
# => └────────────────────────────┘
```

### Menus

[`tui menu`](/commands/docs/tui_menu.md) adds a menu bar. Each entry is a string or a record of the form `{name, items?, action?}`. `items` opens as a drop-down, and `action` is a hook:

```nu
ls
| tui label --titlebar "Files"
| tui menu [
    {name: "&File", items: [
        {name: "&Reload", action: {|| ls }}
        {name: "&Parent", action: {|| ls .. }}
        "&Quit"
    ]}
    {name: "&Sort", items: [
        {name: "by &Name", action: {|| ls | sort-by name }}
        {name: "by &Size", action: {|| ls | sort-by size }}
        {name: "by &Modified", action: {|| ls | sort-by modified }}
    ]}
    "&Help"
  ]
| tui table --columns [name type size modified]
| tui label --status "alt+f: file  alt+s: sort  q: quit"
| tui run
```

- **Mnemonics:** An `&` before a letter picks that letter as the entry's shortcut and underlines it. Without `&`, the first letter is used. `Alt+F` opens the File menu from anywhere except a text field. Inside an open drop-down, the letter alone picks an entry, so `Alt+S` followed by `N` sorts by name.
- **Keys:** `Left`/`Right` (or `h`/`l`) move along the bar. `Down` or `Enter` opens the drop-down (or activates an entry without one). `Esc` closes the drop-down. Entries can also be clicked.
- **Actions:** An entry with an `action` runs it as a hook when activated.
- **Submitting:** An entry without an action submits and closes the TUI. For a drop-down entry, `selected` is `{menu, item, row}`, where `row` is the highlighted row of the table, so the choice can act on it. For a bar entry without a drop-down, `selected` is its name.

```nu
[{name: x.txt}] | tui menu [{name: "&File", items: ["&Open" "&Quit"]}] | tui table | tui debug --keys "alt+f,o" | get selected | to nuon
# => {menu: File, item: Open, row: {name: "x.txt"}}

[a b] | tui menu [{name: "&File", items: [{name: "&Reload", action: {|| [x y z] }} "&Quit"]}] | tui table | tui debug --keys "alt+f,r" | get rows
# => 3
```

### Forms: Text Boxes and Buttons

[`tui textbox`](/commands/docs/tui_textbox.md) is an editable field and [`tui button`](/commands/docs/tui_button.md) is a focusable label. Use `Tab` and `Shift+Tab` to move between them:

```nu
tui label --titlebar "rename"
| tui label "new name"
| tui textbox --id name --placeholder "type a name"
| tui button Save {|s| $s.values.name | save name.txt; {action: quit} }
| tui button Cancel {|| {action: quit} }
| tui label --status "tab: next  enter: activate  esc: cancel"
| tui run
```

While a text box is focused, `q` is just a character and `Esc` leaves the field. If the text box is the only widget that can take the focus, `Esc` quits. The field holds a single line. `Left` and `Right` move the cursor, `Home` and `End` (or `Ctrl+A` and `Ctrl+E`) jump to either end, `Backspace` and `Delete` remove a character, and `Ctrl+U` clears the field. A search box takes the same editing keys. `Enter` submits, with the text as `selected`. The text is also available by id in `values`, and `--value` sets the initial text:

```nu
tui textbox --id name | tui debug --keys "type:bob,enter" | select action selected values | to nuon
# => {action: submit, selected: bob, values: {name: bob}}
```

Press `Enter` or `Space` on a focused button, or click it, to activate it. A button with a hook behaves like `tui bind`. A button without a hook submits its own label, so two plain buttons make a confirmation dialog. `Left`/`Right` (or `h`/`l`) move between buttons on the same row:

```nu
tui label "Delete?" | tui button Yes | tui button No | tui debug --keys [right enter] | get selected
# => No
```

## Running the TUI

### Pop-up Dialogs

`tui run --dialog` (`-d`) shows the same interface in a smaller floating window on the alternate screen. Without `--size`, the dialog is about three quarters of the terminal, and at least 40×12. Drag the title bar to move it, drag the bottom-right corner to resize it, or click `x` to close it:

```nu
[a b c] | tui label --titlebar "pick" | tui table | tui debug --dialog --size [40 10] | get screen
# => ┌ pick ───────────────────────────── x ┐
# => │ pick                                 │
# => │┌ table (3) ─────────────────────────┐│
# => ││item                                ││
# => ││a                                   ││
# => ││b                                   ││
# => ││c                                   ││
# => ││                                    ││
# => │└────────────────────────────────────┘│
# => └──────────────────────────────────────┘
```

`--no-mouse` turns off mouse capture, which lets your terminal's own text selection work.

### Keyboard and Mouse

| Keys                                                                          | Action                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`                                                           | Move focus. The focused widget gets the `border_focused` color. Focus starts on the widget built with `--focus`, or else on the first list, input, or button.               |
| Typing                                                                        | Goes to a focused search box or text box.                                                                                                                                   |
| `Enter`                                                                       | Submit the focused widget's selection. On a menu, open the drop-down or activate the entry.                                                                                 |
| `Space`                                                                       | Check the highlighted row of a `--multi` list, or activate a button.                                                                                                        |
| `Esc`                                                                         | In a search box, clear the query, then leave the box. In a text box, leave the field if there is another widget to go to. With a drop-down open, close it. Otherwise, quit. |
| Arrows, `hjkl`, `PageUp`/`PageDown`, `Home`/`End`                             | Move in tables, trees, and selects; scroll logs and previews; pan an image; move along a menu or a row of buttons; move a split's first divider.                            |
| `+` / `-` / `0`                                                               | Zoom the image in a focused preview in or out, or reset it.                                                                                                                 |
| `Alt+`letter                                                                  | Open the menu entry with that mnemonic.                                                                                                                                     |
| `q` (when not typing) or `Ctrl+C`                                             | Quit. `selected` is then `null`.                                                                                                                                            |
| `[` / `]`, `Ctrl+Left` / `Ctrl+Right`, `Ctrl+Tab` / `Ctrl+Shift+Tab`, `1`-`9` | Switch pages.                                                                                                                                                               |
| Mouse                                                                         | Click to focus and select, scroll with the wheel, drag split handles, click menu entries and buttons.                                                                       |

The focusable widgets are menus, tables, selects, trees, logs, previews, images, search boxes, text boxes, buttons, and split handles. Labels, progress bars, boxes, and tabs are not focusable.

### The Result Record

`tui run` returns a single record, and every hook receives the same record:

| Field      | Meaning                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `action`   | `submit`, `quit`, or (from `tui debug` only, when neither happened) `render`                                                          |
| `focused`  | The id of the focused widget                                                                                                          |
| `selected` | The focused widget's selection: a row, the checked rows, an index, a tree node, a `{menu, item, row}` record, text, or a button label |
| `page`     | The index of the current tab                                                                                                          |
| `values`   | The state of every widget, keyed by id                                                                                                |
| `rows`     | The length of the shared data list                                                                                                    |
| `live`     | Whether a stream is still producing rows                                                                                              |
| `context`  | The record from `tui context`, see [Shared State](#shared-state), or `null`                                                           |

`tui debug` adds `screen`, the resolved `widgets` tree, `focus` (the focus `order` and the `default` widget), and `pages`.

Each entry in `widgets` holds the builder's settings, plus `rect` (the widget's `x`, `y`, `width`, and `height` on the canvas) and `focusable`. Tables add `resolved_columns`, the columns they show, and `rows`, the number of rows left after filtering. Search boxes add their `query`. Previews and widgets built with `--from` or a source closure add the `source` widget they follow, and lists add the `search_scope` that filters them.

The shape of each entry in `values` depends on the widget:

| Widget           | Value                                                                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| search, text box | The text                                                                                                                                                                                                              |
| table, select    | `{index, row}` (plus `checked` with `--multi`). `index` is the row's position in the input, not in the filtered list                                                                                                  |
| tree             | `{index, path, value}`                                                                                                                                                                                                |
| log              | `{rows, follow}`                                                                                                                                                                                                      |
| preview, image   | `{title, text, scroll, row, context, image}`. `title` is the previewed file's name, or empty when nothing is previewed. `image` is `null` for text, otherwise a record with `width`, `height`, `format`, and the zoom |
| split            | The list of sizes                                                                                                                                                                                                     |
| progress         | The current value                                                                                                                                                                                                     |
| button           | The label                                                                                                                                                                                                             |

```nu
[{name: alpha} {name: beta}] | tui search | tui table | tui debug --keys "tab,type:be" | get values | to nuon
# => {"search-0": be, "table-0": {index: 1, row: {name: beta}}}
```

Read a widget's state by the id you gave it:

```nu
tui textbox --id name | tui run | get values.name
```

## Testing with `tui debug`

`tui debug --keys` replays a list of key tokens (or a comma-separated string of them) and returns the result record, including `screen`:

| Token                                                                                      | Meaning                     |
| ------------------------------------------------------------------------------------------ | --------------------------- |
| `enter`, `esc` (or `escape`), `tab`, `shift+tab` (or `backtab`)                            | Those keys                  |
| `up`, `down`, `left`, `right`, `home`, `end`, `pageup` (or `pgup`), `pagedown` (or `pgdn`) | Movement                    |
| `backspace` (or `bs`), `delete` (or `del`), `space`, `insert` (or `ins`)                   | Editing keys                |
| `ctrl+c`, `ctrl+r`, `alt+f`, `shift+s`, `super+k`, `f1`                                    | Modifiers and function keys |
| A single character, such as `q` or `/`                                                     | That key                    |
| `type:hello`                                                                               | Types those characters      |
| `click:COL,ROW`                                                                            | A left click                |
| `drag:COL,ROW`                                                                             | A left-button drag          |
| `scroll-up`, `scroll-down`                                                                 | The mouse wheel             |

Modifiers combine, as in `ctrl+shift+s`, and `shift+` with a letter sends the uppercase letter, like `type:S`. In the string form, `click:10,5` keeps its comma. `--until` stops the replay as soon as its closure returns `true` for the state record:

```nu
[a b c d] | tui table | tui debug --keys [down down down] --until {|s| $s.values.table-0.index == 1 } | get values.table-0.index
# => 1
```

`--size` sets the canvas size (clamped to 16-400 columns and 4-200 rows), and `--dialog` paints the pop-up frame. This makes `tui debug` a good fit for tests:

```nu
use std/assert

def pick-size [] { tui select [small medium large] }

assert equal (pick-size | tui debug --keys [down enter] | get selected) "medium"
assert equal (pick-size | tui debug --keys [esc] | get action) "quit"
```

## Theming

Colors come from `$env.config.tui`, which has one entry per part of the interface. The colors take the same forms as [`color_config`](coloring_and_theming.md): a color name, a `#RRGGBB` hex code, or a `{fg, bg, attr}` record. `border_type` is a name that picks the lines of every border (see [Border Lines](#border-lines)), and the [remaining keys](#glyphs-and-images) set glyphs, rules for file names, and how images are drawn.

| Key                           | Paints                                                               | Default                                        |
| ----------------------------- | -------------------------------------------------------------------- | ---------------------------------------------- |
| `title_bar`                   | The title bar from `tui label --titlebar`                            | `{ fg: white, bg: blue, attr: b }`             |
| `status_bar`                  | The status bar from `tui label --status`                             | `{ fg: white, bg: dark_gray }`                 |
| `border` / `border_focused`   | Widget borders, and the border of the focused widget                 | `{ fg: dark_gray }` / `{ fg: cyan }`           |
| `border_type`                 | The lines of every border (a name, not a color)                      | `"single"`                                     |
| `selected`                    | The highlighted row in tables, trees, selects, and menus             | `{ attr: r }`                                  |
| `header`                      | Table column headers                                                 | `{ fg: green, attr: b }`                       |
| `muted`                       | Placeholders and empty-state text                                    | `{ fg: dark_gray }`                            |
| `highlight`                   | Search query text and check marks                                    | `{ fg: yellow, attr: b }`                      |
| `tab_active` / `tab_inactive` | The tab bar                                                          | `{ fg: cyan, attr: bu }` / `{ fg: dark_gray }` |
| `progress`                    | The filled part of a progress bar                                    | `{ fg: green }`                                |
| `button`                      | Button labels                                                        | `{ fg: white, bg: blue }`                      |
| `surface` / `backdrop`        | The fill behind widgets, and behind a `--dialog` (only `bg` is used) | `{ bg: default }`, the terminal's background   |

```nu
$env.config.tui.title_bar = { fg: black, bg: yellow, attr: b }
$env.config.tui.border_focused = { fg: "#ff8800" }
```

Run `config nu --doc` to see the documentation for every key. A key that doesn't exist is an error when a TUI starts.

[`tui theme`](/commands/docs/tui_theme.md) sets the same keys for one TUI, without changing the config. Keys you leave out keep the value from the config:

```nu
ls | tui table | tui theme {selected: {bg: "#3b4252"}, border_type: rounded} | tui run
```

### Glyphs and Images

These keys of `$env.config.tui` aren't colors. `tui theme` takes all of them except `image_protocol`:

| Key                                                      | Sets                                                                                                                             | Default                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `title_caps`, `status_caps`, `tab_caps`, `selected_caps` | A character before and after the title, each part of the status bar, each tab title, and the highlighted row, as `{open, close}` | none                                                 |
| `check`, `radio`                                         | The marks in a `--multi` list and in `tui select`, as `{on, off}`                                                                | `{on: "[x]", off: "[ ]"}`, `{on: "(•)", off: "( )"}` |
| `tree_open`, `tree_closed`                               | The arrow in front of an open and a closed tree node                                                                             | `▾`, `▸`                                             |
| `progress_fill`                                          | The character that a progress bar is made of                                                                                     | `█`                                                  |
| `file_styles`                                            | Rules for the color and icon of file names                                                                                       | `[]`                                                 |
| `image_protocol`                                         | `auto`, `kitty`, `sixel`, `iterm2`, `halfblocks`, or `none`                                                                      | `auto`                                               |

```nu
[a b] | tui table | tui theme {selected_caps: {open: "<", close: ">"}} | tui debug --size [20 5] | get screen
# => ┌ table (2) ───────┐
# => │ item             │
# => │<a               >│
# => │ b                │
# => └──────────────────┘
```

Each rule in `file_styles` says which files it's for and how they look. The first rule that fits a file wins, and whatever it doesn't set still comes from `LS_COLORS`. `kind` is `dir`, `file`, `symlink`, or `orphan` (a symlink whose target is gone). `mime_type`, `mode`, and `ext` each take a string or a list, and the first two can contain `*` and `?`. The look is set with `fg`, `bg`, `attr`, and, for `--icons`, `icon`:

```nu
$env.config.tui.file_styles = [
    {kind: dir, fg: blue, attr: b}
    {mime_type: "image/*", fg: magenta}
    {ext: [md txt], fg: yellow}
]
```

Table and tree cells are colored the same way as `table` and `ls` output: values by type through `color_config`, and path columns through `LS_COLORS` (following `$env.config.ls.use_ls_colors`). When `$env.config.use_ansi_coloring` is off, the TUI draws without colors and shows the selection in reverse video.

### Border Lines

Border lines are named like the themes of [`table --theme`](/commands/docs/table.md). `$env.config.tui.border_type` sets the lines for every border, including menu drop-downs and the `--dialog` frame. A widget's `--border` flag overrides it for that widget. The flag completes the same names as `table --theme`:

```nu
[a b c] | tui table --border rounded | tui debug --size [30 6] | get screen
# => ╭ table (3) ─────────────────╮
# => │item                        │
# => │a                           │
# => │b                           │
# => │c                           │
# => ╰────────────────────────────╯

$env.config.tui.border_type = "double"
[a b c] | tui table | tui debug --size [30 6] | get screen
# => ╔ table (3) ═════════════════╗
# => ║item                        ║
# => ║a                           ║
# => ║b                           ║
# => ║c                           ║
# => ╚════════════════════════════╝
```

`--border` works on `tui table`, `tui tree`, `tui select`, `tui log`, `tui preview`, `tui image`, `tui search`, `tui textbox`, and `tui box`. On `tui menu`, it sets the lines around the drop-downs. The default is `single`. Each name draws the closest outline of that table theme:

| Name                                                     | Outline                                                         |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| `single`, `thin`                                         | `┌─┐ │ └─┘`                                                     |
| `rounded`                                                | `╭─╮ │ ╰─╯`                                                     |
| `double`                                                 | `╔═╗ ║ ╚═╝`                                                     |
| `heavy`                                                  | `┏━┓ ┃ ┗━┛`                                                     |
| `reinforced`                                             | `┏─┓ │ ┗─┛`                                                     |
| `basic`, `basic_compact`                                 | `+-+ \| +-+`                                                    |
| `ascii_rounded`                                          | `.-. \| '-'`                                                    |
| `dots`                                                   | `.` on top, `:` on the sides, `:..:` on the bottom              |
| `compact`, `compact_double`, `restructured`, `with_love` | `─`, `═`, `=`, or `❤` lines on top and bottom, and blank sides |
| `markdown`                                               | `\|` on the sides, and blank top and bottom                     |
| `frameless`, `light`, `psql`                             | Blank all around                                                |

A border always takes one cell, so `none` and `default` are not valid border names. Use `frameless` for an outline with no visible lines. It still takes its cell, and the widget's title stays visible.

## Recipes

### File Picker with Preview and Search

```nu
ls
| tui label --titlebar "files"
| tui search --bind /
| tui split [ (tui table --columns [name type size]) (tui preview { nu-highlight }) ]
| tui label --status "enter: pick  /: filter  q: quit"
| tui run
```

### Master and Detail

The table lists the contents of whichever directory is highlighted in the tree, and the preview follows the focused list:

```nu
ls
| tui split --sizes [30 1fr] [
    (tui tree --walk --id dirs)
    (tui split --vertical [
        (tui table --from dirs {|node| ls $node.name } --columns [name size modified])
        (tui preview)
    ])
  ]
| tui run
```

### Confirmation Dialog

```nu
def confirm [question: string]: nothing -> bool {
    let r = tui label $question | tui button Yes | tui button No | tui run --dialog --size [40 8]
    $r.action == "submit" and $r.selected == "Yes"
}

if (confirm "Delete build output?") {
    print "Deleting..."
}
```

### Pick Several Files

A checklist over `ls`: `Space` checks files and `Enter` returns the checked rows. When nothing is checked, `Enter` returns just the highlighted row, so the same picker works for a single file:

```nu
def "pick files" [] {
    let r = ls
        | tui label --titlebar "pick files"
        | tui search --bind / --columns [name]
        | tui table --multi --columns [name type size modified]
        | tui label --status "space: check  /: filter  enter: accept  q: cancel"
        | tui run
    if $r.action == "submit" { $r.selected } else { [] }
}

pick files | each {|f| cp $f.name backup/ }
```

### History Picker on a Key

Fuzzy-find a past command and put it on the command line. The command itself is ordinary Nushell; a keybinding makes it available with `Ctrl+H`:

```nu
def "history ui" [] {
    let r = history
        | get command
        | reverse
        | uniq
        | wrap command
        | tui label --titlebar "history"
        | tui search --focus --bind / --fuzzy --columns [command] --placeholder "fuzzy filter"
        | tui table --columns [command]
        | tui label --status "type to filter  enter: put on the command line  esc esc: cancel"
        | tui run --dialog --size [100 24]
    if $r.action == "submit" {
        commandline edit --replace $r.selected.command
    }
}

$env.config.keybindings ++= [{
    name: history_ui
    modifier: control
    keycode: char_h
    mode: [emacs vi_insert vi_normal]
    event: { send: executehostcommand, cmd: "history ui" }
}]
```

Newest commands come first, and duplicates are removed. Because the search box has `--focus`, typing goes straight to the fuzzy filter, and `Enter` replaces the current line with the highlighted match.

::: tip
On terminals without the kitty keyboard protocol, `Ctrl+H` sends the same code as `Backspace`. Choose a different chord on those terminals.
:::

### Git Branch Switcher

Branches on the left with their age and last commit subject, the branch's recent log on the right, and `Enter` to switch:

```nu
def "git switch-ui" [] {
    let branches = ^git branch --format="%(refname:short)|%(committerdate:relative)|%(subject)"
        | lines
        | parse "{name}|{when}|{subject}"
    let r = $branches
        | tui label --titlebar "branches"
        | tui search --bind / --fuzzy --columns [name]
        | tui split --sizes [45% 1fr] [
            (tui table --columns [name when subject])
            (tui preview {|b| ^git log --color=always --oneline -20 $b.name })
          ]
        | tui label --status "/: filter  enter: switch  q: cancel"
        | tui run
    if $r.action == "submit" {
        ^git switch $r.selected.name
    }
}
```

The preview closure takes the highlighted row, so the log pane changes as you move, and `--color=always` keeps git's colors.

::: tip
Use `^git` in scripts like this one. If you load git completions, `git branch` may be an [`extern`](externs.md) with its own flag list, and Nushell then checks `--format=` against that signature. `^git` always runs the external binary directly.
:::

### Process Monitor

A `ps` view that refreshes every two seconds, filters by name, shows the full record of the highlighted process, and kills it with `Ctrl+K`:

```nu
def "ps ui" [] {
    let snapshot = {|| ps | compact cpu | sort-by cpu -r | update cpu { math round -p 1 } | first 200 }
    do $snapshot
    | tui label --titlebar "processes"
    | tui search --bind / --columns [name]
    | tui split --sizes [1fr 44] [
        (tui table --columns [pid name cpu mem])
        (tui preview {|p| $p | transpose field value | table -w $env.TUI_WIDTH })
      ]
    | tui bind ctrl+k {|s| kill $s.selected.pid; do $snapshot }
    | tui label --status "/: filter  ctrl+k: kill  enter: pick  q: quit"
    | tui run --refresh 2sec $snapshot
    | get selected?
}
```

The same closure feeds the first frame, the timer, and the reload after a kill, so the list is always sorted the same way. `compact cpu` drops the processes whose CPU use the operating system doesn't report, such as other users' processes on macOS, because `math round` can't round a `null`.

### Explore a Data File

Open a JSON, TOML, YAML, or NUON file as a tree, filter its keys, and see the highlighted node rendered as a table:

```nu
def "explore-data" [file: path] {
    open $file
    | tui label --titlebar ($file | path basename)
    | tui search --bind /
    | tui split --sizes [40% 1fr] [
        (tui tree)
        (tui preview {|node| $node | table -e -w $env.TUI_WIDTH })
      ]
    | tui label --status "right/left: open and close  /: filter  enter: pick  q: quit"
    | tui run
    | get selected?
}

explore-data Cargo.toml
```

`Enter` returns the value of the highlighted node, so pointing at a nested field and pressing `Enter` reads it.
