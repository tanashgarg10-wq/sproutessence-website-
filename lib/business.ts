export const business = {
  name: "SproutEssence",
  registeredName: "SproutEssence®",
  founded: 2025,
  founder: "Bhawana Garg",
  phone: "8130377588",
  whatsappPhone: "918130377588",
  email: "sproutessence@gmail.com",
  instagram: "sproutessence",
  location: "Sector 150, Noida, Uttar Pradesh, India",
  shortLocation: "Sector 150, Noida",
  currency: "INR",
  currencySymbol: "₹",
} as const;

export const deliveryConfig = {
  mode: "confirmation_required" as const,
  charge: null as number | null,
  freeDeliveryThreshold: null as number | null,
  message: "Applicable delivery charges will be confirmed before fulfilment.",
};

export const navigation = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Mix Boxes", href: "/mix-boxes" },
  { label: "Grow at Home", href: "/grow-at-home" },
  { label: "Benefits", href: "/benefits" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: business.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function whatsappUrl(message: string) {
  return `https://wa.me/${business.whatsappPhone}?text=${encodeURIComponent(message)}`;
}
