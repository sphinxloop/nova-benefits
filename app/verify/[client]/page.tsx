import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CLIENTS, getClient } from "@/lib/clients";
import { VerifyFlow } from "@/components/verify/verify-flow";

export const dynamicParams = false;

export function generateStaticParams() {
  return CLIENTS.map((c) => ({ client: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/verify/[client]">): Promise<Metadata> {
  const { client } = await params;
  const c = getClient(client);
  return { title: c ? `Check your cover details · ${c.name}` : "Check your cover details" };
}

export default async function VerifyPage({ params }: PageProps<"/verify/[client]">) {
  const { client } = await params;
  const c = getClient(client);
  if (!c) notFound();
  return <VerifyFlow slug={c.slug} clientName={c.name} />;
}
