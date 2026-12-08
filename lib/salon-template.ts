/** Pre-filled salon template: services, default rules and message texts. Money in paisa. */
export const DEFAULT_BUSINESS = {
  name: "Glow Beauty Salon",
  tagline: "",
  phone: "",
  email: "",
  address: "Dhaka, Bangladesh",
  logo: "",
  coverImage: "",
  timezone: "Asia/Dhaka",
  currencySymbol: "৳",
  taxPercent: 0,
  openMin: 600,
  closeMin: 1200,
  weeklyOffDays: [5],
  holidays: [] as { date: string; name: string }[],
  minNoticeMin: 120,
  windowDays: 60,
  slotStepMin: 15,
  holdMinutes: 10,
  bkashNumber: "",
  nagadNumber: "",
  adminAlertPhone: "",
  policyText: "Cancel at least 24 hours before your appointment for a full refund of your deposit.",
  taglineBn: "",
  policyTextBn: "অগ্রিম সম্পূর্ণ ফেরত পেতে অ্যাপয়েন্টমেন্টের অন্তত ২৪ ঘণ্টা আগে বাতিল করুন।",
};
export type Business = typeof DEFAULT_BUSINESS;

export const DEFAULT_TEMPLATES = {
  confirmation: {
    en: "Hi {name}, your {business} booking {code} is confirmed for {time}. Manage: {link}",
    bn: "প্রিয় {name}, {business}-এ আপনার বুকিং {code} নিশ্চিত হয়েছে। সময়: {time}। পরিবর্তন করতে: {link}",
  },
  pending: {
    en: "Hi {name}, booking {code} for {time} is pending until we receive your {deposit} deposit. Manage: {link}",
    bn: "প্রিয় {name}, {time}-এর বুকিং {code} {deposit} অগ্রিম পাওয়া পর্যন্ত অপেক্ষমাণ থাকবে। বিস্তারিত: {link}",
  },
  reminder24: {
    en: "Reminder: you have an appointment at {business} on {time}. Manage: {link}",
    bn: "স্মরণ করিয়ে দিচ্ছি: {time}-এ {business}-এ আপনার অ্যাপয়েন্টমেন্ট আছে। বিস্তারিত: {link}",
  },
  reminder2: {
    en: "See you soon! Your {business} appointment is at {time}.",
    bn: "শীঘ্রই দেখা হবে! {business}-এ আপনার অ্যাপয়েন্টমেন্ট {time}-এ।",
  },
  rescheduled: {
    en: "Your {business} booking {code} has moved to {time}. Manage: {link}",
    bn: "{business}-এ আপনার বুকিং {code} পরিবর্তন করে {time} করা হয়েছে। বিস্তারিত: {link}",
  },
  cancelled: {
    en: "Your {business} booking {code} for {time} was cancelled. Refund: {refund}.",
    bn: "{time}-এর বুকিং {code} বাতিল করা হয়েছে। ফেরত: {refund}।",
  },
  adminNew: {
    en: "New booking {code}: {name} ({phone}) on {time}.",
    bn: "নতুন বুকিং {code}: {name} ({phone}), {time}।",
  },
};
export type Templates = typeof DEFAULT_TEMPLATES;

const rule = { cancelWindowHours: 24, refundLate: false, rescheduleEnabled: true, rescheduleLimit: 2, active: true };

export const TEMPLATE_CATEGORIES = [
  {
    name: "Hair",
    nameBn: "চুল",
    services: [
      { name: "Haircut & Styling", nameBn: "হেয়ারকাট ও স্টাইলিং", durationMin: 45, bufferMin: 10, price: 80000, deposit: 0 },
      { name: "Hair Color (full)", nameBn: "হেয়ার কালার (সম্পূর্ণ)", durationMin: 120, bufferMin: 15, price: 350000, deposit: 100000 },
      { name: "Hair Spa", nameBn: "হেয়ার স্পা", durationMin: 60, bufferMin: 10, price: 150000, deposit: 0 },
    ],
  },
  {
    name: "Skin",
    nameBn: "ত্বক",
    services: [
      { name: "Classic Facial", nameBn: "ক্লাসিক ফেসিয়াল", durationMin: 60, bufferMin: 10, price: 120000, deposit: 0 },
      { name: "Gold Facial", nameBn: "গোল্ড ফেসিয়াল", durationMin: 75, bufferMin: 15, price: 250000, deposit: 50000 },
      { name: "Threading", nameBn: "থ্রেডিং", durationMin: 15, bufferMin: 0, price: 15000, deposit: 0 },
    ],
  },
  {
    name: "Nails & Body",
    nameBn: "নখ ও বডি",
    services: [
      { name: "Manicure", nameBn: "ম্যানিকিউর", durationMin: 40, bufferMin: 5, price: 70000, deposit: 0 },
      { name: "Pedicure", nameBn: "পেডিকিউর", durationMin: 50, bufferMin: 5, price: 90000, deposit: 0 },
      { name: "Full-hand Waxing", nameBn: "ফুল হ্যান্ড ওয়াক্সিং", durationMin: 30, bufferMin: 5, price: 60000, deposit: 0 },
    ],
  },
].map((c) => ({ ...c, services: c.services.map((s) => ({ ...rule, ...s, description: "" })) }));

export const TEMPLATE_STYLISTS = ["Nusrat", "Farhana", "Tania"];
