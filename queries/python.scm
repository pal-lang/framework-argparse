; argparse subcommands, as tree-sitter queries over Python (framework contract 2).
; Captures: @entry is the entry's node; @entry.kind and @entry.label carry its meaning.
; refine.js reads the name from a literal (or a loop over literals) and joins set_defaults(func=...).

; A subcommand: <subparsers>.add_parser("name", ...).
((call
   function: (attribute attribute: (identifier) @_method)
   arguments: (argument_list . (_) @entry.label)) @entry
 (#eq? @_method "add_parser")
 (#set! entry.kind "command"))
