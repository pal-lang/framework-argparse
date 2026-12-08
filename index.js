/** The argparse framework plugin (framework contract 2, no `http`: a command-line program serves no requests): subcommands over Python, and a refine hook. */
import { readFileSync } from "node:fs";
import { refine } from "./refine.js";

const topic = readFileSync(new URL("./docs/argparse.md", import.meta.url), "utf8");

export default {
  queries: { python: new URL("./queries/python.scm", import.meta.url) },
  refine,
  /** A source with a Python file that imports argparse. */
  detectUse(files, source) {
    return files.find(source, [".py"]).some((path) => /^\s*(import\s+argparse\b|from\s+argparse\s+import\b)/m.test(files.read(path) ?? ""));
  },
  topic,
};
