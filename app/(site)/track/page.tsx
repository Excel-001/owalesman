import type { Metadata } from "next";
import { PageHero } from "@/components/blocks";
import { ActionForm, Field, Submit } from "@/components/form";
import { trackOrder } from "@/lib/actions";

export const metadata: Metadata = { title: "Track your order" };
export default function Track() {
  return (
    <>
      <PageHero title="Track your order" text="See where your order is and its payment details." />
      <div className="wrap" style={{ paddingTop: 24 }}>
        <ActionForm action={trackOrder} className="stack narrow">
          <Field name="ref" label="Order number" placeholder="OW-XXXXXXX" autoComplete="off" />
          <Field name="email" label="Email used for the order" type="email" autoComplete="email" />
          <Submit busy="Looking…">Find my order</Submit>
        </ActionForm>
      </div>
    </>
  );
}
