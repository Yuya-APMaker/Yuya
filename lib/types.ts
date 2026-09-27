export type DiagnosisInput = {
  age: number;
  householdIncome: number;
  occupation: string;
  purchaseTiming: string;
  housingBudget: number;
  plannedLoanAmount: number;
  annualInterestRate: number;
  repaymentYears: number;
  monthlyRent: number;
  monthlyLivingExpenses: number;
  lifeInsuranceStatus: string;
  lifeInsuranceCost: number;
  carInsuranceStatus: string;
  carInsuranceCost: number;
  communicationCost: number;
  subscriptionCost: number;
  otherFixedCost: number;
  savings: number;
  futureAnxiety: string;
  freeText: string;
};

export type InterestScenario = {
  rateIncrease: number;
  annualRate: number;
  monthlyPayment: number;
  monthlyIncrease: number;
};

export type BudgetSimulation = {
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
};

export type DiagnosisResult = BudgetSimulation & {
  mortgageRiskScore: number;
  fixedCostReductionScore: number;
  householdImprovementScore: number;
  retirementRiskScore: number;
  educationCostRiskScore: number;
  totalScore: number;
  predictedHouseholdImprovementAmount: number;
  predictedFixedCostReductionAmount: number;
  warnings: string[];
  nextSteps: string[];
  diagnosisComment: string;
};

export type DiagnosisRecord = DiagnosisInput &
  DiagnosisResult & {
    id?: string;
    createdAt?: string;
  };

export type DiagnosisView = DiagnosisResult &
  Pick<DiagnosisInput, "repaymentYears"> & {
    id?: string;
    createdAt?: string;
  };
