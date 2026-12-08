/**
 * What the queries cannot say: a subcommand's name from a string literal, or from a loop over literals
 * (`for name in ("a", "b"): sub.add_parser(name)`), and its handler from `set_defaults(func=handler)` on the
 * parser that `add_parser` returned (assigned to a name, or chained). Everything is read from literals, as the Python
 * plugin reads them (`project.stringValue`); a name built at run time is `<dynamic>`. An entry's name is the
 * subcommand's: what a user types to run it. A subcommand with no `func` is handled by the code that reads the parsed
 * arguments, so the entry is on the function that declares it.
 */

/**
 * The string literals a loop walks, as written: a tuple, list or set of strings, or a dict's keys (`.items()`,
 * `.keys()`); none for anything else (a name, a call).
 */
export function loopLiterals(project, file, values) {
  const text = values.text.trim().replace(/\.(items|keys)\(\s*\)$/, "");
  if (!/^[([{]/.test(text)) return [];
  const strings = project.matches(file, STRINGS).map((match) => match.string[0]).filter((node) => within(values.range, node.range));
  // A dict's keys: the strings written before a `:` of the dict.
  const keys = project.matches(file, KEYS).map((match) => match.key[0]).filter((node) => within(values.range, node.range));
  return text.startsWith("{") && keys.length ? keys : strings;
}

const STRINGS = String.raw`
(string) @string
`;

const KEYS = String.raw`
(pair key: (string) @key)
`;

const ASSIGNED = String.raw`
((assignment
   left: (identifier) @name
   right: (call function: (attribute attribute: (identifier) @_method)) @call)
 (#eq? @_method "add_parser"))
`;

const DEFAULTS = String.raw`
((call
   function: (attribute object: (_) @object attribute: (identifier) @_method)
   arguments: (argument_list (keyword_argument name: (identifier) @_key value: (_) @func))) @call
 (#eq? @_method "set_defaults")
 (#eq? @_key "func"))
`;

const LOOPS = String.raw`
(for_statement left: [(identifier) @name (pattern_list . (identifier) @name) (tuple_pattern . (identifier) @name)] right: (_) @values body: (block) @body)
`;

const same = (a, b) => a.start.line === b.start.line && a.start.col === b.start.col && a.end.line === b.end.line && a.end.col === b.end.col;
const within = (outer, inner) => (outer.start.line < inner.start.line || (outer.start.line === inner.start.line && outer.start.col <= inner.start.col))
  && (outer.end.line > inner.end.line || (outer.end.line === inner.end.line && outer.end.col >= inner.end.col));
const before = (a, b) => a.line < b.line || (a.line === b.line && a.col < b.col);

export function refine(entries, project) {
  const byFile = new Map();
  for (const entry of entries) byFile.set(entry.file, [...byFile.get(entry.file) ?? [], entry]);
  const out = [];
  for (const [file, own] of byFile) {
    const assigned = project.matches(file, ASSIGNED).map((match) => ({ name: match.name[0].text, range: match.call[0].range }));
    const defaults = project.matches(file, DEFAULTS).map((match) => ({ object: match.object[0], func: match.func[0].text, range: match.call[0].range }));
    const loops = project.matches(file, LOOPS).map((match) => ({ name: match.name[0].text, values: match.values[0], body: match.body[0].range }));
    for (const entry of own) {
      // The handler: set_defaults chained on this call, or on the name it is assigned to, before that name is assigned again.
      const name = assigned.find((one) => same(one.range, entry.range))?.name;
      const next = name ? assigned.filter((one) => one.name === name && before(entry.range.start, one.range.start)).sort((a, b) => a.range.start.line - b.range.start.line)[0] : undefined;
      const handler = defaults.find((one) => same(one.object.range, entry.range))?.func
        ?? (name ? defaults.find((one) => one.object.text === name && before(entry.range.end, one.range.start) && (!next || before(one.range.start, next.range.start)))?.func : undefined)
        ?? null;
      const value = project.stringValue(file, entry.label);
      if (value !== null) { out.push({ ...entry, label: value, name: value, handler }); continue; }
      // A name from a loop over literals: one subcommand per value.
      const loop = loops.filter((one) => one.name === entry.label.trim() && within(one.body, entry.range)).sort((a, b) => b.body.start.line - a.body.start.line)[0];
      const values = loop ? loopLiterals(project, file, loop.values).map((node) => project.stringValue(file, node.text)).filter((one) => one !== null) : [];
      if (values.length) for (const one of values) out.push({ ...entry, label: one, name: one, handler });
      else out.push({ ...entry, label: "<dynamic>", handler });
    }
  }
  return out;
}
