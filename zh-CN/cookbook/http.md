---
title: HTTP
---

# HTTP

### 从 URL 获取 JSON

```nu
http get https://jsonplaceholder.typicode.com/posts | first 5
# => ╭──────────┬───────────────┬───────────┬───────────────────────────────────────────────────────────────────────────────────┬───────────────────────────────────────────────────────────────────────────╮
# => │        # │    userId     │    id     │                                       title                                       │                                   body                                    │
# => ├──────────┼───────────────┼───────────┼───────────────────────────────────────────────────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────┤
# => │        0 │             1 │         1 │ sunt aut facere repellat provident occaecati excepturi optio reprehenderit        │ quia et suscipit                                                          │
# => │          │               │           │                                                                                   │ suscipit recusandae consequuntur expedita et cum                          │
# => │          │               │           │                                                                                   │ reprehenderit molestiae ut ut quas totam                                  │
# => │          │               │           │                                                                                   │ nostrum rerum est autem sunt rem eveniet architecto                       │
# => │        1 │             1 │         2 │ qui est esse                                                                      │ est rerum tempore vitae                                                   │
# => │          │               │           │                                                                                   │ sequi sint nihil reprehenderit dolor beatae ea dolores neque              │
# => │          │               │           │                                                                                   │ fugiat blanditiis voluptate porro vel nihil molestiae ut reiciendis       │
# => │          │               │           │                                                                                   │ qui aperiam non debitis possimus qui neque nisi nulla                     │
# => │        2 │             1 │         3 │ ea molestias quasi exercitationem repellat qui ipsa sit aut                       │ et iusto sed quo iure                                                     │
# => │          │               │           │                                                                                   │ voluptatem occaecati omnis eligendi aut ad                                │
# => │          │               │           │                                                                                   │ voluptatem doloribus vel accusantium quis pariatur                        │
# => │          │               │           │                                                                                   │ molestiae porro eius odio et labore et velit aut                          │
# => │        3 │             1 │         4 │ eum et est occaecati                                                              │ ullam et saepe reiciendis voluptatem adipisci                             │
# => │          │               │           │                                                                                   │ sit amet autem assumenda provident rerum culpa                            │
# => │          │               │           │                                                                                   │ quis hic commodi nesciunt rem tenetur doloremque ipsam iure               │
# => │          │               │           │                                                                                   │ quis sunt voluptatem rerum illo velit                                     │
# => │        4 │             1 │         5 │ nesciunt quas odio                                                                │ repudiandae veniam quaerat sunt sed                                       │
# => │          │               │           │                                                                                   │ alias aut fugiat sit autem sed est                                        │
# => │          │               │           │                                                                                   │ voluptatem omnis possimus esse voluptatibus quis                          │
# => │          │               │           │                                                                                   │ est aut tenetur dolor neque                                               │
# => ╰──────────┴───────────────┴───────────┴───────────────────────────────────────────────────────────────────────────────────┴───────────────────────────────────────────────────────────────────────────╯
```

---

### 从多个 URL 获取

假设你正在查询多个端点，
可能使用不同的查询参数，并且希望将所有响应视为单个数据集。

一个示例 JSON 文件 `urls.json`，内容如下：

```json
[
  "https://jsonplaceholder.typicode.com/posts/1",
  "https://jsonplaceholder.typicode.com/posts/2",
  "https://jsonplaceholder.typicode.com/posts/3"
]
```

```nu
open urls.json | each { |u| http get $u }
# => ╭──────────┬───────────────┬───────────┬───────────────────────────────────────────────────────────────────────────────────┬───────────────────────────────────────────────────────────────────────────╮
# => │        # │    userId     │    id     │                                       title                                       │                                   body                                    │
# => ├──────────┼───────────────┼───────────┼───────────────────────────────────────────────────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────┤
# => │        0 │             1 │         1 │ sunt aut facere repellat provident occaecati excepturi optio reprehenderit        │ quia et suscipit                                                          │
# => │          │               │           │                                                                                   │ suscipit recusandae consequuntur expedita et cum                          │
# => │          │               │           │                                                                                   │ reprehenderit molestiae ut ut quas totam                                  │
# => │          │               │           │                                                                                   │ nostrum rerum est autem sunt rem eveniet architecto                       │
# => │        1 │             1 │         2 │ qui est esse                                                                      │ est rerum tempore vitae                                                   │
# => │          │               │           │                                                                                   │ sequi sint nihil reprehenderit dolor beatae ea dolores neque              │
# => │          │               │           │                                                                                   │ fugiat blanditiis voluptate porro vel nihil molestiae ut reiciendis       │
# => │          │               │           │                                                                                   │ qui aperiam non debitis possimus qui neque nisi nulla                     │
# => │        2 │             1 │         3 │ ea molestias quasi exercitationem repellat qui ipsa sit aut                       │ et iusto sed quo iure                                                     │
# => │          │               │           │                                                                                   │ voluptatem occaecati omnis eligendi aut ad                                │
# => │          │               │           │                                                                                   │ voluptatem doloribus vel accusantium quis pariatur                        │
# => │          │               │           │                                                                                   │ molestiae porro eius odio et labore et velit aut                          │
# => ╰──────────┴───────────────┴───────────┴───────────────────────────────────────────────────────────────────────────────────┴───────────────────────────────────────────────────────────────────────────╯
```

---

如果你指定 `--raw` 标志，你将看到 3 个独立的 json 对象，每行一个。

