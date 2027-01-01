const DIALING: Record<string, string> = {
  KE: "254", TZ: "255", UG: "256", NG: "234", GH: "233", ZA: "27",
  IN: "91", US: "1", CA: "1", GB: "44", CD: "243", CM: "237",
  EG: "20", MA: "212", DZ: "213", ET: "251", RW: "250", ZM: "260",
  MZ: "258", AO: "244", CI: "225", SN: "221", PK: "92", BD: "880",
  ID: "62", PH: "63", BR: "55", MX: "52", DE: "49", FR: "33",
};

const REGIONS: Record<string, string> = Object.fromEntries(
  Object.entries(DIALING).map(([region, code]) => [code, region]),
);

export interface NormalizedPhone {
  e164: string;
  significant: string;
  dialingCode: string;
  countryCode: string;
}

export function normalizePhone(input: string, defaultCountry = "KE"): NormalizedPhone {
  const cleaned = String(input).trim().replace(/[\s().-]/g, "");
  const country = defaultCountry.toUpperCase();
  let digits = cleaned.replace(/^\+/, "").replace(/^00/, "");
  if (!/^\d{7,15}$/.test(digits)) throw new Error(`Invalid phone number: ${input}`);
  if (cleaned.startsWith("0")) {
    const dialing = DIALING[country];
    if (!dialing) throw new Error(`Unknown country code: ${country}`);
    digits = dialing + digits.slice(1);
  } else if (!cleaned.startsWith("+") && !cleaned.startsWith("00")) {
    const dialing = DIALING[country];
    if (dialing && !digits.startsWith(dialing)) digits = dialing + digits;
  }
  const dialingCode = Object.keys(REGIONS)
    .sort((a, b) => b.length - a.length)
    .find((code) => digits.startsWith(code)) || DIALING[country] || "";
  return {
    e164: `+${digits}`,
    significant: dialingCode ? digits.slice(dialingCode.length) : digits,
    dialingCode,
    countryCode: REGIONS[dialingCode] || country,
  };
}

export function domainForCountry(countryCode: string): "eu" | "noneu" {
  const eu = new Set(["DE", "FR", "GB", "ES", "IT", "NL", "BE", "SE", "NO", "DK", "FI", "PL", "AT", "CH", "IE", "PT", "GR", "CZ", "HU", "RO", "BG", "HR", "SK", "SI", "LT", "LV", "EE", "LU", "MT", "CY", "IS"]);
  return eu.has(countryCode.toUpperCase()) ? "eu" : "noneu";
}
