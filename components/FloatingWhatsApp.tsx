import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/business";

export function FloatingWhatsApp() {
  return <a className="floating-whatsapp" href={whatsappUrl("Hi SproutEssence, I have a question about your microgreens.")} target="_blank" rel="noreferrer" aria-label="Chat with SproutEssence on WhatsApp"><MessageCircle size={22} /><span>WhatsApp</span></a>;
}