```nu
open urls.json | each { |u| http get $u -r }
# => ╭──────────┬───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
# => │        0 │ {                                                                                                                                                                                         │
# => │          │   "userId": 1,                                                                                                                                                                            │
# => │          │   "id": 1,                                                                                                                                                                                │
# => │          │   "title": "sunt aut facere repellat provident occaecati excepturi optio reprehenderit",                                                                                                  │
# => │          │   "body": "quia et suscipit\nsuscipit recusandae consequuntur expedita et cum\nreprehenderit molestiae ut ut quas totam\nnostrum rerum est autem sunt rem eveniet architecto"             │
# => │          │ }                                                                                                                                                                                         │
# => │        1 │ {                                                                                                                                                                                         │
# => │          │   "userId": 1,                                                                                                                                                                            │
# => │          │   "id": 2,                                                                                                                                                                                │
# => │          │   "title": "qui est esse",                                                                                                                                                                │
# => │          │   "body": "est rerum tempore vitae\nsequi sint nihil reprehenderit dolor beatae ea dolores neque\nfugiat blanditiis voluptate porro vel                                                   │
# => │          │ nihil molestiae ut reiciendis\nqui aperiam non debitis possimus qui neque nisi nulla"                                                                                                     │
# => │          │ }                                                                                                                                                                                         │
# => │        2 │ {                                                                                                                                                                                         │
# => │          │   "userId": 1,                                                                                                                                                                            │
# => │          │   "id": 3,                                                                                                                                                                                │
# => │          │   "title": "ea molestias quasi exercitationem repellat qui ipsa sit aut",                                                                                                                 │
# => │          │   "body": "et iusto sed quo iure\nvoluptatem occaecati omnis eligendi aut ad\nvoluptatem doloribus vel accusantium quis pariatur\nmolestiae porro eius odio et labore et velit aut"       │
# => │          │ }                                                                                                                                                                                         │
# => ╰──────────┴───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

---

要将这些响应组合成一个有效的 JSON 数组，你可以将表格转换为 json。

```nu
open urls.json | each { |u| http get $u } | to json
```

输出

```json
[
  {
    "userId": 1,
    "id": 1,
    "title": "sunt aut facere repellat provident occaecati excepturi optio reprehenderit",
    "body": "quia et suscipit\nsuscipit recusandae consequuntur expedita et cum\nreprehenderit molestiae ut ut quas totam\nnostrum rerum est autem sunt rem eveniet architecto"
  },
  {
    "userId": 1,
    "id": 2,
    "title": "qui est esse",
    "body": "est rerum tempore vitae\nsequi sint nihil reprehenderit dolor beatae ea dolores neque\nfugiat blanditiis voluptate porro vel nihil molestiae ut reiciendis\nqui aperiam non debitis possimus qui neque nisi nulla"
  },
  {
    "userId": 1,
    "id": 3,
    "title": "ea molestias quasi exercitationem repellat qui ipsa sit aut",
    "body": "et iusto sed quo iure\nvoluptatem occaecati omnis eligendi aut ad\nvoluptatem doloribus vel accusantium quis pariatur\nmolestiae porro eius odio et labore et velit aut"
  }
]
```

---

向端点发出带有 JSON 负载的 `post` 请求。为了使长请求更容易，你可以在文件内组织 json 负载，例如这个 `payload.json`：

```json
{
  "title": "foo",
  "body": "bar",
  "userId": 1
}
```

```nu
open payload.json | to json | http post https://jsonplaceholder.typicode.com/posts $in
# => ╭────┬─────╮
# => │ id │ 101 │
# => ╰────┴─────╯
```

---

我们可以将所有内容整合到一个管道中，在其中读取数据、操作数据，然后将其发送回 API。让我们 `http get` 一个帖子，递增它的 `id`，然后 `http post` 回端点。在这个特定的示例中，测试端点返回一个我们无法实际更改的任意响应。（[`inc`](/commands/docs/inc.md) 命令来自 `inc` [插件](/zh-CN/book/plugins.md)；没有它时，改用 `$item.id + 1`。）

```nu
open urls.json | first | http get $in | upsert id {|item| $item.id | inc} | to json | http post https://jsonplaceholder.typicode.com/posts $in
# => ╭────┬─────╮
# => │ id │ 101 │
# => ╰────┴─────╯
```

### 上传文件

要上传带有文件的表单（想想浏览器中常见的文件上传表单，你必须选择文件并提供一些额外数据），你需要：

1. 将内容类型指定为 `multipart/form-data`
2. 将记录作为 POST 主体提供
3. 在记录字段之一中以*二进制*数据形式提供文件数据。

```nu
http post https://httpbin.org/post --content-type "multipart/form-data" {
  icon: (open -r ~/Downloads/favicon-32x32.png),
  description: "Small icon"
}
# => ╭─────────┬────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
# => │ args    │ {record 0 fields}                                                                                                                                                                          │
# => │ data    │                                                                                                                                                                                            │
# => │         │ ╭──────┬─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮ │
# => │ files   │ │ icon │ data:application/octet-stream;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAMElEQVR42u3OsQ0AMAjAMKaex4E8S09gYGplS9kTATDIOr3JgAEDBgwYMPD+APC9CwmJ7RDQZNpkAAAAAElFTkSuQm │ │
# => │         │ │      │ CC                                                                                                                                                                              │ │
# => │         │ ╰──────┴─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯ │
# => │         │ ╭─────────────┬────────────╮                                                                                                                                                               │
# => │ form    │ │ description │ Small icon │                                                                                                                                                               │
# => │         │ ╰─────────────┴────────────╯                                                                                                                                                               │
# => │         │ ╭─────────────────┬────────────────────────────────────────────────────────────────────╮                                                                                                   │
# => │ headers │ │ Accept          │ */*                                                                │                                                                                                   │
# => │         │ │ Accept-Encoding │ gzip                                                               │                                                                                                   │
# => │         │ │ Content-Length  │ 455                                                                │                                                                                                   │
# => │         │ │ Content-Type    │ multipart/form-data; boundary=638eb995-733d-4323-af24-1ecc9f063bf9 │                                                                                                   │
# => │         │ │ Host            │ httpbin.org                                                        │                                                                                                   │
# => │         │ │ User-Agent      │ nushell                                                            │                                                                                                   │
# => │         │ │ X-Amzn-Trace-Id │ Root=1-6aba8441-7f9483cf1e785f43333f0183                           │                                                                                                   │
# => │         │ ╰─────────────────┴────────────────────────────────────────────────────────────────────╯                                                                                                   │
# => │ json    │                                                                                                                                                                                            │
# => │ url     │ https://httpbin.org/post                                                                                                                                                                   │
# => ╰─────────┴────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

