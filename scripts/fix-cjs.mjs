import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = new URL("../dist/cjs/", import.meta.url).pathname;
for (const name of await readdir(dir)) {
  if (!name.endsWith(".js")) continue;
  const path = join(dir, name);
  const code = await readFile(path, "utf8");
  await writeFile(path, code.replaceAll(".js\")", ".cjs\")"));
  await rename(path, path.replace(/\.js$/, ".cjs"));
}
