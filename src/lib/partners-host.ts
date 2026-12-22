/**
 * Отдельный адрес партнёрского раздела (partners.chimgandarbaza.uz). На нём
 * nginx отдаёт /ru/ и /ru/detail вместо /ru/partners и /ru/partners/detail.
 */
export function isPartnersHost(host: string | null | undefined): boolean {
  return /^partners\./.test(host ?? "");
}
