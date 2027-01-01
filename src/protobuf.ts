import type { Contact } from "./types.js";

type Field = { number: number; wire: number; value: number | Uint8Array };

function readVarint(bytes: Uint8Array, state: { pos: number }): number {
  let result = 0;
  let shift = 0;
  while (state.pos < bytes.length) {
    const byte = bytes[state.pos++];
    result += (byte & 0x7f) * 2 ** shift;
    if (!(byte & 0x80)) return result;
    shift += 7;
    if (shift > 63) break;
  }
  return result;
}

function readFields(bytes: Uint8Array): Field[] {
  const fields: Field[] = [];
  const state = { pos: 0 };
  while (state.pos < bytes.length) {
    const key = readVarint(bytes, state);
    const number = Math.floor(key / 8);
    const wire = key % 8;
    if (!number) break;
    if (wire === 0) fields.push({ number, wire, value: readVarint(bytes, state) });
    else if (wire === 2) {
      const length = readVarint(bytes, state);
      fields.push({ number, wire, value: bytes.slice(state.pos, state.pos + length) });
      state.pos += length;
    } else if (wire === 1) {
      fields.push({ number, wire, value: bytes.slice(state.pos, state.pos + 8) });
      state.pos += 8;
    } else if (wire === 5) {
      fields.push({ number, wire, value: bytes.slice(state.pos, state.pos + 4) });
      state.pos += 4;
    } else break;
  }
  return fields;
}

const text = (value: number | Uint8Array) =>
  value instanceof Uint8Array ? new TextDecoder().decode(value) : String(value);

function nested(value: number | Uint8Array): Field[] {
  return value instanceof Uint8Array ? readFields(value) : [];
}

function contactFrom(bytes: Uint8Array): Contact {
  const contact: Contact = { phones: [], addresses: [], internetAddresses: [], tags: [] };
  const names: Record<number, string> = {
    1: "id", 2: "name", 3: "transliteratedName", 4: "altName", 7: "about",
    8: "image", 10: "jobTitle", 14: "companyName",
  };
  for (const field of readFields(bytes)) {
    if (names[field.number]) contact[names[field.number]] = text(field.value);
    else if (field.number === 11 && typeof field.value === "number") contact.score = field.value;
    else if (field.number === 15) {
      const phone: Record<string, unknown> = {};
      const keys: Record<number, string> = { 1: "id", 3: "e164Format", 4: "nationalFormat", 5: "countryCode", 6: "dialingCode", 8: "carrier" };
      for (const item of nested(field.value)) if (keys[item.number]) phone[keys[item.number]] = text(item.value);
      contact.phones?.push(phone);
    } else if (field.number === 16) {
      const address: Record<string, unknown> = {};
      const keys: Record<number, string> = { 4: "area", 5: "city", 6: "countryCode", 9: "timeZone" };
      for (const item of nested(field.value)) if (keys[item.number]) address[keys[item.number]] = text(item.value);
      contact.addresses?.push(address);
    } else if (field.number === 17) {
      const item: Record<string, unknown> = {};
      const keys: Record<number, string> = { 2: "service", 3: "caption" };
      for (const part of nested(field.value)) if (keys[part.number]) item[keys[part.number]] = text(part.value);
      contact.internetAddresses?.push(item);
    } else if (field.number === 20) contact.tags?.push(text(field.value));
  }
  return contact;
}

export function decodeContacts(bytes: Uint8Array): Contact[] {
  const contacts: Contact[] = [];
  const walk = (data: Uint8Array, depth: number) => {
    if (depth > 4) return;
    for (const field of readFields(data)) {
      if (!(field.value instanceof Uint8Array)) continue;
      const inner = readFields(field.value);
      const hasName = inner.some((item) => item.number === 2 && item.wire === 2);
      const hasPhone = inner.some((item) => item.number === 15 && item.wire === 2);
      if (hasName && hasPhone) contacts.push(contactFrom(field.value));
      else walk(field.value, depth + 1);
    }
  };
  walk(bytes, 0);
  return contacts;
}
