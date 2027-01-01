export type Domain = "eu" | "noneu";

export interface PhoneInfo {
  e164Format?: string;
  nationalFormat?: string;
  countryCode?: string;
  dialingCode?: string;
  carrier?: string;
  numberType?: string;
  spamScore?: string;
  spamType?: string;
  [key: string]: unknown;
}

export interface AddressInfo {
  city?: string;
  area?: string;
  countryCode?: string;
  timeZone?: string;
  [key: string]: unknown;
}

export interface InternetAddress {
  service?: string;
  caption?: string;
  type?: string;
  [key: string]: unknown;
}

export interface Contact {
  id?: string;
  name?: string;
  altName?: string;
  image?: string;
  about?: string;
  companyName?: string;
  jobTitle?: string;
  score?: number;
  isFraud?: boolean;
  phones?: PhoneInfo[];
  addresses?: AddressInfo[];
  internetAddresses?: InternetAddress[];
  tags?: string[];
  [key: string]: unknown;
}

export interface SearchResult {
  data: Contact[];
  raw?: unknown;
}

export interface ClientOptions {
  installationId?: string;
  token?: string;
  countryCode?: string;
  domain?: Domain;
  timeoutMs?: number;
  retries?: number;
  cacheTtlMs?: number;
  fetch?: typeof fetch;
  userAgent?: string;
}

export interface LoginStart {
  requestId?: string;
  domain?: Domain;
  phoneNumber: string;
  [key: string]: unknown;
}

export interface LoginResult {
  installationId?: string;
  [key: string]: unknown;
}
