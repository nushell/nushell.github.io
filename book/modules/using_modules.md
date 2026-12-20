# Using Modules

[[toc]]

## Overview

End-users can add new functionality to Nushell by using ("importing") modules written by others.

To import a module and its definitions, we call the [`use`](/commands/docs/use.md) command:

```nu
use <path/to/module> <members...>
```

For example:

```nu
use std/log
log info "Hello, Modules"
```

::: tip
The example above uses the [Standard Library](../standard_library.md), a collection of modules built-in to Nushell. Because it is readily available to all Nushell users, we'll also use it for several of the examples below.
:::

## Installing Modules

Installing a module is simply a matter of placing its files in a directory. This might be done via `git clone` (or other version control system), a package manager such as `nupm`, or manually. The module's documentation should provide recommendations.

## Importing Modules

Anything after the [`use`](/commands/docs/use.md) keyword forms an **import pattern** which controls how the definitions are imported.

Notice above that `use` has two arguments:

- A path to the module
- (Optional) The definitions to import

The module's documentation will usually tell you the recommended way to import it. However, it can still be useful to understand the options available:

### Module Path

The path to the module can be:

- An absolute path to a directory containing a `mod.nu` file:

  ::: details Example

  ```nu
  use ~/nushell/modules/nupm
  ```

  Note that the module name (i.e., its directory) can end in a `/` (or `\` on Windows), but as with most commands that take paths (e.g., `cd`), this is completely optional.

  :::

- A relative path to a directory containing a `mod.nu` file:

  ::: details Example

  ```nu
  cd ~/nushell/modules
  ```

  Then use the `mod.nu` in the relative `nupm` directory:

  ```nu
  use nupm
  # or
  use nupm/
  ```

  Note that the module name (its directory) can end in a `/` (or `\` on Windows), but as with most commands that take a paths (e.g., `cd`), this is completely optional.

  Enter the `cd` and the `use` as separate command lines. `use` looks for the module when its command line is parsed, before any `cd` on the same command line has run.
  :::

  ::: important Important! Importing modules from `$NU_LIB_DIRS` or `$env.NU_LIB_DIRS`
  When importing a module via a relative path, Nushell first searches from the directory of the file that contains the `use` or `source` call. For a command typed at the prompt or passed to `nu -c`, that is the current directory. If a matching module is not found at that location, Nushell then searches each directory in the constant `$NU_LIB_DIRS` list, and then the environment variable version, `$env.NU_LIB_DIRS`. By default, both include the `scripts` directory in your Nushell configuration directory and the `completions` directory in your Nushell data directory. The constant is the recommended place to add your own directories.

  This allows you to install modules to a location that is easily accessible via a relative path regardless of the current directory.
  :::

- An absolute or relative path to a Nushell module file. As above, Nushell will search the constant `$NU_LIB_DIRS` and then `$env.NU_LIB_DIRS` for a matching relative path.

  ::: details Example

  ```nu
  use ~/nushell/modules/my-utils/bulk-rename.nu
  ```

  Or:

  ```nu
  cd ~/nushell/modules
  ```

  ```nu
  use my-utils/bulk-rename.nu
  ```

  :::

- A virtual directory:

  ::: details Example
  The standard library modules mentioned above are stored in a virtual filesystem with a `std` directory. (The [candidate modules](../standard_library.md#the-standard-library-candidate-module) are in a `std-rfc` directory, e.g., `use std-rfc/str`.) Consider this an alternate form of the "absolute path" examples above.

  ```nu
  use std/assert
  assert equal 'string1' "string1"
  ```

  :::

- Less commonly, the name of a module already created with the [`module`](/commands/docs/module.md) command. While it is possible to use this command to create a module at the commandline, this isn't common or useful. Instead, this form is primarily used by module authors to define a submodule. See [Creating Modules - Submodules](./creating_modules.md#submodules).

- `null`, which imports nothing. `use null` on its own is pointless, but the path can be a [constant](../variables.md#constant-variables), and a constant can pick a module or `null` while the code is parsed. That lets a config file import a module only on some systems or only when a file exists:

  ```nu
  const extras = if $nu.os-info.name == "windows" { "windows-tools.nu" } else { null }
  use $extras *
  ```

  On other systems, `$extras` is `null`, and the `use` line does nothing, whatever members follow it. [`overlay use`](/commands/docs/overlay_use.md), [`source`](/commands/docs/source.md) and [`source-env`](/commands/docs/source-env.md) treat `null` the same way. The value has to be known at parse time, so a `let` variable holding `null` is a `not_a_constant` error, as it is for any `use` path.

If you edit a module and import it again in the same session, Nushell reads the files that have changed and gives you the new definitions. That includes files that the module imports itself, and it works the same for a path, as in `use ./spam.nu`, and for the name of a module you have already loaded, as in `use spam`. Names you imported earlier move to the new version, and definitions you deleted from the file are gone. Here `spam.nu` starts out exporting a `hi` that returns `one` and a `gone` command:

```nu
use ./spam.nu
spam hi
# => one
'export def hi [] { "two" }' | save -f spam.nu
use spam
spam hi
# => two
spam gone
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #7:1:1]
# =>  1 │ spam gone
# =>    · ──┬─
# =>    ·   ╰── Command `spam` not found
# =>    ╰────
# =>   help: Did you mean `spam hi`?
```

A command that you defined yourself under the same name after the import stays as it is. If the changed file has a parse error, `use` shows it.

### Module Definitions

The second argument to the `use` command is an optional list of the definitions to import. Again, the module documentation should provide recommendations. For example, the [Standard Library Chapter](../standard_library.md#importing-submodules) covers the recommended imports for each submodule.

Of course, you always have the option to choose a form that works best for your use-case.

- **Import an entire module/submodule as a command with subcommands**

  In an earlier example above, we imported the `std/log` module without specifying the definitions:

  ```nu
  use std/log
  log info "Hello, std/log Module"
  ```

  Notice that this imports the `log` submodule with all of its _subcommands_ (e.g., `log info`, `log error`, etc.) into the current scope.

  Compare the above to the next version, where the command becomes `std log info`:

  ```nu
  use std
  std log info "Hello, std Module"
  ```

- **Import all of the definitions from a module**

  Alternatively, you can import the definitions themselves into the current scope. For example:

  ```nu
  use std/formats *
  ls | to jsonl
  ```

  Notice how the `to jsonl` command is placed directly in the current scope, rather than being a subcommand of `formats`.

- **Import one or more definitions from a module**

  Nushell can also selectively import a subset of the definitions of a module. For example:

  ```nu
  use std/math PI
  let radius = 2
  2 * $PI * $radius
  # => 12.566370614359172
  ```

  Keep in mind that the definitions can be:

  - Commands
  - Aliases
  - Constants
  - [Type aliases](#importing-type-aliases)
  - Externs
  - Other modules (as submodules)
  - Environment variables (always imported)

  Less commonly, a list of imports can also be used:

  ```nu
  use std/formats [ 'from ndjson' 'to ndjson' ]
  ```

  These two commands read and write NDJSON (newline-delimited JSON), which has one JSON value on each line. Since they are now in scope under their full names, [`open`](/commands/docs/open.md) and [`save`](/commands/docs/save.md) use them for files with the `.ndjson` extension, the same way they use the built-in `from` and `to` commands:

  ```nu
  [{a: 1} {a: 2}] | save data.ndjson
  open data.ndjson
  # => ╭───┬───╮
  # => │ # │ a │
  # => ├───┼───┤
  # => │ 0 │ 1 │
  # => │ 1 │ 2 │
  # => ╰───┴───╯
  ```

  After a plain `use std/formats`, the commands are named `formats from ndjson` and `formats to ndjson`, so `open` and `save` don't find them. `open` then returns the file's contents unparsed, and `save` rejects a table with `nu::shell::unsupported_input`. `to ndjson` also marks its output with the `application/x-ndjson` content type, which [`http post`](/commands/docs/http_post.md) sends as the `Content-Type` header when you don't give one.

  `to ndjson` writes each item of a list as one line of JSON and ends every line with a newline. An empty list gives an empty string. To add records to a file one at a time, append each one as a one-item list, so that it lands on a line of its own:

  ```nu
  [{a: 3}] | save --append data.ndjson
  open data.ndjson
  # => ╭───┬───╮
  # => │ # │ a │
  # => ├───┼───┤
  # => │ 0 │ 1 │
  # => │ 1 │ 2 │
  # => │ 2 │ 3 │
  # => ╰───┴───╯
  ```

  A single value that JSON can't hold, such as a closure, makes `to ndjson` fail with `nu::shell::unsupported_input`.

  ::: note Importing submodules
  While you can import a submodule by itself using `use <module> <submodule>`, the entire parent module and _all_ of its definitions (and thus submodules) will be _parsed_ when using this form. When possible, loading the submodule as a _module_ will result in faster code. For example:

  ```nu
  # Faster, and imports `help` with all of its subcommands
  use std/help
  # Slower, and imports only the `help` command itself, because the
  # Standard Library re-exports its submodules' commands with `export use`
  use std help
  ```

  :::

A member path can go down through more than one submodule. Each word after the module path names a submodule of the one before it, and only the last one is imported:

```nu
module a {
    export module b {
        export module c { export def hi [] { "hi from c" } }
    }
}

use a b c
c hi
# => hi from c
```

A name that the module doesn't export is an `Export not found` error.

`use a b c hi` would import just the `hi` command. A `*` or a list ends the pattern, so it has to be the last item. `use a * b` and `use a [b] c` fail with `nu::parser::wrong_import_pattern`. The names in a list have to be written out. A spread such as `use a ...$names` or `use a [...$names]` is the same error ("cannot spread in an import pattern"), even when `$names` is a constant.

### Submodules

Importing an entire module with `use <module>` imports the module's own definitions, but _not_ the commands of a submodule that the module declares with `export module`. (Nushell versions before 0.114 imported these too.) For example, given this `greetings.nu` module file:

```nu
# greetings.nu
export def hello [] { "Hello!" }

export module formal {
    export def hello [] { "Good day!" }
}
```

`use greetings.nu` imports `greetings hello`, but not `greetings formal hello`:

```nu
use greetings.nu
greetings hello
# => Hello!
greetings formal hello
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #3:1:1]
# =>  1 │ greetings formal hello
# =>    · ────┬────
# =>    ·     ╰── Command `greetings` not found
# =>    ╰────
# =>   help: Did you mean `greetings hello`?
```

To use the submodule, import it explicitly with one of the forms described above:

```nu
# All definitions, including the submodule
use greetings.nu *
formal hello
# => Good day!

# Only the submodule
use greetings.nu formal
formal hello
# => Good day!
```

Some modules re-export their submodules' commands with `export use`, which makes them part of the parent module. That is why `use std` in the example above still provides `std log info`. See [Creating Modules - Submodules](./creating_modules.md#submodules) for the difference between the two forms.

### Imports are scoped to their block

`use` imports into the block it appears in. A `use` inside a custom command, a closure, or the block of `if`, `do`, or a loop makes the definitions available only there, and they're gone once the block ends. That lets a command import what it needs without changing the caller's scope:

```nu
module greet { export def hello [] { "hello" } }

def welcome [] {
    use greet
    greet hello
}

welcome
# => hello

greet hello
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #4:1:1]
# =>  1 │ greet hello
# =>    · ──┬──
# =>    ·   ╰── Command `greet` not found
# =>    ╰────
# =>   help: Did you mean `get`?
```

The module's `export-env` block runs at every such `use`, so here it would run on each call of `welcome`. A `use` at the top level of a script lasts until the end of the script, and one typed at the prompt lasts for the rest of the session.

## Importing Constants

As seen above with the `std/math` examples, some modules may export constant definitions. When importing the entire module, constants can be accessed through a record with the same name as the module:

```nu
# Importing entire module - Record access
use std/math
$math.PI
# => 3.141592653589793

$math
# => ╭───────┬──────╮
# => │ GAMMA │ 0.58 │
# => │ E     │ 2.72 │
# => │ PI    │ 3.14 │
# => │ TAU   │ 6.28 │
# => │ PHI   │ 1.62 │
# => ╰───────┴──────╯

# Or importing all of the module's members
use std/math *
$PI
# => 3.141592653589793
```

## Importing Type Aliases

A module can export [type aliases](../custom_commands.md#type-aliases) with `export type`. Unlike commands and constants, a type alias isn't imported when you import the entire module with `use <module>`, because its name can't take the module name as a prefix. Import it by name, in a list, or with `*`:

```nu
module geo {
    export type Point = record<x: float, y: float>
    export def origin []: nothing -> Point { {x: 0.0, y: 0.0} }
}

use geo [Point origin]
let p: Point = origin
$p | describe
# => record<x: float, y: float>
```

`use geo Point` and `use geo *` work as well. With only `use geo`, the `Point` annotation above is an `Unknown type` error. Type aliases also come along when another module re-exports them with `export use`, and when a module is activated with `overlay use` (without `--prefix`).

## Hiding

Any custom command, alias, or type alias, whether imported from a module or not, can be "hidden" to restore the previous definition using
the [`hide`](/commands/docs/hide.md) command.

The `hide` command also accepts import patterns, similar to [`use`](/commands/docs/use.md), but interprets them slightly differently. `hide` checks what the first name refers to in this order:

1. If the name is a module name, it hides everything you imported from that module, whether with `use greet` or `use greet *`. A command that you defined yourself under the same name after the import stays. A command or alias with the same name as a module that is in scope can't be hidden this way.
2. If the name is a custom command or alias, the `hide` command hides it directly. Commands and aliases share one set of names, so `hide` hides whichever definition the name refers to at that point. If that was an alias defined in an inner block over a command from an outer scope, the command is visible again afterwards. In the body of a command, `hide` also hides that command itself, so `def ls [] { hide ls; ls }` calls the built-in `ls`.
3. Otherwise, if the name is a [type alias](#importing-type-aliases), `hide` hides the type alias.

Type aliases have their own names, separate from commands. When a command and a type alias share a name, the first `hide` hides the command and a second one hides the type alias:

```nu
def Point [] { "a command" }
type Point = record<x: int>
hide Point
let p: Point = {x: 1}   # still works: only the command is hidden
hide Point
let q: Point = {x: 1}
# => Error: nu::parser::unknown_type
# =>
# =>   × Unknown type.
# =>    ╭─[repl_entry #6:1:8]
# =>  1 │ let q: Point = {x: 1}
# =>    ·        ──┬──
# =>    ·          ╰── unknown type
# =>    ╰────
# =>   help: check the spelling; a type alias must be defined with `type Name =
# =>         <type>` above this line, or imported with `use <module> Name`
```

A type alias imported from a module can be hidden by its name or through the module, as in `hide geo Point`. Hiding a name that matches nothing is not an error, and does nothing.

For example, with this module:

```nu
module greet {
    export def main [] { "Hello!" }
    export def loud [] { "HELLO!" }
}

use greet
greet
# => Hello!

greet loud
# => HELLO!
```

Now hide the module:

```nu
hide greet
```

Neither `greet loud` nor `greet` itself is available anymore:

```nu
greet loud
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #5:1:1]
# =>  1 │ greet loud
# =>    · ──┬──
# =>    ·   ╰── Command `greet` not found
# =>    ╰────
# =>   help: A command with that name exists in module `greet`. Try importing it with `use`

greet
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #6:1:1]
# =>  1 │ greet
# =>    · ──┬──
# =>    ·   ╰── Command `greet` not found
# =>    ╰────
# =>   help: A command with that name exists in module `greet`. Try importing it with `use`
```

Just as you can `use` a subset of the module's definitions, you can also `hide` them selectively as well:

```nu
use greet
hide greet main
greet loud
# => HELLO!

greet
# => Error: nu::shell::external_command
# =>
# =>   × External command failed
# =>    ╭─[repl_entry #8:1:1]
# =>  1 │ greet
# =>    · ──┬──
# =>    ·   ╰── Command `greet` not found
# =>    ╰────
# =>   help: A command with that name exists in module `greet`. Try importing it with `use`
```

::: tip
`main` is covered in more detail in [Creating Modules](./creating_modules.md#main-exports), but for end-users, `main` simply means "the command named the same as the module." In this case the `greet` module exports a `main` command that "masquerades" as the `greet` command. Hiding `main` has the effect of hiding the `greet` command, but not its subcommands. The Standard Library's `std/assert` module works the same way: `assert` is its `main` command, and `assert equal` is one of its subcommands.
:::

## See Also

- To make a module always be available without having to `use` it in each Nushell session, simply add its import (`use`) to your startup configuration. See the [Configuration](../configuration.md) Chapter to learn how.

- Modules can also be used as part of an [Overlay](../overlays.md).
