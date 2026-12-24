import { contactEmail, displayPhone } from "@/lib/contact";

export const metadata = { title: "Store Locator — Oorvi Diamonds" };

export default function StoreLocatorPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12">
      <h1 className="font-heading text-3xl text-brand mb-6">Store Locator</h1>

      <div className="rounded-xl border border-beige bg-white p-6">
        <p className="text-sm font-medium text-brand mb-3">Oorvi Diamonds</p>
        <p className="text-sm text-ink/60">Open Mon-Sat, 10am-7pm IST</p>
        <p className="text-sm text-ink/60">{displayPhone}</p>
        <a href={`mailto:${contactEmail}`} className="text-sm text-ink/60 hover:text-brand hover:underline">{contactEmail}</a>
      </div>

      <p className="mt-6 text-sm text-ink/50">
        Currently shipping online, pan-India. Visit our <a href="/help/contact" className="text-gold underline hover:text-brand">Contact page</a> to ask about in-person appointments.
      </p>
    </div>
  );
}
