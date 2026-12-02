import type { DepositFrequency, DepositPlanType } from '../types/erp';

export const ALLOWED_FREQUENCIES: Record<DepositPlanType, DepositFrequency[]> = {
  FD: ['Monthly'],
  RD: ['Weekly', 'Monthly'],
  DRD: ['Daily', 'Weekly', 'Monthly'],
  DD: ['Daily', 'Weekly', 'Monthly'],
  MIS: ['Monthly'],
};

export function getDefaultFrequency(type: DepositPlanType): DepositFrequency {
  if (type === 'DRD' || type === 'DD') return 'Daily';
  return 'Monthly';
}

export interface DepositProjectionInput {
  type: DepositPlanType;
  frequency: DepositFrequency;
  payoutMode?: 'Cumulative' | 'Monthly Payout';
  amount: number;
  tenureMonths: number;
  roiPercent: number;
}

export interface DepositProjectionResult {
  totalInstallments: number;
  installmentUnit: string;
  totalDeposited: number;
  estimatedInterest: number;
  maturityAmount: number;
  monthlyPayout: number;
}

export function calculateDepositProjection(
  input: DepositProjectionInput
): DepositProjectionResult {
  const amount = Math.max(0, Number(input.amount) || 0);
  const months = Math.max(1, Number(input.tenureMonths) || 12);
  const roi = Math.max(0, Number(input.roiPercent) || 0);
  const type = input.type;
  const freq = ALLOWED_FREQUENCIES[type]?.includes(input.frequency)
    ? input.frequency
    : getDefaultFrequency(type);

  if (type === 'FD') {
    if (input.payoutMode === 'Monthly Payout') {
      const monthlyPayout = Math.round((amount * roi) / 1200);
      const estimatedInterest = monthlyPayout * months;
      return {
        totalInstallments: 1,
        installmentUnit: 'Lump Sum',
        totalDeposited: amount,
        estimatedInterest,
        maturityAmount: amount,
        monthlyPayout,
      };
    }
    const maturityAmount = Math.round(amount * Math.pow(1 + roi / 1200, months));
    const estimatedInterest = Math.max(0, maturityAmount - amount);
    return {
      totalInstallments: 1,
      installmentUnit: 'Lump Sum',
      totalDeposited: amount,
      estimatedInterest,
      maturityAmount,
      monthlyPayout: Math.round((amount * roi) / 1200),
    };
  }

  if (type === 'MIS') {
    const monthlyPayout = Math.round((amount * roi) / 1200);
    const estimatedInterest = monthlyPayout * months;
    return {
      totalInstallments: 1,
      installmentUnit: 'Lump Sum',
      totalDeposited: amount,
      estimatedInterest,
      maturityAmount: amount + estimatedInterest,
      monthlyPayout,
    };
  }

  // RD / DRD / DD installment-based recurring schedules
  if (freq === 'Daily') {
    const n = Math.max(1, Math.round(months * 30));
    const totalDeposited = amount * n;
    const estimatedInterest = Math.round(
      amount * ((n * (n + 1)) / 2) * (roi / 36500)
    );
    return {
      totalInstallments: n,
      installmentUnit: 'Days',
      totalDeposited,
      estimatedInterest,
      maturityAmount: totalDeposited + estimatedInterest,
      monthlyPayout: 0,
    };
  }

  if (freq === 'Weekly') {
    const n = Math.max(1, Math.round((months * 52) / 12));
    const totalDeposited = amount * n;
    const estimatedInterest = Math.round(
      amount * ((n * (n + 1)) / 2) * (roi / 5200)
    );
    return {
      totalInstallments: n,
      installmentUnit: 'Weeks',
      totalDeposited,
      estimatedInterest,
      maturityAmount: totalDeposited + estimatedInterest,
      monthlyPayout: 0,
    };
  }

  // Monthly
  const n = months;
  const totalDeposited = amount * n;
  const estimatedInterest = Math.round(
    amount * ((n * (n + 1)) / 2) * (roi / 1200)
  );
  return {
    totalInstallments: n,
    installmentUnit: 'Months',
    totalDeposited,
    estimatedInterest,
    maturityAmount: totalDeposited + estimatedInterest,
    monthlyPayout: 0,
  };
}
