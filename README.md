# nyx-truecaller 📞

Simple TypeScript client and CLI for Truecaller phone number lookup.

Search a number, get the name, carrier, city and email when available. No heavy setup, no runtime dependencies.

## Install

```bash
npm install nyx-truecaller
```

For the CLI:

```bash
npm install -g nyx-truecaller
```

## Quick start

```bash
nyx-truecaller login
nyx-truecaller search +254712345678
```

<details>
<summary>Login notes</summary>

Recent Truecaller versions may block OTP login from Node.js with Play Integrity checks. If OTP fails, import an existing installation ID from your own Truecaller account:

```bash
nyx-truecaller login --import
```

Your ID is saved locally at `~/.config/nyx-truecaller/authkey.json` with private file permissions. Never share it.

</details>

## Library

```ts
import { createClient } from "nyx-truecaller";

const client = createClient({
  installationId: process.env.TRUECALLER_INSTALLATION_ID,
  countryCode: "KE",
});

const result = await client.search("0712345678");
console.log(result.getName());
console.log(result.text());
```

Local numbers work when you set a default country. International numbers work as they are.

## Bulk search

```ts
const result = await client.bulkSearch(
  ["+254712345678", "+919912345678"],
  "KE",
);
console.log(result.data);
```

Lists are cleaned, duplicates are removed, and requests are split into chunks of 30 with a small delay.

## CLI

```bash
nyx-truecaller search +254712345678 --json
nyx-truecaller search +254712345678 --name
nyx-truecaller bulk +254712345678,+919912345678
nyx-truecaller id
```

<details>
<summary>All options</summary>

- `login` - OTP login
- `login --import` - save an existing installation ID
- `search <number>` - search one number
- `bulk <numbers>` - comma separated bulk search
- `--country KE` - default country for local numbers
- `--json`, `--text`, `--yaml`, `--xml` - output format
- `--name`, `--email` - print one field
- `id --raw` - print only the saved ID

</details>

## Features

- Typed TypeScript API with ESM and CommonJS builds
- OTP login and installation ID import
- Single and bulk search
- Country code normalisation
- Cache, retry and timeout built in
- JSON, text, YAML and XML output
- Zero runtime dependencies
- CLI and library in one package

## Limits

- Bulk search sends 30 numbers per request
- Truecaller can rate limit heavy use
- Results depend on what Truecaller has for that number
- This is not an official Truecaller product

Use it only with your own account and follow Truecaller terms.

## Credits

Inspired by [truecallerjs](https://github.com/sumithemmadi/truecallerjs) by Sumith Emmadi. Thank you for the original work and API research.

Built by [xhclinton](https://github.com/xhclintohn) - Nyx Tech.

## License

MIT. See [LICENSE](LICENSE).
