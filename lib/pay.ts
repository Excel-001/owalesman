import "server-only";
import type { PayOption } from "@/components/checkout";
import { getSettings, hasBank } from "./settings";

/** Only the payment options that are actually set up. "Pay after confirmation" always works. */
export async function payOptions(): Promise<PayOption[]> {
  const options: PayOption[] = [];
  if (hasBank(await getSettings())) options.push({ id: "bank", label: "Bank transfer", text: "Account details appear after you order" });
  options.push({ id: "arrange", label: "Pay after confirmation", text: "We confirm the order and arrange payment with you on WhatsApp" });
  return options;
}
