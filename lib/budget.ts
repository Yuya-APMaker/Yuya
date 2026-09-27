export interface BudgetCalculationInput {
  householdIncome: number;
  housingBudget: number;
  plannedLoanAmount: number;
  annualInterestRate: number;
  repaymentYears: number;
  monthlyLivingExpenses: number;
  communicationCost: number;
  subscriptionCost: number;
  lifeInsuranceCost: number;
  carInsuranceCost: number;
  otherFixedCost: number;
}

export interface InterestScenario {
  rateIncrease: number;
  annualRate: number;
  monthlyPayment: number;
  monthlyIncrease: number;
}

export interface BudgetCalculationResult {
  downPayment: number;
  recommendedBudgetMin: number;
  recommendedBudgetMax: number;
  monthlyMortgagePayment: number;
  estimatedPropertyTaxMonthly: number;
  estimatedMaintenanceMonthly: number;
  effectiveHousingCostMonthly: number;
  repaymentBurdenRate: number | null;
  grossMonthlyIncome: number;
  monthlyFixedCosts: number;
  monthlyHouseholdSurplus: number | null;
  interestScenarios: InterestScenario[];
  improvementMonthlyAmount: number;
  improvementAnnualAmount: number;
  improvementTermAmount: number;
}

export const BUDGET_LIMITS = {
  householdIncome: 1_000_000_000,
  housingAmount: 10_000_000_000,
  monthlyExpense: 100_000_000,
  annualInterestRateMin: 0,
  annualInterestRateMax: 20,
  repaymentYearsMin: 1,
  repaymentYearsMax: 50
} as const;

export const BUDGET_ASSUMPTIONS = {
  recommendedRepaymentRateMin: 0.2,
  recommendedRepaymentRateMax: 0.25,
  // Purchase-price-based estimates for simulation, not individualized tax or repair quotes.
  propertyTaxAnnualRate: 0.007,
  maintenanceAnnualRate: 0.005,
  // A what-if scenario, not a promise that these costs can actually be reduced.
  fixedCostImprovementRate: 0.1,
  interestRateIncreases: [0, 0.5, 1, 2] as const
} as const;

export const BUDGET_ROUNDING = {
  currencyUnit: 1,
  estimateCurrencyUnit: 1_000,
  improvementUnit: 100,
  recommendedBudgetUnit: 100_000,
  percentageDecimalPlaces: 1,
  interestRateDecimalPlaces: 2
} as const;

type CurrencyInputKey = Exclude<
  keyof BudgetCalculationInput,
  "annualInterestRate" | "repaymentYears"
>;

const MONTHLY_EXPENSE_KEYS = [
  "monthlyLivingExpenses",
  "communicationCost",
  "subscriptionCost",
  "lifeInsuranceCost",
  "carInsuranceCost",
  "otherFixedCost"
] as const satisfies readonly CurrencyInputKey[];

function roundTo(value: number, decimalPlaces: number) {
  const factor = 10 ** decimalPlaces;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundCurrency(value: number) {
  return Math.round(value / BUDGET_ROUNDING.currencyUnit) * BUDGET_ROUNDING.currencyUnit;
}

function roundToUnit(value: number, unit: number) {
  return Math.round(value / unit) * unit;
}

export function roundBudgetDown(value: number) {
  return (
    Math.floor(value / BUDGET_ROUNDING.recommendedBudgetUnit) *
    BUDGET_ROUNDING.recommendedBudgetUnit
  );
}

function assertFiniteNonNegative(name: string, value: number, maximum: number) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
  if (value < 0 || value > maximum) {
    throw new RangeError(`${name} must be between 0 and ${maximum}.`);
  }
}

function assertRepaymentYears(value: number) {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new TypeError("repaymentYears must be a finite integer.");
  }
  if (value < BUDGET_LIMITS.repaymentYearsMin || value > BUDGET_LIMITS.repaymentYearsMax) {
    throw new RangeError(
      `repaymentYears must be between ${BUDGET_LIMITS.repaymentYearsMin} and ${BUDGET_LIMITS.repaymentYearsMax}.`
    );
  }
}

function validateInput(input: BudgetCalculationInput) {
  assertFiniteNonNegative(
    "householdIncome",
    input.householdIncome,
    BUDGET_LIMITS.householdIncome
  );
  assertFiniteNonNegative("housingBudget", input.housingBudget, BUDGET_LIMITS.housingAmount);
  assertFiniteNonNegative(
    "plannedLoanAmount",
    input.plannedLoanAmount,
    BUDGET_LIMITS.housingAmount
  );
  assertFiniteNonNegative(
    "annualInterestRate",
    input.annualInterestRate,
    BUDGET_LIMITS.annualInterestRateMax
  );
  assertRepaymentYears(input.repaymentYears);

  for (const key of MONTHLY_EXPENSE_KEYS) {
    assertFiniteNonNegative(key, input[key], BUDGET_LIMITS.monthlyExpense);
  }
}

export function calculateMonthlyMortgagePayment(
  principal: number,
  annualInterestRate: number,
  repaymentYears: number
) {
  assertFiniteNonNegative("principal", principal, BUDGET_LIMITS.housingAmount);
  assertFiniteNonNegative(
    "annualInterestRate",
    annualInterestRate,
    BUDGET_LIMITS.annualInterestRateMax
  );
  assertRepaymentYears(repaymentYears);

  return calculateMonthlyMortgagePaymentUnchecked(
    principal,
    annualInterestRate,
    repaymentYears
  );
}

