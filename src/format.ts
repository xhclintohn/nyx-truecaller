import type { Contact, SearchResult } from "./types.js";

export class Format {
  constructor(public result: SearchResult) {}
  get data(): Contact[] {
    return this.result.data;
  }
  first(): Contact | undefined {
    return this.result.data[0];
  }
  getName(): string | undefined {
    return this.first()?.name;
  }
  getEmail(): string | undefined {
    return this.first()?.internetAddresses?.find((item) => item.caption?.includes("@"))?.caption;
  }
  getCity(): string | undefined {
    return this.first()?.addresses?.[0]?.city;
  }
  json(space = 2): string {
    return JSON.stringify(this.result, null, space);
  }
  text(): string {
    return this.result.data.map((contact) => {
      const lines = [contact.name || "Unknown"];
      const phone = contact.phones?.[0];
      if (phone?.e164Format) lines.push(`Phone: ${phone.e164Format}`);
      if (phone?.carrier) lines.push(`Carrier: ${phone.carrier}`);
      const address = contact.addresses?.[0];
      if (address?.city) lines.push(`City: ${address.city}`);
      const email = contact.internetAddresses?.find((item) => item.caption?.includes("@"))?.caption;
      if (email) lines.push(`Email: ${email}`);
      if (contact.companyName) lines.push(`Company: ${contact.companyName}`);
      return lines.join("\n");
    }).join("\n\n") || "No result";
  }
  yaml(): string {
    return this.result.data.map((contact) =>
      Object.entries(contact)
        .filter(([, value]) => value !== undefined && (!Array.isArray(value) || value.length))
        .map(([key, value]) => `${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`)
        .join("\n"),
    ).join("\n---\n");
  }
  xml(): string {
    const escape = (value: unknown) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const items = this.result.data.map((contact) =>
      `<contact>${Object.entries(contact).filter(([, v]) => typeof v !== "object").map(([k, v]) => `<${k}>${escape(v)}</${k}>`).join("")}</contact>`,
    ).join("");
    return `<?xml version="1.0" encoding="UTF-8"?><result>${items}</result>`;
  }
}
