# `std/input`

The `std/input` module has one command, `input display`, which shows the key presses and other terminal events that Nushell receives, one line per event. Use it to find out what a key combination looks like to Nushell, for example before you write a [keybinding](../line_editor.md#keybindings).

```nu
use std/input
input display --types [key]
```

`input display` calls [`input listen`](/commands/docs/input_listen.md) in a loop and prints each event it returns on its own line. It stops when you press <kbd>Esc</kbd> without modifiers. To get the events as records instead, call `input listen` yourself.

`--types` (`-t`) sets the kinds of event to listen for: `key`, `mouse`, `paste`, `focus` and `resize`. Without it, `input display` shows all of them. Use `[key]`, as above, to show only key presses. Some terminals report the focus again each time `input display` starts to listen, so focus events repeat endlessly. In that case, leave out `focus`, as in `--types [key mouse paste resize]`.

`--raw` (`-r`) adds `raw_modifiers`, the modifier bits in binary, to key and mouse events. Character keys also get `raw_code`, the character's code in hexadecimal.
