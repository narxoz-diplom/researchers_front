export function formatPriceCents(priceCents: number, language = 'kk'): string {
  if (priceCents === 0) {
    return language === 'kk' ? 'Тегін' : 'Бесплатно'
  }
  const locale = language === 'kk' ? 'kk-KZ' : 'ru-RU'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'KZT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(priceCents / 100)
}
