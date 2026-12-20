---
next:
  text: Default Shell
  link: /book/default_shell.md
---

# Installing Nu

There are lots of ways to get Nu up and running. You can download pre-built binaries from our [release page](https://github.com/nushell/nushell/releases), [use your favourite package manager](https://repology.org/project/nushell/versions), or build from source.

The main Nushell binary is named `nu` (or `nu.exe` on Windows). After installation, you can launch it by typing `nu`.

@[code](@snippets/installation/run_nu.sh)

[[toc]]

## Pre-built Binaries

Nu binaries are published for Linux, macOS, and Windows [with each GitHub release](https://github.com/nushell/nushell/releases). Just download, extract the binaries, then copy them to a location on your PATH.

## Package Managers

### Homebrew (macOS and Linux)

Install with [Homebrew](https://brew.sh/): `brew install nushell`

### Winget (Windows)

Install with [Winget](https://docs.microsoft.com/en-us/windows/package-manager/winget/):

- User scope installation (the default): `winget install Nushell.Nushell`
- Machine scope installation (for all users): `winget install Nushell.Nushell --override 'ALLUSERS=1'`
- Upgrade: `winget upgrade Nushell.Nushell`

The `--scope` flag of `winget install` is not supported. Use `--override` as shown above for a machine scope installation.

### Scoop (Windows)

Install with [Scoop](https://scoop.sh/): `scoop install nu`

### APT (Debian & Ubuntu)

Install with APT:

```sh
wget -qO- https://apt.fury.io/nushell/gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/fury-nushell.gpg
echo "deb [signed-by=/etc/apt/keyrings/fury-nushell.gpg] https://apt.fury.io/nushell/ /" | sudo tee /etc/apt/sources.list.d/fury-nushell.list
sudo apt update
sudo apt install nushell
```

### DNF (RedHat / Fedora & Rocky Linux)

Install with DNF:

```sh
echo "[gemfury-nushell]
name=Gemfury Nushell Repo
baseurl=https://yum.fury.io/nushell/
enabled=1
gpgcheck=0
gpgkey=https://yum.fury.io/nushell/gpg.key" | sudo tee /etc/yum.repos.d/fury-nushell.repo
sudo dnf install -y nushell
```

### APK (Alpine Linux)

Install with APK:

```sh
echo "https://alpine.fury.io/nushell/" | tee -a /etc/apk/repositories
apk update
apk add --allow-untrusted nushell
```

### NPM (cross-platform)

Install with NPM: `npm install -g nushell`

Note that nu plugins are not included if you install in this way

### Distro repositories

Nu is also available via official distro repositories for some distros; however, some may be a bit behind on newer releases, so we recommend using one of the methods above in those cases.

[![Packaging status](https://repology.org/badge/vertical-allrepos/nushell.svg)](https://repology.org/project/nushell/versions)

## Docker Container Images

Docker images are available from the GitHub Container Registry. An image for the latest release is built regularly
for Alpine and Debian. You can run the image in interactive mode using:

```nu
docker run -it --rm ghcr.io/nushell/nushell:<version>-<distro>
```

Where `<version>` is the version of Nushell you want to run and `<distro>` is `alpine` or the latest supported Debian release, such as `bookworm`.

To run a specific command, use:

```nu
docker run --rm ghcr.io/nushell/nushell:latest-alpine -c "ls /usr/bin | where size > 10KiB"
```

To run a script from the current directory using Bash, use:

```sh
docker run --rm \
    -v $(pwd):/work \
    ghcr.io/nushell/nushell:latest-alpine \
    "/work/script.nu"
```

## Build from Source

You can also build Nu from source. First, you will need to set up the Rust toolchain and its dependencies.

### Installing a Compiler Suite

For Rust to work properly, you'll need to have a compatible compiler suite installed on your system. These are the recommended compiler suites:

- Linux: GCC or Clang
- macOS: Clang (install Xcode)
- Windows: MSVC (install [Visual Studio](https://visualstudio.microsoft.com/vs/community/) or the [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022))
  - Make sure to install the "Desktop development with C++" workload
  - Any Visual Studio edition will work (Community is free)

### Installing Rust

If you don't already have Rust on your system, the best way to install it is via [rustup](https://rustup.rs/). Rustup is a way of managing Rust installations, including managing using different Rust versions.

Nu currently requires a recent stable version of Rust (**1.98.1 or later** for Nu 0.118.0, as listed in the `rust-version` field of Nu's `Cargo.toml`). The best way is to let `rustup` find the correct version for you. When you first open `rustup` it will ask what version of Rust you wish to install:

@[code](@snippets/installation/rustup_choose_rust_version.sh)

Once you are ready, press 1 and then enter.

If you'd rather not install Rust via `rustup`, you can also install it via other methods (e.g. from a package in a Linux distro). Just be sure to install a version of Rust that is 1.98.1 or later.

### Dependencies

Nu is written in Rust, but a few of its dependencies (such as the bundled SQLite library and the `ring` cryptography library used for TLS) include C code, so you also need a C compiler. `pkg-config` is optional but recommended.

Since version 0.105, Nu uses [rustls](https://github.com/rustls/rustls) rather than OpenSSL by default. The OpenSSL development packages listed below (`libssl-dev`, `openssl-devel`, or Homebrew's `openssl`) are only needed if you build with the `native-tls` feature.

#### Debian/Ubuntu

You will need to install the "build-essential" and "pkg-config" packages:

@[code](@snippets/installation/install_pkg_config_libssl_dev.sh)

#### RHEL based distros

You will need to install a C compiler ("gcc") and "pkgconf-pkg-config":

@[code](@snippets/installation/install_rhel_dependencies.sh)

#### macOS

##### Xcode Command Line Tools

The Xcode Command Line Tools provide the C compiler. If you build with the `native-tls` feature, you will also need OpenSSL, which you can install with [Homebrew](https://brew.sh/):

@[code](@snippets/installation/macos_deps.sh)

##### Nix

If using [Nix](https://nixos.org/download/#nix-install-macos) for package management on macOS, the `pkg-config` package is recommended (and `openssl` is required only with the `native-tls` feature). These can be installed:

- Globally, using `nix-env --install` (and others).
- Locally, using [Home Manager](https://github.com/nix-community/home-manager) in your `home.nix` config.
- Temporarily, using `nix-shell` (and others).

### Build from [crates.io](https://crates.io) using Cargo

Nushell releases are published as source to the popular Rust package registry [crates.io](https://crates.io/). This makes it easy to build and install the latest Nu release with `cargo`:

```nu
cargo install nu --locked
```

The `cargo` tool will do the work of downloading Nu and its source dependencies, building it, and installing it into the cargo bin path.

Note that the default plugins must be installed separately when using `cargo`. See the [Plugins Installation](./plugins.html#core-plugins) section of the Book for instructions.

### Building from the GitHub repository

You can also build Nu from the latest source on GitHub. This gives you immediate access to the latest features and bug fixes. If you use `rustup`, it picks up the Rust version pinned in the repository's `rust-toolchain.toml` file. First, clone the repo:

@[code](@snippets/installation/git_clone_nu.sh)

From there, we can build and run Nu with:

@[code](@snippets/installation/build_nu_from_source.sh)

You can also build and run Nu in release mode, which enables more optimizations:

@[code](@snippets/installation/build_nu_from_source_release.sh)

People familiar with Rust may wonder why we do both a "build" and a "run" step if "run" does a build by default. This is to get around a shortcoming of the new `default-run` option in Cargo, and ensure that all plugins are built, though this may not be required in the future.

If you use [Nix](https://nixos.org/) with flakes, you don't need to clone the repository. `nix run github:nushell/nushell` builds and starts the latest Nu, and `nix run github:nushell/nushell/0.118.0` a specific release. The [README for the flake](https://github.com/nushell/nushell/blob/main/scripts/nix/README.md) lists its packages, with and without plugins.

### Optional Build Features

The default build enables the `dap`, `lsp`, `mcp`, `network`, `plugin`, `rustls-tls`, `sqlite`, and `trash-support` [Cargo features](https://doc.rust-lang.org/cargo/reference/features.html). You can add others with `--features`:

- `system-clipboard`: lets the line editor use the system clipboard
- `full`: all of the default features plus `system-clipboard`

For example:

```nu
cargo install nu --locked --features full
```

The `rustls-tls` and `native-tls` features can't be enabled together. `native-tls` uses the platform's TLS library (such as OpenSSL on Linux). To use it, turn off the default features and list the ones you want, for example `--no-default-features --features plugin,network,sqlite,trash-support,native-tls`.
