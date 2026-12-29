import { WHATSAPP_URL, batch } from "@/lib/site";

export function WhatsAppLink() {
  return (
    <a className="link" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
      WhatsApp: {batch.whatsapp}
    </a>
  );
}
