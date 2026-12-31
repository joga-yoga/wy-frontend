import { CreditCard, Receipt } from "lucide-react";

import { getCurrencySymbol } from "@/lib/currency";
import { offerFacts } from "@/lib/offerFacts";

import type { EventDetail } from "../types";

const paymentMethods = new Map([
  ["online", "online"],
  ["cash", "gotówką"],
  ["cash_on_site", "gotówką na miejscu"],
  ["bank_transfer", "przelewem"],
]);
const alternatives = new Intl.ListFormat("pl-PL", { type: "disjunction" });

// The summary and the target must agree, even when only a deposit was provided.
export function paymentDetails(event: EventDetail) {
  const terms = event.payment_terms?.trim();
  const methods = new Set<string>();
  for (const key of event.balance_payment_methods ?? []) {
    const label = paymentMethods.get(key.trim());
    if (label) methods.add(label);
  }
  return terms || methods.size ? { terms, methods: alternatives.format(methods) } : null;
}

function PaymentRow({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <dt>{label}</dt>
      <dd className="text-item-title">{amount}</dd>
    </div>
  );
}

function mentionsDeposit(text: string | null | undefined, amount: number, currency: string) {
  if (!text) return false;
  // Only money in a deposit sentence counts, not a deadline or percentage.
  return text.split(/(?:[.!?]\s+|\n)/).some((sentence) => {
    if (!/zadatek|zadatk|zaliczk/iu.test(sentence)) return false;
    const amounts = sentence.matchAll(
      /(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)\s*(\p{Sc}|\p{L}+)/gu,
    );
    for (const [, value, unit] of amounts) {
      if (unit.toLowerCase() !== currency.toLowerCase() && getCurrencySymbol(unit) !== currency)
        continue;
      if (Number(value.replace(/\s/g, "").replace(",", ".")) === amount) return true;
    }
    return false;
  });
}

function paymentCopy(event: EventDetail, depositInText: boolean) {
  const details = paymentDetails(event);
  const amount = event.deposit_amount && event.deposit_amount > 0 ? event.deposit_amount : null;
  const deposit = depositInText ? null : amount;
  const currency = getCurrencySymbol(event.currency);
  const addDepositText =
    depositInText &&
    amount != null &&
    ![details?.terms, event.description, event.important_info].some((text) =>
      mentionsDeposit(text, amount, currency),
    );
  const terms = addDepositText
    ? [`Zadatek wynosi ${amount.toLocaleString("pl-PL")} ${currency}.`, details?.terms]
        .filter(Boolean)
        .join(" ")
    : details?.terms;
  const methods = details?.methods
    ? `${amount ? "Pozostałą kwotę wpłacisz" : "Zapłacisz"} ${details.methods}.`
    : undefined;
  return { deposit, terms, methods, hasDetails: !!details };
}

export function workshopPaymentText(event: EventDetail) {
  const { terms, methods } = paymentCopy(event, true);
  return [terms, methods]
    .filter((text) => text && !event.important_info?.includes(text))
    .join(" ")
    .replace(/(\d) (?=zł|PLN|EUR|USD|GBP|€|£|[$])/gi, "$1\u00a0");
}

export function OfferPayment({
  event,
  depositInText = false,
}: {
  event: EventDetail;
  depositInText?: boolean;
}) {
  const { deposit, terms, methods, hasDetails } = paymentCopy(event, depositInText);
  if (!terms && !methods) return null;

  const { price, details: priceExplanation } = offerFacts(event);
  const currency = getCurrencySymbol(event.currency);
  const money = (value: number) => `${value.toLocaleString("pl-PL")} ${currency}`;
  // A minimum or a time-dependent price may not be the participant's actual total.
  const balance =
    !priceExplanation && price != null && deposit != null && price >= deposit
      ? (Math.round(price * 100) - Math.round(deposit * 100)) / 100
      : null;

  return (
    <section
      id="payment"
      aria-labelledby="payment-title"
      className="mt-6 scroll-mt-[92px] border-t pt-6 text-reading text-offer-ink md:mt-8 md:pt-8 md:text-offer-body lg:scroll-mt-[124px]"
    >
      <h2 className="mb-4 text-section-title" id="payment-title">
        Płatność
      </h2>
      <div className="divide-y divide-gray-100 rounded-[22px] border border-gray-100">
        {hasDetails && (price != null || deposit != null) && (
          <dl className="space-y-3 p-5">
            {price != null && (
              <PaymentRow
                label={priceExplanation ? "Cena" : "Cena całkowita"}
                amount={money(price)}
              />
            )}
            {deposit != null && <PaymentRow label="Zadatek" amount={money(deposit)} />}
            {balance != null && <PaymentRow label="Pozostała kwota" amount={money(balance)} />}
          </dl>
        )}
        <div className="space-y-3 p-5">
          {methods && (
            <p className="flex items-start gap-2">
              <Receipt aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-gray-600" />
              <span>{methods}</span>
            </p>
          )}
          {terms && (
            <p className="flex items-start gap-2">
              <CreditCard aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-gray-600" />
              <span className="min-w-0 whitespace-pre-line">{terms}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
