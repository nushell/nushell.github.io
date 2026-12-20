# Datetime

<!-- prettier-ignore -->
|     |     |
| --- | --- |
| **_Description:_**    | Represents a specific point in time using international standard date time descriptors 
| **_Annotation:_**     | `datetime`                                                                                 
| **_Literal syntax:_** | RFC 3339                                                                               
|                       | Date-only: `2022-02-02`                                                                
|                       | Date and time (GMT): `2022-02-02T14:30:00`                                             
|                       | Date and time including timezone offset: `2022-02-02T14:30:00+05:00`                   
|                       | Date and time in UTC with a `Z` suffix: `2022-02-02T14:30:00Z`
|                       | Date and time in a named time zone: `2022-02-02T14:30:00[Asia/Tokyo]`
|                       | The seconds can be left out: `2022-02-02T14:30`
| **_Casts:_**          | [`into datetime`](/commands/docs/into_datetime.md)                                     
| **_See also:_**       | [Types of Data - Dates](/book/types_of_data.md#dates)

## Additional language notes

- Dates and times are held together in the `datetime` type. Date values used by the system are timezone-aware. A datetime literal without a timezone offset uses UTC, while `date now` returns the current time in the local timezone.

  ```nu
  2022-02-02T14:30:00 | format date "%+"
  # => 2022-02-02T14:30:00+00:00
  2022-02-02T14:30:00+05:00 | format date "%+"
  # => 2022-02-02T14:30:00+05:00
  ```

- A date-only literal is midnight UTC: `2022-02-02 | format date "%+"` is `2022-02-02T00:00:00+00:00`.
- The `T` between the date and the time and the `Z` for UTC can both be lowercase.
- Seconds can have a fraction of up to nine digits, which is nanosecond precision:

  ```nu
  [2022-02-02T14:30:00Z 2022-02-02t14:30:00z 2022-02-02T14:30:00.123456789Z] | to nuon
  # => [2022-02-02T14:30:00+00:00, 2022-02-02T14:30:00+00:00, 2022-02-02T14:30:00.123456789+00:00]
  ```

- The seconds can be left out, so `2022-02-02T14:30` is 14:30 UTC. The minutes can't, and the `T` can't be a space. `2022-02-02 14:30:00` is two words, a date followed by a word Nushell can't place.
- A time zone name in brackets can follow the date, the time or the offset, as in `2022-02-02[Asia/Tokyo]`. See [Dates with a time zone](#dates-with-a-time-zone).
- A word written like a date that names a day that doesn't exist, such as `2023-02-29` or `2023-13-01`, is a parse error:

  ```nu
  2023-02-29
  # => Error: nu::parser::error
  # =>
  # =>   × Invalid literal
  # =>    ╭─[repl_entry #1:1:1]
  # =>  1 │ 2023-02-29
  # =>    · ─────┬────
  # =>    ·      ╰── not a valid date in datetime
  # =>    ╰────
  ```

  Any other text after the date makes the word a bare string, so a file name such as `2024-01-15.log` can be passed without quotes: `echo 2024-01-15.log | describe` is `string`. The same goes for a word that isn't a datetime for the reasons above, such as `2022-02-02T14`, and for a fraction longer than nine digits. Like any bare word, it is taken as a command name if it starts a pipeline.

- Dates run from year -9999 to year 9999.

Before Nushell 0.118, `2022-02-02T14:30` and words with a time zone in brackets were strings. Quote such a word to keep it a string.

## Dates with a time zone

A datetime holds an instant and either a UTC offset or a named time zone from the IANA database. Write the name in brackets to get a date in that zone:

```nu
2022-02-02T14:30[Asia/Tokyo]
# => Wed, 2 Feb 2022 14:30:00 +0900 [Asia/Tokyo] (4 years ago)
```

Upper and lower case don't matter in the name. An unknown name, or an offset that doesn't fit the zone, is a parse error:

```nu
2025-03-29[Foo/Bar]
# => Error: nu::parser::error
# =>
# =>   × Invalid literal
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 2025-03-29[Foo/Bar]
# =>    · ─────────┬─────────
# =>    ·          ╰── unknown time zone `Foo/Bar` in datetime
# =>    ╰────
```

These also return a date with a time zone:

- `date now`, when the system names its time zone
- `date to-timezone` and `into datetime --timezone` with a zone name, or with `local` when the system names its zone
- `into datetime` on a string that has the zone in brackets

`UTC` and offsets such as `+09:00` give a date with a fixed offset.

The zone decides the offset again after each calculation. Clocks in New York went forward on 9 March 2025, so one day after noon on the 8th is 13:00. A duration of `1day` is always 24 hours:

```nu
2025-03-08T12:00[America/New_York] + 1day | to nuon
# => 2025-03-09T13:00:00-04:00[America/New_York]
```

A local time that the clocks skip moves forward by the same jump. A local time that happens twice is the first of the two, unless you write its offset too:

```nu
2025-03-09T02:30[America/New_York] | to nuon
# => 2025-03-09T03:30:00-04:00[America/New_York]
2025-11-02T01:30[America/New_York] | to nuon
# => 2025-11-02T01:30:00-04:00[America/New_York]
2025-11-02T01:30-05:00[America/New_York] | to nuon
# => 2025-11-02T01:30:00-05:00[America/New_York]
```

`to nuon` writes the zone and `from nuon` reads it back. `to json`, `to yaml`, `to toml`, `to msgpack` and `into string` write the date without its zone. `==` ignores the zone and compares the instants.

[`into record`](/commands/docs/into_record.md) puts the zone name in `timezone` and the offset in `offset`. A date with a fixed offset has no `offset` field, and its `timezone` is the offset:

```nu
2025-03-29T12:33[America/New_York] | into record | select hour timezone offset | to nuon
# => {hour: 12, timezone: America/New_York, offset: "-04:00"}
2025-03-29T12:33-04:00 | into record | get timezone
# => -04:00
```

## Operators that can be used with `datetime`

- `+` with a duration on either side gives a datetime.
- `-` with a duration on the right gives a datetime. A duration minus a datetime is an error.
- `-` with another datetime gives the exact duration between them. For a difference in years, months and days, use [`date diff`](#date-diff).
- `==`, `!=`, `<`, `<=`, `>` and `>=` compare the instants that two datetimes name, whatever their offsets. `<`, `<=`, `>` and `>=` accept only another datetime. A string or a duration on the other side is a parse error. Convert a string with [`into datetime`](/commands/docs/into_datetime.md) first. `==` against a value of another type is `false`, not an error.
- `older-than` and `newer-than` take a datetime on the left. With a duration on the right, they count back from now: `$date older-than 2wk` is true when `$date` is more than two weeks in the past. With a datetime on the right, they are the same as `<` and `>`. Both are strict, so a date exactly at the cut-off is neither older nor newer.

```nu
2024-01-01 + 1day | format date "%F"
# => 2024-01-02
1day + 2024-01-01 | format date "%F"
# => 2024-01-02
2024-01-02 - 2024-01-01
# => 1day
2024-01-01T00:00:00+01:00 == 2023-12-31T23:00:00Z
# => true
2024-01-02 older-than 1day
# => true
```

Comparing a datetime with a duration using `<` or `>` is an error whose help points to these operators:

```nu
2024-01-02 > 1day
# => Error: nu::parser::operator_incompatible_types
# =>
# =>   × Types 'datetime' and 'duration' are not compatible for the '>' operator.
# =>    ╭─[repl_entry #1:1:1]
# =>  1 │ 2024-01-02 > 1day
# =>    · ─────┬──── ┬ ──┬─
# =>    ·      │     │   ╰── duration
# =>    ·      │     ╰── does not operate between 'datetime' and 'duration'
# =>    ·      ╰── datetime
# =>    ╰────
# =>   help: to check that a datetime is after now minus a duration, use `newer-
# =>         than`: `$date newer-than 2wk`
```

## Formatting dates

[`format date`](/commands/docs/format_date.md) turns a datetime into a string. Without a format string it writes the RFC 2822 form:

```nu
2024-01-15T10:30:00Z | format date
# => Mon, 15 Jan 2024 10:30:00 +0000
2024-01-15T10:30:00Z | format date "%Y/%m/%d %H:%M"
# => 2024/01/15 10:30
```

The format string uses strftime-style specifiers: `%Y`, `%m` and `%d` for the date, `%H:%M:%S` for the time, `%.3f` for milliseconds, `%s` for Unix seconds, `%+` for RFC 3339, and many more. `%:z` writes the offset. `%Z` writes the abbreviation of the time zone, such as `EDT`, and `%:Q` writes its name. For a date with a fixed offset, both write the offset. `format date --list` prints a table of every specifier with an example and a description. A format string that isn't valid, such as a lone `%`, fails with "invalid format".

The input can also be a string, which is parsed the same way [`into datetime`](/commands/docs/into_datetime.md) parses it, or a list of datetimes and strings:

```nu
["2024-01-15" 2024-02-01] | format date "%F"
# => ╭───┬────────────╮
# => │ 0 │ 2024-01-15 │
# => │ 1 │ 2024-02-01 │
# => ╰───┴────────────╯
```

A string that isn't a date fails with `nu::shell::datetime_parse_error`. A record or table is rejected, so format a column with `update`, as in `$table | update modified { format date "%F" }`.

Month and day names, and the locale-dependent specifiers `%c`, `%x`, `%X` and `%r`, follow a locale. Nushell takes it from `$env.LC_ALL`, then `$env.LC_TIME`, then `$env.LANG`, and then from the operating system, falling back to US English:

```nu
$env.LC_TIME = "de_DE"
2024-01-15T10:30:00Z | format date "%A, %d.%m.%Y"
# => Montag, 15.01.2024
```

## Converting to datetime

[`into datetime`](/commands/docs/into_datetime.md) turns a string, an int or a record into a datetime. A datetime passes through unchanged, and a list of strings becomes a list of datetimes.

Without `--format`, a string can hold a date, a time, or both, in most common layouts: RFC 3339, RFC 2822, ISO 8601, dates with month names, times such as `5 pm`, and relative words such as `yesterday` or `3 days ago`. A UTC offset or a time zone name can follow the time. The date keeps its time zone only if the name is in brackets. Without brackets, the name sets the offset. Parts that are left out come from today, and a time with no offset or zone is local time. `into datetime --formats` lists every layout it reads, with an example of each. A string that isn't a date fails with `nu::shell::datetime_parse_error`.

```nu
'2025-04-18 16:04:32 +05:30' | into datetime | to nuon
# => 2025-04-18T16:04:32+05:30
'Apr 18, 2025 4:04 PM America/New_York' | into datetime | to nuon
# => 2025-04-18T16:04:00-04:00
'2025-04-18 16:04[America/New_York]' | into datetime | to nuon
# => 2025-04-18T16:04:00-04:00[America/New_York]
```

An int, or a string of digits, is a Unix timestamp in nanoseconds, and the result is in UTC. For an int in another unit, use `--unit` (`-u`) with `sec`, `ms`, `us` or `ns`. For a string that holds seconds, put `@` in front of it:

```nu
1744992000000000000 | into datetime | to nuon
# => 2025-04-18T16:00:00+00:00
1744992000 | into datetime --unit sec | to nuon
# => 2025-04-18T16:00:00+00:00
'@1744992000' | into datetime | to nuon
# => 2025-04-18T16:00:00+00:00
```

A duration counts from 1970-01-01 UTC, so `1744992000sec | into datetime` is the same date.

`--format` (`-f`) reads the string with a strftime-style format. It takes the specifiers of `format date`, plus `%J` for `%Y%m%d` and `%Q` for `%H%M%S`, and `into datetime --list` prints them all. An int is turned into text before it's read, so `1744992000 | into datetime --format '%s'` reads seconds. A string that doesn't match fails with `nu::shell::cant_convert`, whose help suggests leaving out `--format`.

The format has to fit the string exactly. `%B` and `%A` read only full month and weekday names, and `%b` and `%a` only the short ones. A day that doesn't exist, such as `2021-02-30`, is an error, and so is a weekday that doesn't match the date. `%Z` reads `UTC`, `GMT`, an offset, or an abbreviation of your system's own time zone.

`--timezone` (`-z`) and `--offset` (`-o`) set the time zone of the result. `--timezone` takes `UTC` (or `u`), `LOCAL` (or `l`), or a name from [`date list-timezone`](#date-list-timezone), in any case. `--offset` takes whole hours from -12 to 12, and wins when both flags are given. A timestamp keeps its instant and is shown in the new zone. A string without an offset is read as a time in that zone, and one with an offset is converted to it. An unknown zone name, or an offset out of range, fails with `Invalid timezone or offset`.

```nu
1744992000000000000 | into datetime --timezone Asia/Kolkata | to nuon
# => 2025-04-18T21:30:00+05:30[Asia/Kolkata]
'2025-04-18 16:04' | into datetime --timezone Asia/Kolkata | to nuon
# => 2025-04-18T16:04:00+05:30[Asia/Kolkata]
'2025-04-18 16:04 +00:00' | into datetime --timezone Asia/Kolkata | to nuon
# => 2025-04-18T21:34:00+05:30[Asia/Kolkata]
```

Before Nushell 0.118, a string read without `--format` ignored both flags.

A record builds a datetime from its parts. Its columns can be `year`, `month`, `day`, `hour`, `minute`, `second`, `millisecond`, `microsecond`, `nanosecond`, `timezone` and `offset`. `timezone` is an offset string such as `"+02:00"` or a zone name such as `"America/New_York"`. With a zone name, `offset` picks one of the two times when the clocks go back and a local time happens twice. Any other column is an error. Parts bigger than the biggest one you give come from now, and smaller ones start at zero, or at 1 for the month and day. So `{hour: 9}` is 9:00 today, and `{year: 2025}` is the first moment of 2025. Without `timezone`, the record gets your current UTC offset. `--timezone`, `--offset` and `--format` can't be used with a record.

```nu
{year: 2025, month: 4, day: 18, hour: 9, timezone: "+02:00"} | into datetime | to nuon
# => 2025-04-18T09:00:00+02:00
{year: 2025, month: 4, day: 18, hour: 9, timezone: "America/New_York"} | into datetime | to nuon
# => 2025-04-18T09:00:00-04:00[America/New_York]
```

For a table or a record, name the columns to convert. A record given column names has those fields converted, instead of being read as parts:

```nu
[[name when]; [a "2025-04-18 16:04 +00:00"]] | into datetime when | to nuon
# => [[name, when]; [a, 2025-04-18T16:04:00+00:00]]
```

## Sequences of dates

[`seq date`](/commands/docs/seq_date.md) returns a list of dates as strings, written with `--output-format` (`-o`), which is `%Y-%m-%d` by default. Pipe the list to `into datetime` to get datetime values.

The list starts at `--begin-date` (`-b`) and goes up by `--increment` (`-n`) until it would pass `--end-date` (`-e`). The increment is a duration, or an int that counts days, and it's one day by default. An increment of 0 is an error. Both dates are read with `--input-format` (`-i`), `%Y-%m-%d` by default, and a format without a time means midnight. If you leave out the end date, the list ends now. If you leave out the start date, the list starts today, at midnight when the increment is in whole days and at the current time otherwise. When the end date comes before the start, the list counts down.

```nu
seq date --begin-date 2020-01-01 --end-date 2020-01-10 --increment 4 | to nuon
# => ["2020-01-01", "2020-01-05", "2020-01-09"]
seq date -b 2020-01-03 -e 2020-01-01 | to nuon
# => ["2020-01-03", "2020-01-02", "2020-01-01"]
```

Instead of an end date, give `--days` (`-d`) or `--periods` (`-p`). `--days 10` ends the list nine days after the start, which is 10 dates with the default increment but only two with `--increment 5`. `--periods` is the number of dates, whatever the increment. When both are given, `--days` is ignored.

```nu
seq date -b 2020-01-01 --periods 3 --increment 6hr -o '%F %H:%M' | to nuon
# => ["2020-01-01 00:00", "2020-01-01 06:00", "2020-01-01 12:00"]
```

## The `date` commands

[`date`](/commands/docs/date.md) on its own only prints a list of its subcommands, which are these:

| Command                                                      | What it does                                                                                         |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| [`date now`](/commands/docs/date_now.md)                     | Returns the current date and time in the local time zone                                             |
| [`date to-timezone`](/commands/docs/date_to-timezone.md)     | Converts a date to a time zone or a fixed offset (see the [cheat sheet](/book/cheat_sheet.md#dates)) |
| [`date list-timezone`](/commands/docs/date_list-timezone.md) | Lists the time zone names that `date to-timezone` accepts                                            |
| [`date humanize`](/commands/docs/date_humanize.md)           | Describes a date relative to now, such as "3 minutes ago"                                            |
| [`date from-human`](/commands/docs/date_from-human.md)       | Reads a phrase such as "next friday" as a date                                                       |
| [`date diff`](/commands/docs/date_diff.md)                   | Gives the calendar difference between two dates in years, months, days and smaller units             |

Other datetime commands have their own names: [`format date`](#formatting-dates) turns a date into text, [`into datetime`](#converting-to-datetime) reads one from text or a number, and [`seq date`](#sequences-of-dates) makes a list of dates.

### `date diff`

`date diff` takes a date from the pipeline and measures it from the date in its argument. The result is a record with one int per unit:

```nu
2025-12-25 | date diff 2025-03-01
# => ╭─────────────┬────╮
# => │ year        │ 0  │
# => │ month       │ 9  │
# => │ day         │ 24 │
# => │ hour        │ 0  │
# => │ minute      │ 0  │
# => │ second      │ 0  │
# => │ millisecond │ 0  │
# => │ microsecond │ 0  │
# => │ nanosecond  │ 0  │
# => ╰─────────────┴────╯
```

`--largest` (`-l`) and `--smallest` (`-s`) choose the units, from `year` down to `nanosecond`. Time below the smallest unit is dropped. `week` appears only when one of the two flags is `week`:

```nu
2025-12-25 | date diff 2025-03-01 --smallest day | to nuon
# => {year: 0, month: 9, day: 24}
2025-12-25 | date diff 2025-03-01 --largest week --smallest day | to nuon
# => {week: 42, day: 5}
2025-03-01 | date diff 2025-03-04 --largest day --smallest day | to nuon
# => {day: -3}
```

The numbers are negative when the argument is the later date, as in the last example. Both dates have to be datetimes. Convert a string with `into datetime` first. Subtract one date from the other to get the exact duration instead.

Days, months and years are counted in the time zone of the input. In a named zone, a day is a calendar day, even when a clock change makes it 23 or 25 hours long. With a fixed offset, a day is always 24 hours. `--time-zone` (`-z`) sets another zone for the count:

```nu
2025-03-09T12:00-04:00 | date diff 2025-03-08T12:00-05:00 --largest day --smallest hour | to nuon
# => {day: 0, hour: 23}
2025-03-09T12:00-04:00 | date diff 2025-03-08T12:00-05:00 --time-zone America/New_York --largest day --smallest hour | to nuon
# => {day: 1, hour: 0}
```

### `date humanize`

`date humanize` returns a string that says how far a date is from now, rounded to one unit: "now", "30 seconds ago", "a minute ago", "3 hours ago", "in 2 days", "a week ago", "2 years ago" and so on. Anything within 10 seconds of now is "now". The rounding is rough, so 10 days ago is "a week ago". Dates more than about 292 years away are compared by year only.

```nu
(date now) - 3min | date humanize
# => 3 minutes ago
(date now) + 2day | date humanize
# => in 2 days
```

The input can be a datetime, a string, or a list of either. A string is read the way `into datetime` reads one, so `"yesterday" | date humanize` is "a day ago". A string that isn't a date is a `nu::shell::datetime_parse_error`, and a list that mixes datetimes and strings is rejected. Without input, `date humanize` fails with "Pipeline empty".

Unless the [`datetime_format`](/book/config_reference.md#datetime-format) settings are changed, Nushell already shows a datetime this way in a table, and adds the same text in parentheses after a single date. `date humanize` gives you that text as a value of its own, for example to save it to a file. The result is a string, so it no longer sorts or compares as a date:

```nu
[[file modified]; [a.txt ((date now) - 3hr)]] | update modified { date humanize } | to csv
# => file,modified
# => a.txt,3 hours ago
```

### `date list-timezone`

`date list-timezone` returns a table with a `timezone` column, holding every time zone name from the IANA time zone database that Nushell knows, and an `offset` column. The names include older aliases such as `US/Eastern` and `Asia/Katmandu`. These are the names that `date to-timezone` accepts, in any case.

```nu
date list-timezone | where offset == "+05:45"
# => ╭───┬────────────────┬────────╮
# => │ # │    timezone    │ offset │
# => ├───┼────────────────┼────────┤
# => │ 0 │ Asia/Kathmandu │ +05:45 │
# => │ 1 │ Asia/Katmandu  │ +05:45 │
# => ╰───┴────────────────┴────────╯
```

The offset is a string, and it is the offset in effect right now. A zone with daylight saving time shows a different offset in summer than in winter. For the offset on another date, convert that date and format it:

```nu
2024-07-01T12:00:00Z | date to-timezone "America/New_York" | format date "%:z"
# => -04:00
```

## Common commands that can be used with `datetime`

Many of Nushell's builtin commands are datetime aware and output or use `datetime` values
for fields and expressions. For example:

- `date` and its subcommands, described in [The `date` commands](#the-date-commands)
- `format date`
- `into datetime`
- `ls` (the `modified` column)
- `ps --long` (the `start_time` column)
- `sys host` (the `boot_time` column)
