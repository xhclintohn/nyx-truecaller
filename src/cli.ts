#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { TruecallerClient } from "./client.js";
import { loadInstallationId, saveInstallationId } from "./storage.js";

const args = process.argv.slice(2);
const valueAfter = (flag: string) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

async function ask(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(question);
  rl.close();
  return answer.trim();
}

function help(): void {
  console.log(`nyx-truecaller

Usage:
  nyx-truecaller login
  nyx-truecaller login --import
  nyx-truecaller search +2547XXXXXXXX [--country KE] [--json|--text|--yaml|--xml|--name|--email]
  nyx-truecaller bulk +2547XXXXXXXX,+919912345678 [--country KE] [--json]
  nyx-truecaller id [--raw]
  nyx-truecaller --help
  nyx-truecaller --version`);
}

async function main(): Promise<void> {
  if (!args.length || args.includes("--help") || args.includes("-h")) return help();
  if (args.includes("--version")) return console.log("1.0.0");
  const countryCode = valueAfter("--country") || "KE";
  if (args[0] === "login" && args.includes("--import")) {
    const id = (await ask("Enter your InstallationId: ")).replace(/^@/, "");
    console.log(`Saved to ${await saveInstallationId(id)}`);
    return;
  }
  if (args[0] === "login") {
    const phone = valueAfter("--phone") || await ask("Phone number with country code: ");
    const client = new TruecallerClient({ countryCode });
    const start = await client.login(phone);
    const otp = await ask("Enter the OTP: ");
    const result = await client.verifyOtp(phone, start, otp);
    if (!result.installationId) throw new Error("Login finished without an installation ID. Try importing an existing ID.");
    console.log(`Saved to ${await saveInstallationId(String(result.installationId))}`);
    return;
  }
  if (args[0] === "id" || args.includes("--installationid")) {
    const id = await loadInstallationId();
    console.log(args.includes("--raw") ? id || "" : id ? `InstallationId: ${id}` : "No saved InstallationId. Run nyx-truecaller login");
    return;
  }
  const installationId = valueAfter("--installation-id") || process.env.TRUECALLER_INSTALLATION_ID || await loadInstallationId();
  const client = new TruecallerClient({ installationId, countryCode });
  if (args[0] === "search" || args.includes("--search") || args.includes("-s")) {
    const number = args[0] === "search" ? args[1] : valueAfter("--search") || valueAfter("-s");
    if (!number) throw new Error("Give a phone number to search.");
    const result = await client.search(number, countryCode);
    if (args.includes("--json")) console.log(result.json());
    else if (args.includes("--yaml")) console.log(result.yaml());
    else if (args.includes("--xml")) console.log(result.xml());
    else if (args.includes("--name")) console.log(result.getName() || "");
    else if (args.includes("--email")) console.log(result.getEmail() || "");
    else console.log(result.text());
    return;
  }
  if (args[0] === "bulk" || args.includes("--bulksearch") || args.includes("--bs")) {
    const list = args[0] === "bulk" ? args[1] : valueAfter("--bulksearch") || valueAfter("--bs");
    if (!list) throw new Error("Give comma separated phone numbers.");
    const result = await client.bulkSearch(list.split(","), countryCode);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  help();
}

main().catch((error: Error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
