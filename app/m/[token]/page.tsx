"use client";
import { use } from "react";
import { ManageBooking } from "@/components/customer/ManageBooking";
import { CustomerShell } from "@/components/customer/Shell";

export default function ManagePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { token } = use(params);
  const isNew = !!use(searchParams).new;
  return <CustomerShell>{(data) => <ManageBooking token={encodeURIComponent(token)} data={data} isNew={isNew} />}</CustomerShell>;
}
