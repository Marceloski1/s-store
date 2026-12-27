export const STORE_NAME = "S-Store"

export const STORE_TAGLINE = "Cada paso es un gesto de cuidado y distinción"

export const STORE_INTRO = `Encuentra en ${STORE_NAME} calzado deportivo, elegante y de diario. Elige tu talla y coordina la entrega o la recogida en La Habana por WhatsApp.`

export const STORE_HOURS = "9:00 – 17:00"

export const STORE_ADDRESSES = [
  {
    kind: "current",
    label: "Dirección actual",
    value: "Colón 13415, entre Unión y Acacia, Cerro, Reparto Martí, La Habana",
  },
  {
    kind: "upcoming",
    label: "Próximamente",
    value: "Jesús María 307, entre Picota y Curazao, Habana Vieja",
  },
] as const

// TODO(store): revisar los contactos de WhatsApp y la información de sneakers que se ofrece
export const WHATSAPP_CONTACTS = [
  { label: "+53 5608 1252", href: "https://wa.me/5356081252" },
  { label: "+53 5371 9152", href: "https://wa.me/5353719152" },
] as const

export const PRIMARY_WHATSAPP = WHATSAPP_CONTACTS[0]

export const STORE_STYLES = [
  {
    slug: "deportivo",
    name: "Deportivo",
  },
  {
    slug: "elegante",
    name: "Elegante",
  },
  {
    slug: "diario",
    name: "Diario",
  },
] as const

export function whatsappLink(message: string): string {
  return `${PRIMARY_WHATSAPP.href}?text=${encodeURIComponent(message)}`
}