function calculateMonthlyMortgagePaymentUnchecked(
  principal: number,
  annualInterestRate: number,
  repaymentYears: number
) {

  if (principal === 0) return 0;

  const numberOfPayments = repaymentYears * 12;
  if (annualInterestRate === 0) {
    return roundCurrency(principal / numberOfPayments);
  }

  const monthlyInterestRate = annualInterestRate / 100 / 12;
  const compoundFactor = (1 + monthlyInterestRate) ** numberOfPayments;
  const payment =
    (principal * monthlyInterestRate * compoundFactor) /
    (compoundFactor - 1);

  return roundCurrency(payment);
}

function calculateLoanPrincipalFromMonthlyPayment(
  monthlyPayment: number,
  annualInterestRate: number,
  repaymentYears: number
) {
  if (monthlyPayment === 0) return 0;

  const numberOfPayments = repaymentYears * 12;
  if (annualInterestRate === 0) return monthlyPayment * numberOfPayments;

  const monthlyInterestRate = annualInterestRate / 100 / 12;
  const compoundFactor = (1 + monthlyInterestRate) ** numberOfPayments;
  return (
    (monthlyPayment * (compoundFactor - 1)) /
    (monthlyInterestRate * compoundFactor)
  );
}

function calculateRecommendedBudget(
  householdIncome: number,
  repaymentRate: number,
  downPayment: number,
  annualInterestRate: number,
  repaymentYears: number
) {
  const affordableMonthlyPayment = (householdIncome * repaymentRate) / 12;
  const affordableLoanPrincipal = calculateLoanPrincipalFromMonthlyPayment(
    affordableMonthlyPayment,
    annualInterestRate,
    repaymentYears
  );
  const budget = roundBudgetDown(downPayment + affordableLoanPrincipal);

  return Math.min(budget, BUDGET_LIMITS.housingAmount);
}

export function calculateBudgetSimulation(
  input: BudgetCalculationInput
): BudgetCalculationResult {
  validateInput(input);

  const normalizedInterestRate = roundTo(
    input.annualInterestRate,
    BUDGET_ROUNDING.interestRateDecimalPlaces
  );
  const downPayment = roundCurrency(
    Math.max(0, input.housingBudget - input.plannedLoanAmount)
  );
  const monthlyMortgagePayment = calculateMonthlyMortgagePayment(
    input.plannedLoanAmount,
    normalizedInterestRate,
    input.repaymentYears
  );
  const estimatedPropertyTaxMonthly = roundToUnit(
    (input.housingBudget * BUDGET_ASSUMPTIONS.propertyTaxAnnualRate) / 12,
    BUDGET_ROUNDING.estimateCurrencyUnit
  );
  const estimatedMaintenanceMonthly = roundToUnit(
    (input.housingBudget * BUDGET_ASSUMPTIONS.maintenanceAnnualRate) / 12,
    BUDGET_ROUNDING.estimateCurrencyUnit
  );
  const effectiveHousingCostMonthly =
    monthlyMortgagePayment + estimatedPropertyTaxMonthly + estimatedMaintenanceMonthly;
  const grossMonthlyIncome = roundCurrency(input.householdIncome / 12);
  const monthlyFixedCosts = roundCurrency(
    input.communicationCost +
      input.subscriptionCost +
      input.lifeInsuranceCost +
      input.carInsuranceCost +
      input.otherFixedCost
  );

  const repaymentBurdenRate =
    input.householdIncome === 0
      ? null
      : roundTo(
          ((monthlyMortgagePayment * 12) / input.householdIncome) * 100,
          BUDGET_ROUNDING.percentageDecimalPlaces
        );
  const monthlyHouseholdSurplus =
    input.householdIncome === 0
      ? null
      : roundCurrency(
          grossMonthlyIncome -
            effectiveHousingCostMonthly -
            input.monthlyLivingExpenses -
            monthlyFixedCosts
        );

  const interestScenarios = BUDGET_ASSUMPTIONS.interestRateIncreases.map((rateIncrease) => {
    const annualRate = roundTo(
      normalizedInterestRate + rateIncrease,
      BUDGET_ROUNDING.interestRateDecimalPlaces
    );
    const monthlyPayment = calculateMonthlyMortgagePaymentUnchecked(
      input.plannedLoanAmount,
      annualRate,
      input.repaymentYears
    );

    return {
      rateIncrease,
      annualRate,
      monthlyPayment,
      monthlyIncrease: monthlyPayment - monthlyMortgagePayment
    };
  });

  const improvementMonthlyAmount = roundToUnit(
    monthlyFixedCosts * BUDGET_ASSUMPTIONS.fixedCostImprovementRate,
    BUDGET_ROUNDING.improvementUnit
  );
  const improvementAnnualAmount = improvementMonthlyAmount * 12;
  const improvementTermAmount = improvementAnnualAmount * input.repaymentYears;

  return {
    downPayment,
    recommendedBudgetMin: calculateRecommendedBudget(
      input.householdIncome,
      BUDGET_ASSUMPTIONS.recommendedRepaymentRateMin,
      downPayment,
      normalizedInterestRate,
      input.repaymentYears
    ),
    recommendedBudgetMax: calculateRecommendedBudget(
      input.householdIncome,
      BUDGET_ASSUMPTIONS.recommendedRepaymentRateMax,
      downPayment,
      normalizedInterestRate,
      input.repaymentYears
    ),
    monthlyMortgagePayment,
    estimatedPropertyTaxMonthly,
    estimatedMaintenanceMonthly,
    effectiveHousingCostMonthly,
    repaymentBurdenRate,
    grossMonthlyIncome,
    monthlyFixedCosts,
    monthlyHouseholdSurplus,
    interestScenarios,
    improvementMonthlyAmount,
    improvementAnnualAmount,
    improvementTermAmount
  };
}
