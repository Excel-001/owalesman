import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero, Prose } from "@/components/blocks";
import { getSettings } from "@/lib/settings";

const TITLES: Record<string, string> = { shipping: "Shipping", returns: "Returns and adjustments", privacy: "Privacy", terms: "Terms" };
type Props = { params: Promise<{ policy: string }> };
const find = async (params: Props["params"]) => {
  const { policy } = await params;
  return Object.hasOwn(TITLES, policy) ? { key: policy, title: TITLES[policy] } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find(params))?.title };
}

export default async function Policy({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return <><PageHero title={page.title} /><div className="wrap"><Prose text={(await getSettings())[`policy_${page.key}`]} /></div></>;
}
