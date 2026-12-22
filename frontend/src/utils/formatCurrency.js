const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

export function formatCurrency(amountPaise) {
  const amount = Number(amountPaise)

  if (!Number.isSafeInteger(amount)) {
    return '—'
  }

  return currencyFormatter.format(amount / 100)
}