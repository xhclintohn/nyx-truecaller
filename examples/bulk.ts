import { createClient } from "nyx-truecaller";

const client = createClient({ installationId: process.env.TRUECALLER_INSTALLATION_ID });
const result = await client.bulkSearch(["+254712345678", "+919912345678"], "KE");
console.log(JSON.stringify(result, null, 2));
