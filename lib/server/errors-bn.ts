import { reasonBn } from "@/lib/reason-bn";

/** Bangla versions of the API messages people can actually see. Unlisted ones stay in English. */
const BN: Record<string, string> = {
  "Sign in required": "অনুগ্রহ করে সাইন ইন করুন",
  "Your session expired. Please try again.": "সেশনের মেয়াদ শেষ। আবার চেষ্টা করুন।",
  "You've been signed out": "আপনাকে সাইন আউট করা হয়েছে",
  "Account unavailable": "অ্যাকাউন্টটি ব্যবহার করা যাচ্ছে না",
  "Something went wrong": "কিছু একটা সমস্যা হয়েছে",
  "Not found": "পাওয়া যায়নি",
  "Booking not found": "বুকিং পাওয়া যায়নি",
  "This link isn't valid": "লিংকটি সঠিক নয়",
  "Too many attempts. Please wait a bit and try again.": "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
  "CAPTCHA check failed. Please try again.": "যাচাই মেলেনি। আবার চেষ্টা করুন।",
  "Enter a valid Bangladeshi mobile number": "সঠিক বাংলাদেশি মোবাইল নম্বর দিন",
  "We couldn't send the code. Please try again shortly.": "কোড পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।",
  "That code is wrong or has expired": "কোডটি ভুল বা মেয়াদ শেষ",
  "That code was already used": "কোডটি আগেই ব্যবহার হয়েছে",
  "This account is not available. Please contact the salon.": "অ্যাকাউন্টটি বন্ধ আছে। সেলুনে যোগাযোগ করুন।",
  "Google sign-in could not be verified": "গুগল সাইন-ইন যাচাই করা যায়নি",
  "Enter your name": "আপনার নাম দিন",
  "Wrong email or password": "ইমেইল বা পাসওয়ার্ড ভুল",
  "That code is wrong or already used. Wait for the next one.": "কোডটি ভুল বা ব্যবহৃত। পরের কোডের জন্য অপেক্ষা করুন।",
  "That time was just taken. Please pick another.": "সময়টি এইমাত্র বুক হয়ে গেছে। অন্য সময় বাছুন।",
  "That time isn't available any more. Please pick another.": "সময়টি আর খালি নেই। অন্য সময় বাছুন।",
  "Your 10-minute hold expired. Please pick the time again.": "ধরে রাখার মেয়াদ শেষ। আবার সময় বাছুন।",
  "This hold was already used": "এই সময়টি আগেই ব্যবহার হয়েছে",
  "That stylist is no longer available": "স্টাইলিস্টকে আর পাওয়া যাচ্ছে না",
  "One of the services is no longer available": "একটি সার্ভিস আর পাওয়া যাচ্ছে না",
  "Pick between 1 and 10 services": "১ থেকে ১০টি সার্ভিস বাছুন",
  "This booking can no longer be cancelled": "বুকিংটি আর বাতিল করা যাবে না",
  "This appointment has already started": "অ্যাপয়েন্টমেন্ট শুরু হয়ে গেছে",
  "This booking can no longer be rescheduled": "বুকিংটির সময় আর বদলানো যাবে না",
  "The refund amount changed. Please review it again.": "ফেরতের পরিমাণ বদলেছে। আবার দেখে নিন।",
  "This booking was just changed by someone else. Refresh and try again.": "অন্য কেউ বুকিংটি বদলেছেন। রিফ্রেশ করে আবার চেষ্টা করুন।",
  "This booking is closed": "বুকিংটি বন্ধ হয়ে গেছে",
  "That's more than the balance due": "পরিমাণটি বাকি টাকার চেয়ে বেশি",
  "Enter the bKash/Nagad TrxID": "bKash/Nagad TrxID দিন",
  "A no-show can only be marked after the start time": "শুরুর সময়ের পরেই ‘আসেননি’ চিহ্নিত করা যায়",
  "You don't have permission to do that": "এই কাজের অনুমতি আপনার নেই",
  "There must always be at least one active Super-Admin": "অন্তত একজন সক্রিয় Super-Admin থাকতে হবে",
  "That email already has an account": "এই ইমেইলে আগেই অ্যাকাউন্ট আছে",
  "Cancel their upcoming appointments first": "আগে তাঁর আসন্ন অ্যাপয়েন্টমেন্ট বাতিল করুন",
  "Move or delete its services first": "আগে এর সার্ভিসগুলো সরান বা মুছুন",
  "Move its users to another role first": "আগে ব্যবহারকারীদের অন্য রোলে সরান",
  "The deposit can't exceed the price": "অগ্রিম মূল্যের বেশি হতে পারে না",
  "Choose a valid time range": "সঠিক সময়সীমা দিন",
};

export function localizeError(message: string, locale: string | undefined) {
  if (locale !== "bn") return message;
  return BN[message] ?? reasonBn(message) ?? message;
}
