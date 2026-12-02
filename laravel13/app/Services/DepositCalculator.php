<?php

namespace App\Services;

class DepositCalculator
{
    public static function defaultFrequency(string $type): string
    {
        return match ($type) {
            'DRD', 'DD' => 'Daily',
            default => 'Monthly',
        };
    }

    /**
     * Computes installment schedule, deposited principal, interest, and maturity amount
     * for FD (Monthly), RD (Weekly/Monthly), DRD/DD (Daily/Weekly/Monthly), and MIS (Monthly).
     */
    public static function project(
        string $type,
        string $frequency,
        string $payoutMode,
        float $amount,
        int $tenureMonths,
        float $roiPercent
    ): array {
        $amt = max(0.0, $amount);
        $months = max(1, $tenureMonths);
        $rate = max(0.0, $roiPercent) / 100.0;

        if ($type === 'FD' || $type === 'MIS') {
            $principal = $amt;
            $years = $months / 12.0;

            if ($payoutMode === 'Monthly Payout' || $type === 'MIS') {
                $monthlyPayout = round(($principal * $rate) / 12.0);
                $totalInterest = round($monthlyPayout * $months);

                return [
                    'total_installments' => 1,
                    'installment_unit' => 'Lump Sum',
                    'total_deposited' => round($principal),
                    'estimated_interest' => $totalInterest,
                    'maturity_amount' => round($principal),
                    'monthly_payout' => $monthlyPayout,
                ];
            }

            if ($frequency === 'Monthly') {
                $maturity = round($principal * pow(1 + $rate / 12.0, $months));
                return [
                    'total_installments' => 1,
                    'installment_unit' => 'Lump Sum',
                    'total_deposited' => round($principal),
                    'estimated_interest' => max(0, $maturity - round($principal)),
                    'maturity_amount' => $maturity,
                    'monthly_payout' => round(($principal * $rate) / 12.0),
                ];
            }

            $maturity = round($principal * pow(1 + $rate / 4.0, 4.0 * $years));
            return [
                'total_installments' => 1,
                'installment_unit' => 'Lump Sum',
                'total_deposited' => round($principal),
                'estimated_interest' => max(0, $maturity - round($principal)),
                'maturity_amount' => $maturity,
                'monthly_payout' => 0,
            ];
        }

        [$periodsPerYear, $totalInstallments, $unit] = match ($frequency) {
            'Daily' => [365, (int) round($months * 30), 'Days'],
            'Weekly' => [52, (int) round(($months / 12.0) * 52), 'Weeks'],
            default => [12, $months, 'Months'],
        };

        $periodicRate = $rate / $periodsPerYear;
        $totalDeposited = round($amt * $totalInstallments);

        if ($periodicRate <= 0.0) {
            return [
                'total_installments' => $totalInstallments,
                'installment_unit' => $unit,
                'total_deposited' => $totalDeposited,
                'estimated_interest' => 0,
                'maturity_amount' => $totalDeposited,
                'monthly_payout' => 0,
            ];
        }

        $maturity = round(
            $amt * ((pow(1 + $periodicRate, $totalInstallments) - 1) / $periodicRate) * (1 + $periodicRate)
        );

        return [
            'total_installments' => $totalInstallments,
            'installment_unit' => $unit,
            'total_deposited' => $totalDeposited,
            'estimated_interest' => max(0, $maturity - $totalDeposited),
            'maturity_amount' => $maturity,
            'monthly_payout' => 0,
        ];
    }
}
