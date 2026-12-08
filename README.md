# @pal-lang/framework-argparse

The PAL framework plugin for argparse. It tells `pal-cli` which subcommands a Python
command-line program declares, and which function handles each one.

Preinstalled with `pal-cli`. Use it on a Python source:

```toml
[[sources]]
alias = "cli"
pal = "pal"
path = "src"
languages = ["python"]
frameworks = ["argparse"]
```

`pal-cli survey` then lists each subcommand as a `command` entry point, and `pal-cli init`
suggests the plugin for a source that imports argparse. `pal-cli docs framework/argparse` lists
what is recognised and what is not followed.
