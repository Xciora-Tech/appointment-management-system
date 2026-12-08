"use client";
import { BookingFlow } from "@/components/customer/BookingFlow";
import { CustomerShell } from "@/components/customer/Shell";

export default function Home() {
  return <CustomerShell wide>{(data) => <BookingFlow data={data} />}</CustomerShell>;
}
