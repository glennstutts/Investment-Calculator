// forecastUtils.js

export function runProjection(inputs) {
  const {
    currentAge,
    retirementAge,
    projectedDeathAge,
    currentSavings,
    monthlyContribution,
    growthRate,
    inflationRate,
    drawdownAmount,
    drawdownType,
    includeSocialSecurity,
    socialSecurityIncome,
    showInflationAdjusted,
    effectiveTaxRate
  } = inputs

  const totalYears = projectedDeathAge - currentAge
  const accumulationYears = retirementAge - currentAge
  const inflationFactor = 1 + (inflationRate / 100)
  const taxRate = effectiveTaxRate / 100

  const getDrawdown = drawdownType === 'percentage'
    ? (val) => val * (drawdownAmount / 100)
    : () => drawdownAmount

  let balance = currentSavings
  let cumulativeInflation = 1
  const median = []

  for (let year = 1; year <= totalYears; year++) {
    const age = currentAge + year - 1

    if (age < retirementAge) {
      balance = (balance + monthlyContribution * 12) * (1 + growthRate / 100)
    } else {
      let withdrawal = getDrawdown(balance)
      if (includeSocialSecurity) {
        withdrawal -= socialSecurityIncome
        withdrawal = Math.max(0, withdrawal)
      }
      const taxedWithdrawal = withdrawal / (1 - taxRate)
      balance = (balance - taxedWithdrawal) * (1 + growthRate / 100)
      if (balance <= 0) {
        balance = 0
      }
    }

    cumulativeInflation *= inflationFactor
    const adjustedBalance = showInflationAdjusted ? balance / cumulativeInflation : balance
    median.push(Math.round(adjustedBalance))
  }

  const best = median.map(v => Math.round(v * 1.15))
  const worst = median.map(v => Math.round(v * 0.85))

  return {
    median,
    best,
    worst,
    summary: {
      totalContributions: currentSavings + monthlyContribution * 12 * accumulationYears,
      balanceAtRetirement: median[accumulationYears - 1] || 0,
      finalBalance: median[median.length - 1] || 0,
    }
  }
}
