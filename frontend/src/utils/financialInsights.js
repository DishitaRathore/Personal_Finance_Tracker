export function getPreviousMonth(year, month) {
  if (month === 1) {
    return {
      year: year - 1,
      month: 12
    }
  }

  return {
    year,
    month: month - 1
  }
}

export function calculatePercentageChange(current, previous) {
  if (previous === 0) {
    return null
  }

  return Number(
    (((current - previous) / previous) * 100).toFixed(2)
  )
}

export function generateFinancialInsights(
  currentAnalytics,
  previousAnalytics
) {
  if (!currentAnalytics || !previousAnalytics) {
    return null
  }

  const currentSummary = currentAnalytics.summary

  const previousSummary = previousAnalytics.summary

  if (
    currentSummary.transactionCount === 0 ||
    previousSummary.transactionCount === 0
  ) {
    return {
      insufficientData: true
    }
  }

  const currentExpenses = currentSummary.totalExpenses

  const previousExpenses = previousSummary.totalExpenses

  const expenseDifference =
    currentExpenses - previousExpenses

  const percentageChange = calculatePercentageChange(
    currentExpenses,
    previousExpenses
  )

  const savingsDifference =
    currentSummary.netSavings -
    previousSummary.netSavings

  const incomeDifference =
    currentSummary.totalIncome -
    previousSummary.totalIncome

  // Build a combined category map

  const categoryMap = new Map()

  for (const category of previousAnalytics.categoryBreakdown) {
    categoryMap.set(category.categoryId, {
      categoryId: category.categoryId,
      name: category.categoryName,
      previous: category.amount,
      current: 0
    })
  }

  for (const category of currentAnalytics.categoryBreakdown) {
    const existing = categoryMap.get(category.categoryId)

    if (existing) {
      existing.current = category.amount
    } else {
      categoryMap.set(category.categoryId, {
        categoryId: category.categoryId,
        name: category.categoryName,
        previous: 0,
        current: category.amount
      })
    }
  }

  const categoryChanges = Array.from(
    categoryMap.values()
  ).map(category => {

    const difference = category.current - category.previous

    return {
      ...category,

      difference,

      percentageChange: calculatePercentageChange(
        category.current,
        category.previous
      ),

      direction:
        difference > 0
          ? 'increase'
          : difference < 0
            ? 'decrease'
            : 'unchanged'
    }
  })

  // Sort categories by absolute contribution

  categoryChanges.sort(
    (a, b) =>
      Math.abs(b.difference) -
      Math.abs(a.difference)
  )

  const increasedCategories = categoryChanges.filter(
    category => category.difference > 0
  )

  const decreasedCategories = categoryChanges.filter(
    category => category.difference < 0
  )

  const largestIncrease = increasedCategories[0] ?? null

  const largestDecrease = decreasedCategories[0] ?? null

  const totalCategoryChange = categoryChanges.reduce(
    (sum, category) => sum + category.difference,
    0
  )

  return {
    insufficientData: false,

    currentExpenses,
    previousExpenses,

    expenseDifference,
    percentageChange,

    savingsDifference,
    incomeDifference,

    categoryChanges,

    largestIncrease,
    largestDecrease,

    isBalanced:
      totalCategoryChange === expenseDifference
  }
}