如果文件恰好是文本文件，你可能需要在发送之前额外将其转换为二进制数据。这可以使用 `into binary` 命令完成。

```nu
http post https://httpbin.org/post --content-type "multipart/form-data" {
  doc: (open -r ~/Downloads/README.txt | into binary),
  description: "Documentation file"
}
# => ╭─────────┬───────────────────────────────────────────────────────────────────────────────────────────────────────────╮
# => │ args    │ {record 0 fields}                                                                                         │
# => │ data    │                                                                                                           │
# => │         │ ╭─────┬─────────────────────────────────────────────────────────────────────────────────────────────────╮ │
# => │ files   │ │ doc │ To use Nu plugins, use the plugin add command to tell Nu where to find the plugin. For example: │ │
# => │         │ │     │                                                                                                 │ │
# => │         │ │     │ > plugin add ./nu_plugin_query                                                                  │ │
# => │         │ │     │                                                                                                 │ │
# => │         │ ╰─────┴─────────────────────────────────────────────────────────────────────────────────────────────────╯ │
# => │         │ ╭─────────────┬────────────────────╮                                                                      │
# => │ form    │ │ description │ Documentation file │                                                                      │
# => │         │ ╰─────────────┴────────────────────╯                                                                      │
# => │         │ ╭─────────────────┬────────────────────────────────────────────────────────────────────╮                  │
# => │ headers │ │ Accept          │ */*                                                                │                  │
# => │         │ │ Accept-Encoding │ gzip                                                               │                  │
# => │         │ │ Content-Length  │ 484                                                                │                  │
# => │         │ │ Content-Type    │ multipart/form-data; boundary=c0877359-a5f8-49a2-833d-06f18b23bf84 │                  │
# => │         │ │ Host            │ httpbin.org                                                        │                  │
# => │         │ │ User-Agent      │ nushell                                                            │                  │
# => │         │ │ X-Amzn-Trace-Id │ Root=1-6aba8441-50a90b4e49e34c860f7ab42c                           │                  │
# => │         │ ╰─────────────────┴────────────────────────────────────────────────────────────────────╯                  │
# => │ json    │                                                                                                           │
# => │ url     │ https://httpbin.org/post                                                                                  │
# => ╰─────────┴───────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

---

### 流式传输时访问 HTTP 响应元数据

所有 HTTP 命令都会附加响应元数据。要在响应完成后访问它：

```nu
http get https://jsonplaceholder.typicode.com/posts/1 | metadata | get http_response.status
# => 200
```

要在流式传输响应正文时处理元数据，请使用 `metadata access`：

```nu
# 检查状态，然后在 JSON Lines 响应流入时逐行处理
http get --raw --allow-errors https://httpbin.org/stream/3
| metadata access {|meta|
    if $meta.http_response.status != 200 {
        error make {msg: $"Failed with status ($meta.http_response.status)"}
    } else { }
  }
| from json --objects
| select id url
# => ╭───┬────┬──────────────────────────────╮
# => │ # │ id │             url              │
# => ├───┼────┼──────────────────────────────┤
# => │ 0 │  0 │ https://httpbin.org/stream/3 │
# => │ 1 │  1 │ https://httpbin.org/stream/3 │
# => │ 2 │  2 │ https://httpbin.org/stream/3 │
# => ╰───┴────┴──────────────────────────────╯
```

`--raw` 将正文保持为文本，以便 `from json --objects` 可以逐行读取它。没有它，`http get` 会尝试将整个 JSON Lines 正文解析为单个 JSON 文档并失败。空的 `else { }` 代码块让响应正文原样通过。只有闭包内的第一个管道会接收流作为其输入，因此在 `if` 之前放置 `print` 之类的语句会阻止流到达 `from json --objects`。在闭包后面引用 `$in` 也能工作，但它会收集整个正文而不是流式传输它。

在你检查元数据的同时，响应正文会流经管道并同时处理该流。在 `metadata access` 之前，你需要 `--full` 来获取元数据，而那会消耗整个正文并阻止流式传输。

可用的元数据：

- `status` - HTTP 状态码（200、404、500 等）
- `headers` - `[{name, value}, ...]`
- `urls` - 重定向历史

---

接下来几节的示例针对 `localhost:8765` 上运行的一个小型测试服务器。它的 `/echo` 路径返回收到的内容，`/users` 返回一个 JSON 列表，`/private` 需要密码，`/redirect` 重定向到 `/users`。对于 `HEAD` 请求，`/report.csv` 发送一个文件的头信息，`/login` 设置两个 cookie，而对任意路径的 `OPTIONS` 请求会列出服务器允许的方法。

不带 scheme 的 URL 会在前面加上 `http://`，以 `:` 开头的 URL 会加上 `http://localhost`，所以 `http get :8765/users` 会向同一服务器请求同一路径。

