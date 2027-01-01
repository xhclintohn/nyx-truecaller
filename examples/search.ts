import { createClient } from "nyx-truecaller";

const client = createClient({
  installationId: process.env.TRUECALLER_INSTALLATION_ID,
  countryCode: "KE",
});

const result = await client.search("0712345678");
console.log(result.getName());
console.log(result.text());
