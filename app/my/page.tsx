"use client";
import { MyBookings } from "@/components/customer/MyBookings";
import { CustomerShell } from "@/components/customer/Shell";

export default function MyPage() {
  return <CustomerShell>{(data) => <MyBookings data={data} />}</CustomerShell>;
}
