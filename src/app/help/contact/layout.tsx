import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Oorvi Diamonds",
  description: "Get in touch with Oorvi Diamonds about an order, sizing or a custom piece.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
