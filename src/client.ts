import { randomBytes } from "node:crypto";
import { TtlCache } from "./cache.js";
import { Format } from "./format.js";
import { request } from "./http.js";
import { domainForCountry, normalizePhone } from "./phone.js";
import { decodeContacts } from "./protobuf.js";
import type { ClientOptions, Contact, Domain, LoginResult, LoginStart, SearchResult } from "./types.js";

const APP_VERSION = "26.49.9";
const CLIENT_SECRET = "lvc22mp3l1sfv6ujg83rd17btt";

export class TruecallerClient {
  private cache: TtlCache<SearchResult>;
  constructor(private options: ClientOptions = {}) {
    this.cache = new TtlCache(options.cacheTtlMs ?? 300000);
  }

  private domain(countryCode?: string): Domain {
    return this.options.domain || domainForCountry(countryCode || this.options.countryCode || "KE");
  }

  private headers(auth = true): Record<string, string> {
    const headers: Record<string, string> = {
      "content-type": "application/json; charset=UTF-8",
      "accept-encoding": "gzip",
      "user-agent": this.options.userAgent || `Truecaller/${APP_VERSION} (Android;10)`,
      clientSecret: CLIENT_SECRET,
    };
    const token = this.options.token || this.options.installationId;
    if (auth && token) headers.authorization = `Bearer ${token.replace(/^@/, "")}`;
    return headers;
  }

  private http() {
    return {
      timeoutMs: this.options.timeoutMs ?? 15000,
      retries: this.options.retries ?? 2,
      fetchFn: this.options.fetch || fetch,
    };
  }

  async login(phoneNumber: string): Promise<LoginStart> {
    const phone = normalizePhone(phoneNumber, this.options.countryCode);
    const domain = this.domain(phone.countryCode);
    const body = {
      phoneNumber: phone.significant,
      countryCode: phone.countryCode,
      dialingCode: Number(phone.dialingCode),
      sequenceNo: 1,
      changeNumber: false,
      region: domain === "eu" ? "REGION_1" : "REGION_2",
      installationDetails: {
        language: "en",
        device: {
          deviceId: randomBytes(8).toString("hex"),
          osName: "Android",
          osVersion: "10",
          manufacturer: "Google",
          model: "Pixel",
          language: "en",
          mobileServices: ["GMS"],
        },
        app: { majorVersion: 26, minorVersion: 49, buildVersion: 9, store: "GOOGLE_PLAY", updatedStore: "GOOGLE_PLAY" },
        storeVersion: { majorVersion: 26, minorVersion: 49, buildVersion: 9 },
      },
    };
    const response = await request(`https://account-${domain}.truecaller.com/v3/sendOnboardingOtp`, {
      method: "POST",
      headers: this.headers(false),
      body: JSON.stringify(body),
    }, this.http());
    const data = await response.json() as Record<string, unknown>;
    return { ...data, domain, phoneNumber: phone.e164 };
  }

  async verifyOtp(phoneNumber: string, start: LoginStart, otp: string): Promise<LoginResult> {
    const phone = normalizePhone(phoneNumber, this.options.countryCode);
    const domain = start.domain || this.domain(phone.countryCode);
    const response = await request(`https://account-${domain}.truecaller.com/v1/verifyOnboardingOtp`, {
      method: "POST",
      headers: this.headers(false),
      body: JSON.stringify({
        requestId: start.requestId,
        phoneNumber: phone.significant,
        countryCode: phone.countryCode,
        dialingCode: Number(phone.dialingCode),
        token: otp,
        verifiedSim: null,
        simSubscriptionIds: [],
      }),
    }, this.http());
    const data = await response.json() as LoginResult;
    if (data.installationId) this.options.installationId = String(data.installationId).replace(/^@/, "");
    return data;
  }

  private async lookup(path: string, query: string, countryCode: string, type: string): Promise<SearchResult> {
    if (!this.options.installationId && !this.options.token) {
      throw new Error("Missing installationId. Login first or import an existing installation ID.");
    }
    const cacheKey = `${path}:${query}:${countryCode}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    const domain = this.domain(countryCode);
    const url = new URL(`https://search5-${domain}.truecaller.com${path}`);
    url.searchParams.set("q", query);
    url.searchParams.set("countryCode", countryCode);
    url.searchParams.set("type", type);
    url.searchParams.set("encoding", "json");
    const response = await request(url.toString(), { headers: this.headers() }, this.http());
    const bytes = new Uint8Array(await response.arrayBuffer());
    let result: SearchResult;
    try {
      const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { data?: Contact[] };
      result = { data: Array.isArray(parsed.data) ? parsed.data : [], raw: parsed };
    } catch {
      result = { data: decodeContacts(bytes) };
    }
    this.cache.set(cacheKey, result);
    return result;
  }

  async search(number: string, countryCode = this.options.countryCode || "KE"): Promise<Format> {
    const phone = normalizePhone(number, countryCode);
    return new Format(await this.lookup("/v2/search", phone.e164, phone.countryCode, "2"));
  }

  async bulkSearch(numbers: string[], countryCode = this.options.countryCode || "KE", delayMs = 350): Promise<SearchResult> {
    const clean = [...new Set(numbers.map((number) => normalizePhone(number, countryCode)))];
    const data: Contact[] = [];
    for (let index = 0; index < clean.length; index += 30) {
      const chunk = clean.slice(index, index + 30);
      const result = await this.lookup("/v2/bulk", chunk.map((phone) => phone.e164).join(","), chunk[0].countryCode, "14");
      data.push(...result.data);
      if (index + 30 < clean.length && delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    return { data };
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export function createClient(options: ClientOptions = {}): TruecallerClient {
  return new TruecallerClient(options);
}