### 发送头信息和凭据

`--headers`（`-H`）添加请求头信息。给它一个记录，或一个名称与值交替的列表：

```nu
http get --headers {X-Api-Key: abc123} http://localhost:8765/echo | get x_api_key
# => abc123
http get --headers [X-Api-Key abc123] http://localhost:8765/echo | get x_api_key
# => abc123
```

`--user`（`-u`）和 `--password`（`-p`）发送 HTTP Basic 认证，即一个包含 base64 编码的 `user:password` 的 `Authorization: Basic ...` 头信息。你可以只提供其中一个。

```nu
http get --user alice --password s3cret http://localhost:8765/private
# => ╭──────┬───────╮
# => │ user │ alice │
# => ╰──────┴───────╯
```

Basic 认证只对密码进行编码而不加密，因此请在 `https://` 上使用它。对于基于令牌的 API，用 `--headers {Authorization: $"Bearer ($env.API_TOKEN)"}` 发送令牌。

---

### 处理错误响应

状态不在 200 范围内的响应是错误。其消息包含状态码、原因和 URL。下面的标签会再次显示状态原因，或者当内容类型恰好是 `application/json`（不带 `charset` 或其他参数）时显示响应正文。许多 API 会在正文中放入自己的解释：

```nu
http get http://localhost:8765/status/404/json
# => Error: nu::shell::http_error
# =>
# =>   × HTTP Error 404 (Not Found): http://localhost:8765/status/404/json
# =>    ╭─[repl_entry #1:1:10]
# =>  1 │ http get http://localhost:8765/status/404/json
# =>    ·          ──────────────────┬──────────────────
# =>    ·                            ╰── {"error": "item not found"}
# =>    ╰────
```

