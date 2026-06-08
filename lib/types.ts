export type DiagnosisInput = {
  age: number;
  householdIncome: number;
  occupation: string;
  purchaseTiming: string;
  housingBudget: number;
  plannedLoanAmount: number;
  monthlyRent: number;
  lifeInsuranceStatus: string;
  carInsuranceStatus: string;
  communicationCost: number;
  subscriptionCost: number;
  savings: number;
  futureAnxiety: string;
  freeText: string;
};

export type DiagnosisResult = {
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
