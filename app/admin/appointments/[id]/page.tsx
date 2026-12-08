"use client";
import { use } from "react";
import { AppointmentDetail } from "@/components/admin/AppointmentDetail";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <AppointmentDetail id={use(params).id} />;
}
