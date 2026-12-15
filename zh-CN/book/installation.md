---
next:
  text: 默认 Shell
  link: /zh-CN/book/default_shell.md
---

# 安装 Nu

有很多方法可以获取并运行 Nu。你可以从我们的 [发布页面](https://github.com/nushell/nushell/releases) 下载预编译的二进制文件，也可以 [使用你喜欢的软件包管理器](https://repology.org/project/nushell/versions)，或者从源码构建。

Nushell 的主要二进制文件被命名为 `nu`（或 Windows 下的 `nu.exe`）。安装完成后你可以通过输入 `nu` 来启动它。

@[code](@snippets/installation/run_nu.sh)

[[toc]]

## 预编译二进制包

Nu 二进制文件在 Linux、macOS 和 Windows 上[随每个 GitHub 版本一起发布](https://github.com/nushell/nushell/releases)。只需下载并解压二进制文件，然后将其复制到你的 `PATH` 上的某个位置即可。

## 软件包管理器

### Homebrew（macOS 和 Linux）

使用 [Homebrew](https://brew.sh/) 安装：`brew install nushell`

### Winget（Windows）

使用 [Winget](https://docs.microsoft.com/en-us/windows/package-manager/winget/) 安装：

- 用户范围安装（默认）：`winget install Nushell.Nushell`
- 机器范围安装（面向所有用户）：`winget install Nushell.Nushell --override 'ALLUSERS=1'`
- 升级：`winget upgrade Nushell.Nushell`

不支持 `winget install` 的 `--scope` 标志。要进行机器范围安装，请如上所示使用 `--override`。

### Scoop（Windows）

使用 [Scoop](https://scoop.sh/) 安装：`scoop install nu`

### APT（Debian 和 Ubuntu）

使用 APT 安装：

```sh
wget -qO- https://apt.fury.io/nushell/gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/fury-nushell.gpg
echo "deb [signed-by=/etc/apt/keyrings/fury-nushell.gpg] https://apt.fury.io/nushell/ /" | sudo tee /etc/apt/sources.list.d/fury-nushell.list
sudo apt update
sudo apt install nushell
```

### DNF（RedHat / Fedora 和 Rocky Linux）

使用 DNF 安装：

```sh
echo "[gemfury-nushell]
name=Gemfury Nushell Repo
baseurl=https://yum.fury.io/nushell/
enabled=1
gpgcheck=0
gpgkey=https://yum.fury.io/nushell/gpg.key" | sudo tee /etc/yum.repos.d/fury-nushell.repo
sudo dnf install -y nushell
```

### APK（Alpine Linux）

使用 APK 安装：

```sh
echo "https://alpine.fury.io/nushell/" | tee -a /etc/apk/repositories
apk update
apk add --allow-untrusted nushell
```

### NPM（跨平台）

使用 NPM 安装：`npm install -g nushell`

请注意，以这种方式安装时不会包含 nu 插件。

### 发行版仓库

某些发行版也可以通过官方发行版仓库获取 Nu；不过，有些仓库在新版本上可能会稍显滞后，因此在这些情况下我们建议使用上面的某一种方法。

[![打包状态](https://repology.org/badge/vertical-allrepos/nushell.svg)](https://repology.org/project/nushell/versions)

## Docker 容器镜像

Docker 镜像可从 GitHub 容器注册表获得。最新版本的镜像会定期为 Alpine 和 Debian 构建。你可以使用以下命令以交互模式运行镜像：

```nu
docker run -it --rm ghcr.io/nushell/nushell:<version>-<distro>
```

其中 `<version>` 是你想要运行的 Nushell 版本，`<distro>` 是 `alpine` 或最新的受支持的 Debian 版本，例如 `bookworm`。

要运行特定命令，请使用：

```nu
docker run --rm ghcr.io/nushell/nushell:latest-alpine -c "ls /usr/bin | where size > 10KiB"
```

要使用 Bash 从当前目录运行脚本，请使用：

```sh
docker run --rm \
    -v $(pwd):/work \
    ghcr.io/nushell/nushell:latest-alpine \
    "/work/script.nu"
```

## 从源码构建

你也可以从源代码构建 Nu。首先，你需要设置 Rust 工具链和它的依赖项。

### 安装编译器套件

为了使 Rust 能够正常工作，你需要在你的系统上安装一个兼容的编译器套件。以下是推荐的编译器套件：

- Linux：GCC 或 Clang
- macOS：Clang（安装 Xcode）
- Windows：MSVC（安装 [Visual Studio](https://visualstudio.microsoft.com/vs/community/) 或 [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022)）
  - 请确保安装 "用 C++ 进行桌面开发" 工作负载
  - 任何 Visual Studio 版本都可以（社区版是免费的）

### 安装 Rust

如果我们的系统中还没有 Rust，最好的方法是通过 [rustup](https://rustup.rs/) 来安装它。Rustup 是一种管理 Rust 安装的工具，可以管理使用不同的 Rust 版本。

Nu 目前需要一个较新的 Rust 稳定版（对 Nu 0.116.0 而言是 **1.96.1 或更高**，如 Nu 的 `Cargo.toml` 中 `rust-version` 字段所列）。最好的方法是让 `rustup` 为你找到正确的版本。当你第一次打开 `rustup` 时，它会询问你想安装哪个版本的 Rust：

@[code](@snippets/installation/rustup_choose_rust_version.sh)

一旦我们准备好了，我们就按 `1`，然后回车。

如果你不愿意通过 `rustup` 来安装 Rust，你也可以通过其他方法来安装它（比如从 Linux 发行版的软件包中）。只要确保安装 1.96.1 或更高版本的 Rust 即可。

### 依赖

Nu 是用 Rust 编写的，但它的少数依赖（例如捆绑的 SQLite 库和用于 TLS 的 `ring` 加密库）包含 C 代码，因此你还需要一个 C 编译器。`pkg-config` 是可选的，但推荐使用。

从 0.105 版本开始，Nu 默认使用 [rustls](https://github.com/rustls/rustls) 而不是 OpenSSL。下面列出的 OpenSSL 开发包（`libssl-dev`、`openssl-devel` 或 Homebrew 的 `openssl`）仅在以 `native-tls` 特性构建时才需要。

#### Debian/Ubuntu

你将需要安装 "build-essential" 和 "pkg-config" 包：

@[code](@snippets/installation/install_pkg_config_libssl_dev.sh)

#### 基于 RHEL 的发行版

你将需要安装一个 C 编译器（"gcc"）和 "pkgconf-pkg-config"：

@[code](@snippets/installation/install_rhel_dependencies.sh)

#### macOS

##### Xcode 命令行工具

Xcode 命令行工具提供了 C 编译器。如果你使用 `native-tls` 特性进行构建，你还需要 OpenSSL，可以通过 [Homebrew](https://brew.sh/) 安装：

@[code](@snippets/installation/macos_deps.sh)

##### Nix

如果在 macOS 上使用 [Nix](https://nixos.org/download/#nix-install-macos) 进行包管理，推荐使用 `pkg-config` 包（而 `openssl` 仅在启用 `native-tls` 特性时才需要）。这些可以通过以下方式安装：

- 全局安装，使用 `nix-env --install`（以及其他方式）。
- 本地安装，在你的 `home.nix` 配置中使用 [Home Manager](https://github.com/nix-community/home-manager)。
- 临时安装，使用 `nix-shell`（以及其他方式）。

### 使用 [crates.io](https://crates.io) 和 Cargo 构建

Nushell 发行版会作为源码发布到流行的 Rust 包仓库 [crates.io](https://crates.io/)。这使得使用 `cargo` 构建并安装最新的 Nu 版本变得很容易：

```nu
cargo install nu --locked
```

`cargo` 工具将完成下载 Nu 及其源码依赖、构建它，并将其安装到 cargo bin 路径中。

请注意，使用 `cargo` 时，必须单独安装默认插件。有关说明，请参阅本书的[插件安装](./plugins.md#核心插件)部分。

### 从 GitHub 仓库构建

你也可以从 GitHub 上的最新源码构建 Nu。这让你能够立即获得最新的功能和错误修复。如果你使用 `rustup`，它会采用仓库 `rust-toolchain.toml` 文件中固定的 Rust 版本。首先，克隆源码仓库：

@[code](@snippets/installation/git_clone_nu.sh)

然后，我们可以用以下方式构建和运行 Nu：

@[code](@snippets/installation/build_nu_from_source.sh)

你也可以在**发布**模式下构建和运行 Nu，以获得更多的编译优化：

@[code](@snippets/installation/build_nu_from_source_release.sh)

熟悉 Rust 的人可能会问，如果 `run` 默认会构建，为什么我们还要做 `build` 和 `run` 这两个步骤？这是为了解决 Cargo 中新的 `default-run` 选项的缺陷，并确保所有插件都被构建，尽管这在将来可能不再需要。

### 可选构建特性

默认构建会启用 `dap`、`lsp`、`mcp`、`network`、`plugin`、`rustls-tls`、`sqlite` 和 `trash-support` 这些 [Cargo 特性](https://doc.rust-lang.org/cargo/reference/features.html)。你可以用 `--features` 添加其他特性：

- `system-clipboard`：让行编辑器可以使用系统剪贴板
- `full`：所有默认特性再加上 `system-clipboard`

例如：

```nu
cargo install nu --locked --features full
```

`rustls-tls` 和 `native-tls` 特性不能同时启用。`native-tls` 使用平台的 TLS 库（例如 Linux 上的 OpenSSL）。要使用它，请关闭默认特性并列出你想要的特性，例如 `--no-default-features --features plugin,network,sqlite,trash-support,native-tls`。
