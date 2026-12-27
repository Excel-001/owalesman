import type { Metadata } from "next";
import Link from "next/link";
import { Faqs, PageHero } from "@/components/blocks";
import { all } from "@/lib/db";
import { ldJson } from "@/lib/seo";

export const metadata: Metadata = { title: "FAQs", description: "How ordering, sizes, measurements, payment and delivery work." };
export default async function FaqPage() {
  const items = await all<{ id: number; question: string; answer: string }>("SELECT * FROM faqs ORDER BY sort, id");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) })} />
      <PageHero title="Questions, answered" crumb="FAQs" />
      <div className="wrap" style={{ paddingTop: 14 }}><Faqs items={items} /><p className="more">Something else? <Link href="/contact" className="under">Contact us</Link></p></div>
    </>
  );
}
