import { mkdir, readFile, writeFile, chmod } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export function defaultAuthPath(): string {
  return join(homedir(), ".config", "nyx-truecaller", "authkey.json");
}

export async function saveInstallationId(installationId: string, path = defaultAuthPath()): Promise<string> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify({ installationId }, null, 2), "utf8");
  await chmod(path, 0o600).catch(() => undefined);
  return path;
}

export async function loadInstallationId(path = defaultAuthPath()): Promise<string | undefined> {
  try {
    const data = JSON.parse(await readFile(path, "utf8")) as { installationId?: string };
    return data.installationId?.replace(/^@/, "");
  } catch {
    return undefined;
  }
}
