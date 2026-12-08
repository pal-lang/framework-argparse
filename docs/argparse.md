# framework/argparse: what PAL sees argparse call

The argparse plugin lists the subcommands a Python command-line program declares, so their
handlers are not unused code and survey can group the program by command. Add it with
frameworks = ["argparse"] on a Python [[sources]] table. The program's main block itself
(if __name__ == "__main__":) comes from the Python plugin, with or without this one.

RIGHT   frameworks = ["argparse"]   then pal-cli survey lists each subcommand as a command entry
WRONG   reading one area of every file because a command-line program has no routes

Recognised, from literals only:

- subcommands: <subparsers>.add_parser("name", ...), named by a string literal, or by a loop over
  literals (for name in ("a", "b"), or over a dict's keys with .items() or .keys()); the entry's
  name is the subcommand's, what a user types. A command-line program serves no HTTP: no route,
  path or request is said of its entries.
- handlers: set_defaults(func=handler) on the parser add_parser returned, assigned to a name or
  chained. A subcommand with no func is handled where the parsed arguments are read, so its
  entry is on the function that declares it.

Not followed: a name built at run time (shown as <dynamic>), nested subcommands, choices= values,
dispatch tables keyed by the parsed command, and other command libraries (click, typer). To add
the project's own patterns, copy this package into .pal/plugins/framework/<new id>/, change its
id, and name the new id in frameworks (pal-cli docs plugins/framework).
