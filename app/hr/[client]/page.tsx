import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CLIENTS, getClient } from "@/lib/clients";
import { HrDashboard } from "@/components/dashboard/hr-dashboard";

export const dynamicParams = false;

export function generateStaticParams() {
  return CLIENTS.map((c) => ({ client: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/hr/[client]">): Promise<Metadata> {
  const { client } = await params;
  const c = getClient(client);
  return { title: c ? `${c.name} · HR view` : "HR view" };
}

export default async function HrPage({ params }: PageProps<"/hr/[client]">) {
  const { client } = await params;
  const c = getClient(client);
  if (!c) notFound();
  return <HrDashboard slug={c.slug} name={c.name} />;
}