使用 `--allow-errors`（`-e`）时，`http get` 会像返回其他正文一样返回错误响应的正文。可在[响应元数据](#流式传输时访问-http-响应元数据)中检查状态，或使用 `--full`：

```nu
http get --allow-errors http://localhost:8765/status/404 | metadata | get http_response.status
# => 404
```

---

### 获取完整响应

`--full`（`-f`）返回一个记录，而不仅仅是正文。它包含所请求的 `urls`（包括每次重定向）、请求和响应的 `headers`、`body` 以及 `status`。每组头信息都是 `{name, value}` 记录的列表，而请求头信息只包含你通过 `--headers` 或 `--user` 等标志添加的那些。

```nu
http get --full http://localhost:8765/redirect | reject headers
# => ╭────────┬────────────────────────────────────────╮
# => │        │ ╭───┬────────────────────────────────╮ │
# => │ urls   │ │ 0 │ http://localhost:8765/redirect │ │
# => │        │ │ 1 │ http://localhost:8765/users    │ │
# => │        │ ╰───┴────────────────────────────────╯ │
# => │        │ ╭───┬────┬───────╮                     │
# => │ body   │ │ # │ id │ name  │                     │
# => │        │ ├───┼────┼───────┤                     │
# => │        │ │ 0 │  1 │ Alice │                     │
# => │        │ │ 1 │  2 │ Bob   │                     │
# => │        │ ╰───┴────┴───────╯                     │
# => │ status │ 200                                    │
# => ╰────────┴────────────────────────────────────────╯
```

`--full` 会在返回前读取整个正文。对于大型或流式响应，请改用元数据。

---

### 重定向与超时

HTTP 命令默认跟随重定向。`--redirect-mode`（`-R`）可以改变这一点：

- `manual`（或 `m`）返回重定向响应本身，而不报错。它的 `location` 头信息说明指向哪里。
- `error`（或 `e`）以 `Redirect encountered when redirect handling mode was 'error'` 错误失败。

```nu
let response = http get --redirect-mode manual --full http://localhost:8765/redirect
$response.status
# => 302
$response.headers.response | where name == location | get value.0
# => /users
```

`--max-time`（`-m`）限制整个请求（包括读取正文）可以花费的时间。超时时，命令以 `Timed out` 错误失败。时长必须大于零。

```nu
http get --max-time 10sec http://localhost:8765/users
```

---

### `http post` 如何发送其正文

[`http post`](/commands/docs/http_post.md) 将正文作为其第二个参数，或从管道中获取。内容类型来自 `--content-type`（`-t`）。没有该标志时，从设置了内容类型的命令（如 `to json`）通过管道传入的正文会保留该内容类型。作为参数给出的正文则没有，所以 `{a: 1} | to json | http post $url` 发送 `application/json`，而 `http post $url ({a: 1} | to json)` 根本不发送内容类型。

内容类型决定正文如何编码：

- `application/json`：记录、列表或数字作为 JSON 发送。包含有效 JSON 的字符串按该 JSON 发送，其他字符串作为 JSON 字符串发送。
- `application/x-www-form-urlencoded`：记录以 URL 编码的 `name=value` 对发送，就像 HTML 表单提交它们那样。每个值都必须可转换为字符串，所以嵌套的列表或记录会报错。名称与值交替的列表也做同样的事，并且可以重复某个名称。
- `multipart/form-data`：记录作为表单字段发送，二进制值作为文件发送。参见[上传文件](#上传文件)。
- 其他任何内容类型，或没有内容类型：只接受字符串或二进制正文，并原样发送。记录会以 `Accepted types: [binary, string]` 错误失败。

```nu
http post --content-type application/x-www-form-urlencoded http://localhost:8765/login {user: "alice smith", tags: "a&b", n: 3} | get body
# => user=alice+smith&tags=a%26b&n=3
```

`http post` 的其他标志（`--headers`、`--user`、`--password`、`--max-time`、`--full`、`--raw`、`--allow-errors`、`--redirect-mode`、`--insecure`、`--pool` 和 `--unix-socket`）与 `http get` 的工作方式相同。正文是必需的，既没有参数也没有输入的 `http post` 会以 `Data must be provided either through pipeline or positional argument` 失败。

### `http put`、`http patch` 和 `http delete`

[`http put`](/commands/docs/http_put.md) 和 [`http patch`](/commands/docs/http_patch.md) 接受与 `http post` 相同的参数和标志，只是发送不同的 HTTP 方法。正文是必需的，并按相同规则编码：

```nu
{name: Bob} | to json | http put http://localhost:8765/users/2 | get method
# => PUT
http patch --content-type application/json http://localhost:8765/users/2 {name: Robert} | get method
# => PATCH
```

[`http delete`](/commands/docs/http_delete.md) 具有相同的标志，但其正文是可选的。用 `--data`（`-d`）或通过输入传入一个，编码方式相同。没有正文时，请求不带正文：

```nu
http delete http://localhost:8765/users/2 | select method body
# => ╭────────┬────────╮
# => │ method │ DELETE │
# => │ body   │        │
# => ╰────────┴────────╯
http delete --content-type application/json --data {reason: duplicate} http://localhost:8765/users/2 | get body
# => {
# =>   "reason": "duplicate"
# => }
```

与 `http post` 一样，用 `--data` 给出记录且没有 `--content-type` 会以 `Accepted types: [binary, string]` 失败。

### 不带子命令的 `http`

单独的 [`http`](/commands/docs/http.md) 会从其参数中挑出方法。只有 URL 时发送 `GET`，有 URL 和正文时发送 `POST`。没有参数时打印其帮助。

```nu
http http://localhost:8765/users | length
# => 2
http http://localhost:8765/echo "hello" | select method body
# => ╭────────┬───────╮
# => │ method │ POST  │
# => │ body   │ hello │
# => ╰────────┴───────╯
```

正文必须是第二个参数。`http` 不接受管道输入，所以 `"hello" | http $url` 会以 `command doesn't support string input` 失败；请改为通过管道传给 `http post`。它的标志与 `http get` 和 `http post` 的工作方式相同，但缺少子命令拥有的 `--pool` 和 `--unix-socket` 标志。

URL 位置上的方法名是错误，所以把方法存在变量里行不通：

```nu
let method = "post"
http $method http://localhost:8765/echo
# => Error: nu::shell::error
# =>
# =>   × Invalid command construction
# =>    ╭─[repl_entry #2:1:6]
# =>  1 │ http $method http://localhost:8765/echo
# =>    ·      ───┬───
# =>    ·         ╰── Using "post" dynamically is bad command construction. You are providing it to the `url` positional argument of `http`
# =>    ╰────
# =>   help: Prefer to use `http post` directly
```

要在运行时选择方法，请使用 `match`，每个分支中放一个 `http` 子命令。

### 用 `http head` 和 `http options` 读取头信息

[`http head`](/commands/docs/http_head.md) 发送 `HEAD` 请求，它请求资源的头信息而不带正文。用它在下载前检查文件的大小、类型或 `etag`，或查看 URL 是否存在。它以包含 `name` 和 `value` 列的表格形式返回响应头信息。名称是小写的，行的顺序不固定，因此应过滤或排序它们，而不要依赖它们的位置：

```nu
http head http://localhost:8765/report.csv | where name in [content-type content-length etag] | sort-by name
# => ╭───┬────────────────┬──────────╮
# => │ # │      name      │  value   │
# => ├───┼────────────────┼──────────┤
# => │ 0 │ content-length │ 52817    │
# => │ 1 │ content-type   │ text/csv │
# => │ 2 │ etag           │ "r42"    │
# => ╰───┴────────────────┴──────────╯
```

每个值都是字符串。要按名称查找头信息，可用 [`transpose`](/commands/docs/transpose.md) 把表格转换为记录：

```nu
let headers = http head http://localhost:8765/report.csv | transpose --header-row --as-record
$headers.content-length | into filesize
# => 52.8 kB
```

出现多次的头信息（例如 `set-cookie`）每个值占一行。记录只保留其中的第一个，所以要从表格中读取它们：

```nu
http head http://localhost:8765/login | where name == set-cookie
# => ╭───┬────────────┬─────────────╮
# => │ # │    name    │    value    │
# => ├───┼────────────┼─────────────┤
# => │ 0 │ set-cookie │ session=abc │
# => │ 1 │ set-cookie │ theme=dark  │
# => ╰───┴────────────┴─────────────╯
```

状态不在 200 范围内是错误，与 `http get` 一样。使用 `--allow-errors` 时你会得到错误响应的头信息，而 `--redirect-mode manual` 返回重定向响应的头信息，包括它指向哪里：

```nu
http head http://localhost:8765/missing
# => Error: nu::shell::http_error
# =>
# =>   × HTTP Error 404 (Not Found): http://localhost:8765/missing
# =>    ╭─[repl_entry #1:1:11]
# =>  1 │ http head http://localhost:8765/missing
# =>    ·           ──────────────┬──────────────
# =>    ·                         ╰── Not Found
# =>    ╰────
http head --redirect-mode manual http://localhost:8765/redirect | where name == location | get value.0
# => /users
```

`--full` 返回与 [`http get --full`](#获取完整响应) 相同的记录，但 `body` 为空。这是获取状态码的方式，头信息表格不包含状态码。`http head` 没有 `--raw` 标志，因为没有正文可读。它的其他标志（凭据、头信息、超时、证书、连接池和 Unix 套接字）与 `http get` 的工作方式相同。

[`http options`](/commands/docs/http_options.md) 发送 `OPTIONS` 请求，并以相同方式返回响应头信息。许多服务器会用 `allow` 头信息回应，列出某个 URL 接受的方法：

```nu
http options http://localhost:8765/api | where name == allow | get value.0
# => GET, HEAD, POST, DELETE, OPTIONS
```

在跨源请求之前，浏览器会发送一个称为 CORS 预检的 `OPTIONS` 请求。发送相同的头信息，查看服务器将如何回应。在 `--headers` 记录中，给包含冒号的值（例如 URL）加上引号：

```nu
http options --headers {Origin: "https://app.example.com", Access-Control-Request-Method: DELETE} http://localhost:8765/api | where name starts-with access-control | sort-by name
# => ╭───┬──────────────────────────────┬─────────────────────────╮
# => │ # │             name             │          value          │
# => ├───┼──────────────────────────────┼─────────────────────────┤
# => │ 0 │ access-control-allow-headers │ Content-Type            │
# => │ 1 │ access-control-allow-methods │ GET, POST, DELETE       │
# => │ 2 │ access-control-allow-origin  │ https://app.example.com │
# => ╰───┴──────────────────────────────┴─────────────────────────╯
```

`http options` 总是跟随重定向，没有 `--redirect-mode` 标志。它的其他标志与 `http head` 相同。它会读取并丢弃服务器发送的任何正文。`--full` 改为返回完整记录，其中包含状态：

```nu
http options --full http://localhost:8765/api | get status
# => 204
```

---

### 证书、代理和连接池

`--insecure`（`-k`）关闭 TLS 证书检查，因此你可以访问使用自签名或过期证书的服务器。这样，你与服务器之间的任何人都能读取和更改流量，所以只对你控制的服务器使用它。

当设置了以下环境变量之一时，HTTP 命令会通过代理发送请求：`http_proxy`、`HTTP_PROXY`、`https_proxy`、`HTTPS_PROXY` 或 `ALL_PROXY`。无论 URL 的 scheme 是什么，它们都会按此顺序使用第一个被设置的变量。值是代理的 URL，例如 `http://proxy.example.com:3128` 或 `socks5://localhost:1080`，并且可以包含 `user:password@` 部分。列在 `NO_PROXY`（或 `no_proxy`）中、以逗号分隔的主机会被直接连接。这些命令从 Nushell 自己的环境中读取这些变量，所以 `with-env` 可以为单个请求设置代理：

```nu
with-env {HTTPS_PROXY: "http://proxy.example.com:3128"} { http get https://www.nushell.sh }
```

每个 HTTP 命令通常打开新连接，并在完成时关闭它们。使用 `--pool` 时，它改用会话中所有 HTTP 命令共享的一个客户端，从而保持连接打开以供对同一服务器的下一次请求使用。Nushell 在某个命令第一次使用 `--pool` 时创建该共享客户端。该客户端检查证书、跟随重定向并通过 TCP 连接。它在创建时只读取一次代理变量，因此之后的 `with-env` 不会改变它的代理。

[`http pool`](/commands/docs/http_pool.md) 用新客户端替换共享客户端，并关闭旧客户端已打开的连接。它的 `--insecure`、`--redirect-mode` 和 `--unix-socket` 标志用于设置新客户端，不带标志的 `http pool` 会恢复默认值。它不返回任何内容。

```nu
http pool --insecure
http get --pool https://self-signed.example.com/a
http get --pool https://self-signed.example.com/b
```

`--pool` 请求使用共享客户端的证书和 Unix 套接字设置，并忽略自身的 `--insecure` 和 `--unix-socket` 标志。重定向由两者分担。共享客户端决定是否跟随重定向，而当不跟随时，请求自身的 `--redirect-mode` 决定如何处理重定向响应。要拿回该响应，请在两处都设置 `manual`：

```nu
http pool --redirect-mode manual
http get --pool http://localhost:8765/redirect
# => Error: nu::shell::http_error
# =>
# =>   × HTTP Error 302 (Found): http://localhost:8765/redirect
# =>    ╭─[repl_entry #2:1:17]
# =>  1 │ http get --pool http://localhost:8765/redirect
# =>    ·                 ───────────────┬──────────────
# =>    ·                                ╰── Found
# =>    ╰────
http get --pool --redirect-mode manual --full http://localhost:8765/redirect | get status
# => 302
```

使用默认的共享客户端（它跟随重定向）时，请求的 `--redirect-mode manual` 或 `error` 不起作用。

---

### 通过 Unix 域套接字连接

你可以使用 `--unix-socket` 标志通过 Unix 域套接字连接到 HTTP 服务器。这在 Unix/Linux 系统和 Windows 10+（build 17063 及更高版本）上有效。这常用于本地服务，如 Docker 守护进程、systemd 或其他 IPC 服务。

```nu
# 通过 Unix 套接字查询 Docker 守护进程
http get --unix-socket /var/run/docker.sock http://localhost/containers/json

# URL 中的主机名填充 HTTP Host 头信息
http post --unix-socket ./my-service.sock --content-type application/json http://localhost/endpoint {data: "value"}
```

套接字路径指定连接到哪里，而 URL 的主机名用于 HTTP Host 头信息。即使请求通过套接字发送，主机名仍必须能解析（`localhost` 总是可以），不能解析的名称会以 I/O 错误失败。与任何 `http post` 一样，记录正文需要 `--content-type`（如 `application/json`）。

---

### 查找空闲端口

[`port`](/commands/docs/port.md) 返回一个没有被任何程序使用的 TCP 端口号。用它为本地测试服务器挑选端口：

```nu
let free = port
job spawn { python3 -m http.server $free --bind 127.0.0.1 } | ignore
sleep 1sec
http get --full $"http://localhost:($free)/" | get status
# => 200
```

不带参数时，由操作系统挑选端口。给定起始和结束值时，`port` 从最低到最高尝试该范围内的端口并返回第一个空闲的；只给起始值时，范围一直延伸到 65535。它不会保持端口打开，所以在你使用之前另一个程序可能占用它。

在 Linux 和 macOS 上，`port` 通过在 `127.0.0.1` 上绑定端口来检查它，因任何原因无法绑定的端口都算作已被占用。在 Windows 上，它改为在系统的 TCP 连接表中查找该端口。当范围内每个端口都被占用时，它会失败：

```nu
port 8765 8765
# => Error: nu::shell::io::addr_in_use
# =>
# =>   × I/O error
# =>   ╰─▶   × Every port has been tried, but no valid one was found
# =>
# =>    ╭─[repl_entry #1:1:6]
# =>  1 │ port 8765 8765
# =>    ·      ────┬────
# =>    ·          ╰── Address in use
# =>    ╰────
```

起始值高于结束值会以 `Invalid range` 失败，大于 65535 的数字以 `Can't convert to u16` 失败，负数以 `Negative value passed when positive one is required` 失败。

---

### 处理 URL

`url` 命令拆分 URL、重新组合它们，并对其各部分进行编码和解码。单独的 [`url`](/commands/docs/url.md) 会打印它们的列表。处理查询字符串的那些使用带有 `key` 和 `value` 列的表格，这样一个键可以出现多次。

#### 拆分 URL

[`url parse`](/commands/docs/url_parse.md) 将 URL 字符串转换为记录。在此过程中，它会将主机转为小写、解析 `.` 和 `..` 段，并丢弃该 scheme 的默认端口。`query` 保留查询字符串的原始写法，而 `params` 保存解码后的内容，每个 `key=value` 对占一行：

```nu
'https://Example.COM:443/docs/../api/./v1?q=nu%20shell&tag=a&tag=b#top' | url parse
# => ╭──────────┬──────────────────────────╮
# => │ scheme   │ https                    │
# => │ username │                          │
# => │ password │                          │
# => │ host     │ example.com              │
# => │ port     │                          │
# => │ path     │ /api/v1                  │
# => │ query    │ q=nu%20shell&tag=a&tag=b │
# => │ fragment │ top                      │
# => │          │ ╭───┬─────┬──────────╮   │
# => │ params   │ │ # │ key │  value   │   │
# => │          │ ├───┼─────┼──────────┤   │
# => │          │ │ 0 │ q   │ nu shell │   │
# => │          │ │ 1 │ tag │ a        │   │
# => │          │ │ 2 │ tag │ b        │   │
# => │          │ ╰───┴─────┴──────────╯   │
# => ╰──────────┴──────────────────────────╯
```

除 `params` 之外的每个字段都是字符串（包括 `port`），URL 没有的部分是空字符串。不带 scheme 的字符串（如 `example.com/path`）会以 `Incomplete or incorrect URL. Expected a full URL, e.g., https://www.example.com` 失败。

`--base`（`-b`）将相对 URL 基于某个基准 URL 解析，就像浏览器解析页面上的链接一样。绝对 URL 会忽略基准。与 `url join` 结合，可以把页面上的链接转换为完整 URL：

```nu
['/about' 'img/logo.png' '../up' 'https://other.org/x'] | each { url parse --base https://example.com/docs/intro | url join }
# => ╭───┬───────────────────────────────────────╮
# => │ 0 │ https://example.com/about             │
# => │ 1 │ https://example.com/docs/img/logo.png │
# => │ 2 │ https://example.com/up                │
# => │ 3 │ https://other.org/x                   │
# => ╰───┴───────────────────────────────────────╯
```

基准本身必须是完整 URL。如果不是，错误会提示 `Incomplete or incorrect base URL`。

`url parse` 一次接受一个字符串。对列表使用 `each`，对列使用 `update`：

```nu
[[site]; ['https://a.com/x?q=1'] ['https://b.org/y']] | update site { url parse } | get site.host
# => ╭───┬───────╮
# => │ 0 │ a.com │
# => │ 1 │ b.org │
# => ╰───┴───────╯
```

#### 构建 URL

[`url join`](/commands/docs/url_join.md) 从带有 `url parse` 返回字段的记录构建 URL。`scheme` 和 `host` 是必需的。`params` 接受一个记录，或带有 `key` 和 `value` 列的表格，并将其编码进查询字符串。列表值会重复其键：

```nu
{scheme: https, host: api.example.com, path: "v1/search", params: {q: "rust lang", page: 2}} | url join
# => https://api.example.com/v1/search?q=rust+lang&page=2
```

`url join` 会在 `path` 不以 `/` 开头时加上 `/`，在 `fragment` 不以 `#` 开头时加上 `#`。它总是在 `query` 前面加上 `?`，所以不要带上 `?`。`port` 可以是 int 或数字字符串，即使是该 scheme 的默认端口也会保留。空字段会被省略。

`params` 是唯一会被编码的字段。`path`、`query` 和 `fragment` 完全按你给的内容进入 URL，因此要先对它们编码：

```nu
{scheme: https, host: example.com, path: '/a b'} | url join
# => https://example.com/a b
{scheme: https, host: example.com, path: ('Q3 report.pdf' | url encode --all)} | url join
# => https://example.com/Q3%20report%2Epdf
```

当记录同时有 `query` 和 `params` 时，它们必须给出相同的查询字符串，否则 `url join` 会以 `Mismatch` 错误失败。在你自己构建的记录中，只给两者之一。要更改已解析 URL 的查询，删除 `query` 并更新 `params`：

```nu
'https://example.com/search?q=nu&page=1#results' | url parse | reject query | update params {q: 'nu shell', page: 2} | url join
# => https://example.com/search?q=nu+shell&page=2#results
```

缺少 `scheme` 或 `host` 会以 `Missing parameter` 失败，空的以 `Invalid value` 失败，不是数字的 `port` 以 `Port parameter should represent an unsigned int` 失败。`url join` 不认识的字段会报告为错误，但命令会不带它继续并仍返回 URL：

```nu
{scheme: https, host: example.com, colour: blue} | url join
# => Error: nu::shell::error
# =>
# =>   × 'colour' is not a valid URL field
# =>    ╭─[repl_entry #1:1:44]
# =>  1 │ {scheme: https, host: example.com, colour: blue} | url join
# =>    ·                                            ──┬─
# =>    ·                                              ╰── remove 'colour' col from input record
# =>    ╰────
# =>
# => https://example.com
```

#### 查询字符串

[`url build-query`](/commands/docs/url_build-query.md) 将记录转换为查询字符串，编码方式与 HTML 表单编码其字段相同。空格变为 `+`，`&` 和 `=` 等字符会被百分号编码。列表值会重复其键，数字和布尔值变为文本。`null` 或嵌套记录会以 `Expected a record with string or list of string values` 失败。

```nu
{q: "a&b c", tags: [x y], n: 3, ok: true} | url build-query
# => q=a%26b+c&tags=x&tags=y&n=3&ok=true
```

它也可以接受带有 `key` 和 `value` 列的表格，可以在任何需要的地方重复某个键。缺少这两列之一的表格不被接受。

```nu
[[key value]; [sort name] [sort age]] | url build-query
# => sort=name&sort=age
```

[`url split-query`](/commands/docs/url_split-query.md) 则相反。它将查询字符串解码为 `key` 和 `value` 表格，把 `+` 读作空格，每个值都以字符串返回：

```nu
'q=nu+shell&tag=a&tag=b&empty=' | url split-query
# => ╭───┬───────┬──────────╮
# => │ # │  key  │  value   │
# => ├───┼───────┼──────────┤
# => │ 0 │ q     │ nu shell │
# => │ 1 │ tag   │ a        │
# => │ 2 │ tag   │ b        │
# => │ 3 │ empty │          │
# => ╰───┴───────┴──────────╯
```

不要带开头的 `?`。`url split-query` 不会去掉它，所以 `'?q=1'` 会给出一个名为 `?q` 的键。要按键查找值，可用 `transpose --header-row --as-record` 把表格转换为记录。与头信息一样，重复的键只保留它的第一个值：

```nu
'q=1&tag=a&tag=b' | url split-query | transpose --header-row --as-record
# => ╭─────┬───╮
# => │ q   │ 1 │
# => │ tag │ a │
# => ╰─────┴───╯
```

#### 编码与解码

[`url encode`](/commands/docs/url_encode.md) 对字符串进行百分号编码。它针对 URL 的某一部分，例如路径或单个值。它保留 ASCII 字母和数字、`/`、`:` 和 `.`，并对其他所有字符（包括 `?`、`&`、`=`、`-` 和 `_`）编码。对整个 URL 运行时，它会破坏查询字符串：

```nu
'https://example.com/a file?x=1&y=my-name' | url encode
# => https://example.com/a%20file%3Fx%3D1%26y%3Dmy%2Dname
```

对于查询字符串，请使用 `url build-query`，它会编码每个值并保留它们之间的 `&` 和 `=`。`--all`（`-a`）还会编码 `/`、`:` 和 `.`，用于必须保持为单个路径段的值：

```nu
'reports/2026 Q3.pdf' | url encode
# => reports/2026%20Q3.pdf
'reports/2026 Q3.pdf' | url encode --all
# => reports%2F2026%20Q3%2Epdf
```

`url encode` 也接受二进制数据，它会逐字节编码，用于 UTF-8 以外编码的文本。给定单元格路径时，它会编码表格或记录中这些路径处的字符串。包含字符串以外内容的列会以 `only string input data is supported` 失败。

```nu
[[file]; ['Q3 report.pdf'] ['notes.txt']] | url encode file
# => ╭───┬─────────────────╮
# => │ # │      file       │
# => ├───┼─────────────────┤
# => │ 0 │ Q3%20report.pdf │
# => │ 1 │ notes.txt       │
# => ╰───┴─────────────────╯
```

[`url decode`](/commands/docs/url_decode.md) 把 `%` 序列还原为字符，并以相同方式接受单元格路径。与 `url split-query` 不同，它保留 `+` 不变，并保留后面没有两个十六进制数字的 `%`：

```nu
'nu+shell%21' | url decode
# => nu+shell!
```

当解码的字节不是 UTF-8 时，`url decode` 会以 `Input is not UTF-8 encoded` 失败。`--binary`（`-b`）改为返回字节，而 [`decode`](/commands/docs/decode.md) 将它们转换为文本：

```nu
'%A3%20rates' | url decode --binary | decode iso-8859-1
# => £ rates
```
