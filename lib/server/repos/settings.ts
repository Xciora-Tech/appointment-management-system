import "server-only";
import { collections } from "@/lib/server/mongodb";
import { DEFAULT_BUSINESS, DEFAULT_TEMPLATES, type Business, type Templates } from "@/lib/salon-template";
import { decrypt, encrypt } from "@/lib/server/crypto";
import type { ProviderConfig, SettingDoc } from "@/lib/server/db-types";

export async function getBusiness(): Promise<Business> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "business" });
  return { ...DEFAULT_BUSINESS, ...(doc?.value as Partial<Business> | undefined) };
}

export async function getTemplates(): Promise<Templates> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "templates" });
  return { ...DEFAULT_TEMPLATES, ...(doc?.value as Partial<Templates> | undefined) };
}

export async function saveSetting(id: "business" | "templates", value: Business | Templates) {
  const { settings } = await collections();
  await settings.replaceOne({ _id: id }, { _id: id, value } as SettingDoc, { upsert: true });
}

const EMPTY: ProviderConfig = {
  whatsapp: { enabled: false, phoneNumberId: "", token: "", otpTemplate: "" },
  sms: { enabled: false, url: "", apiKey: "", senderId: "" },
};

/** Secrets are encrypted at rest. */
export async function getProviders(): Promise<ProviderConfig> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "providers" });
  const v = structuredClone((doc?.value as unknown as ProviderConfig | undefined) ?? EMPTY);
  if (v.whatsapp.token) v.whatsapp.token = decrypt(v.whatsapp.token);
  if (v.sms.apiKey) v.sms.apiKey = decrypt(v.sms.apiKey);
  return v;
}

export async function saveProviders(v: ProviderConfig) {
  const { settings } = await collections();
  const value = structuredClone(v);
  if (value.whatsapp.token) value.whatsapp.token = encrypt(value.whatsapp.token);
  if (value.sms.apiKey) value.sms.apiKey = encrypt(value.sms.apiKey);
  await settings.updateOne({ _id: "providers" }, { $set: { value: value as never } }, { upsert: true });
}
