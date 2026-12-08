import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { buildMapping, entryPoints, loadWorkspace } from "@pal-lang/cli";
import plugin from "../index.js";

const CLI = [
  "import argparse",
  "",
  "",
  "def add(args):",
  "    return 1",
  "",
  "",
  "def remove(args):",
  "    return 2",
  "",
  "",
  "def main():",
  "    parser = argparse.ArgumentParser()",
  "    sub = parser.add_subparsers(dest=\"action\")",
  "    adding = sub.add_parser(\"add\", help=\"Add one\")",
  "    adding.add_argument(\"name\")",
  "    adding.set_defaults(func=add)",
  "    sub.add_parser(\"remove\").set_defaults(func=remove)",
  "    for name in (\"start\", \"stop\"):",
  "        sub.add_parser(name)",
  "    for name, text in {\"status\": \"Show it\"}.items():",
  "        sub.add_parser(name, help=text)",
  "    args = parser.parse_args()",
  "    return args.func(args)",
  "",
  "",
  "if __name__ == \"__main__\":",
  "    main()",
  "",
].join("\n");

async function project(t, files) {
  const root = mkdtempSync(join(tmpdir(), "pal-argparse-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    if (path.endsWith("/")) { mkdirSync(join(root, path), { recursive: true }); continue; }
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return entryPoints(buildMapping(await loadWorkspace(root)));
}

const FILES = {
  "pal.toml": '[[sources]]\nalias = "cli"\npal = "pal"\npath = "tool"\nlanguages = ["python"]\nframeworks = ["argparse"]\n',
  "pal/": "",
  "tool/__init__.py": "",
  "tool/cli.py": CLI,
};

test("subcommands are command entries with their set_defaults handlers; names from loops over literals; the rest on the declaring function", async (t) => {
  const { entries, warnings } = await project(t, FILES);
  assert.deepEqual(warnings, []);
  assert.deepEqual(entries.map((entry) => [entry.kind, entry.label, entry.handler?.id ?? null]), [
    ["command", "add", "add"],
    ["command", "remove", "remove"],
    ["command", "start", "main"],
    ["command", "stop", "main"],
    ["command", "status", "main"],
  ]);
});

test("a name built at run time is <dynamic>", async (t) => {
  const { entries } = await project(t, { ...FILES, "tool/cli.py": "import argparse\n\n\ndef main(names):\n    sub = argparse.ArgumentParser().add_subparsers()\n    for name in names:\n        sub.add_parser(name)\n" });
  assert.deepEqual(entries.map((entry) => entry.label), ["<dynamic>"]);
});

test("each subcommand is named as a user types it (the framework's name of the entry); a name built at run time has none", async (t) => {
  const { entries } = await project(t, FILES);
  assert.deepEqual(entries.map((entry) => entry.name), ["add", "remove", "start", "stop", "status"]);
  const dynamic = await project(t, { ...FILES, "tool/cli.py": "import argparse\n\n\ndef main(names):\n    sub = argparse.ArgumentParser().add_subparsers()\n    for name in names:\n        sub.add_parser(name)\n" });
  assert.deepEqual(dynamic.entries.map((entry) => entry.name), [undefined]);
  // A command-line program serves no HTTP: no entry has an http part.
  assert.ok(entries.every((entry) => entry.http === undefined));
});

test("detectUse: a source with a Python file that imports argparse", () => {
  const files = (texts) => ({ find: () => Object.keys(texts), read: (path) => texts[path] ?? null });
  assert.equal(plugin.detectUse(files({ "src/cli.py": "import argparse\n" }), "src"), true);
  assert.equal(plugin.detectUse(files({ "src/app.py": "import json\n" }), "src"), false);
});
