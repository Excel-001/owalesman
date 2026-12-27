import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout";
import { payOptions } from "@/lib/pay";
import { deliveryFee } from "@/lib/store";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Checkout() {
  const [options, feeNg, feeIntl] = await Promise.all([payOptions(), deliveryFee("Nigeria"), deliveryFee("Other")]);
  return <div className="wrap"><h1 className="plain-title">Checkout</h1><CheckoutForm options={options} feeNg={feeNg} feeIntl={feeIntl} /></div>;
}
