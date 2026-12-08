"use client";
import { use } from "react";
import { Invoice } from "@/components/common/Invoice";
import { Loading } from "@/components/common/ui";
import { CustomerShell } from "@/components/customer/Shell";
import { useGet } from "@/redux/hooks";
import type { AppointmentView, PublicData } from "@/types";

function View({ token, data }: { token: string; data: PublicData }) {
  const { data: a, error } = useGet<AppointmentView>(`manage/${token}`);
  return a ? <Invoice a={a} business={data.business} /> : <Loading error={error} />;
}

export default function InvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  return <CustomerShell>{(data) => <View token={encodeURIComponent(token)} data={data} />}</CustomerShell>;
}
