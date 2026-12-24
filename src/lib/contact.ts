export const whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER ?? "").replace(/\D/g, "");

export const contactEmail = "sales@oorvidiamonds.com";

/** "917012345678" -> "+91 70123 45678" */
export const displayPhone = whatsappNumber.replace(/^(\d+)(\d{5})(\d{5})$/, "+$1 $2 $3");
