<?php

namespace App\Http\Controllers;

use App\Services\DepositCalculator;
use App\Services\ErpAuthService;
use App\Services\ErpSeedData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NbfcErpController
{
    private const CORE_TABLE_MAP = [
        'branches' => 'branches',
        'financeYears' => 'finance_years',
        'depSchemes' => 'dep_schemes',
        'members' => 'members',
        'deposits' => 'deposits',
        'loans' => 'loans',
        'savingsAccounts' => 'savings_accounts',
        'ledgerMasters' => 'ledger_masters',
        'vouchers' => 'vouchers',
        'shares' => 'shares',
    ];

    private const KV_COLLECTIONS = [
        'accessTypes',
        'systemUsers',
        'menuPermissions',
        'relations',
        'occupations',
        'codeSequences',
        'globalConfigs',
        'bankAccounts',
        'ranks',
        'rankAccounts',
        'commissions',
        'savingPlans',
        'memberLedgers',
        'cdTransactions',
        'collectors',
        'loanConfigs',
        'loanSchemes',
        'zones',
        'centers',
        'groups',
        'itemGroups',
        'purities',
        'goldRates',
        'lockers',
        'valuers',
        'vehicles',
        'dealers',
        'preMaturitySettings',
        'maturityRequests',
        'savingsTransactions',
        'savingsTransfers',
        'voucherMasters',
        'accountGroups',
        'cheques',
        'appUsers',
        'mobileApprovals',
    ];

    private function ensureSeeded(): void
    {
        if (!DB::table('companies')->exists()) {
            ErpSeedData::seed(false);
        }
    }

    private function isCoreCollection(string $name): bool
    {
        return array_key_exists($name, self::CORE_TABLE_MAP);
    }

    private function isKvCollection(string $name): bool
    {
        return in_array($name, self::KV_COLLECTIONS, true);
    }

    private function assertCollection(string $name): void
    {
        abort_unless(
            $this->isCoreCollection($name) || $this->isKvCollection($name),
            404,
            "Unknown collection: {$name}"
        );
    }

    private function makeId(string $prefix): string
    {
        return $prefix . '-' . bin2hex(random_bytes(4));
    }

    private function findCoreRow(string $table, string $id): ?object
    {
        return DB::table($table)
            ->where(function ($query) use ($id) {
                $query->where('external_id', $id);
                if (ctype_digit($id)) {
                    $query->orWhere('id', (int) $id);
                }
            })
            ->first();
    }

    private function findCoreRowForUpdate(string $table, string $id): ?object
    {
        return DB::table($table)
            ->where(function ($query) use ($id) {
                $query->where('external_id', $id);
                if (ctype_digit($id)) {
                    $query->orWhere('id', (int) $id);
                }
            })
            ->lockForUpdate()
            ->first();
    }

    private function getKvItems(string $collectionKey): array
    {
        return DB::table('erp_collection_records')
            ->where('collection_key', $collectionKey)
            ->orderByDesc('sort_order')
            ->orderByDesc('id')
            ->get()
            ->map(function ($row) {
                $decoded = json_decode((string) $row->payload, true);
                if (!is_array($decoded)) {
                    $decoded = [];
                }
                if (!isset($decoded['id'])) {
                    $decoded['id'] = $row->record_id;
                }
                return $decoded;
            })
            ->values()
            ->all();
    }

    private function prependKvItem(string $collectionKey, array $item): array
    {
        $id = (string) ($item['id'] ?? $this->makeId(substr($collectionKey, 0, 3)));
        $item['id'] = $id;
        $maxSort = (int) (DB::table('erp_collection_records')
            ->where('collection_key', $collectionKey)
            ->max('sort_order') ?? 0);

        DB::table('erp_collection_records')->insert([
            'collection_key' => $collectionKey,
            'record_id' => $id,
            'payload' => json_encode($item, JSON_UNESCAPED_UNICODE),
            'sort_order' => $maxSort + 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $item;
    }

    private function updateKvItem(string $collectionKey, string $id, array $patch): ?array
    {
        $row = DB::table('erp_collection_records')
            ->where('collection_key', $collectionKey)
            ->where('record_id', $id)
            ->first();

        if (!$row) {
            return null;
        }

        $existing = json_decode((string) $row->payload, true);
        if (!is_array($existing)) {
            $existing = [];
        }
        $merged = array_merge($existing, $patch, ['id' => $id]);

        DB::table('erp_collection_records')
            ->where('id', $row->id)
            ->update([
                'payload' => json_encode($merged, JSON_UNESCAPED_UNICODE),
                'updated_at' => now(),
            ]);

        return $merged;
    }

    private function nextCode(string $moduleName, string $fallbackPrefix): string
    {
        $row = DB::table('erp_collection_records')
            ->where('collection_key', 'codeSequences')
            ->get()
            ->first(function ($item) use ($moduleName) {
                $decoded = json_decode((string) $item->payload, true);
                return is_array($decoded) && ($decoded['moduleName'] ?? null) === $moduleName;
            });

        if ($row) {
            $seq = json_decode((string) $row->payload, true);
            $nextNumber = ((int) ($seq['currentNumber'] ?? 0)) + 1;
            $pad = max(1, (int) ($seq['paddingLength'] ?? 4));
            $prefix = (string) ($seq['prefix'] ?? $fallbackPrefix);
            $formatted = $prefix . str_pad((string) $nextNumber, $pad, '0', STR_PAD_LEFT);
            $seq['currentNumber'] = $nextNumber;
            $seq['sampleCode'] = $formatted;

            DB::table('erp_collection_records')
                ->where('id', $row->id)
                ->update([
                    'payload' => json_encode($seq, JSON_UNESCAPED_UNICODE),
                    'updated_at' => now(),
                ]);

            return $formatted;
        }

        return $fallbackPrefix . random_int(10000, 99999);
    }

    private function applyVoucherToLedgers(string $debitLedgerName, string $creditLedgerName, float $amount): void
    {
        if ($amount <= 0) {
            return;
        }

        if ($debitLedgerName !== '') {
            $dr = DB::table('ledger_masters')->where('ledger_name', $debitLedgerName)->first();
            if ($dr) {
                $next = $dr->balance_type === 'Dr'
                    ? (float) $dr->current_balance + $amount
                    : max(0.0, (float) $dr->current_balance - $amount);
                DB::table('ledger_masters')->where('id', $dr->id)->update([
                    'current_balance' => $next,
                    'updated_at' => now(),
                ]);
            }
        }

        if ($creditLedgerName !== '') {
            $cr = DB::table('ledger_masters')->where('ledger_name', $creditLedgerName)->first();
            if ($cr) {
                $next = $cr->balance_type === 'Cr'
                    ? (float) $cr->current_balance + $amount
                    : max(0.0, (float) $cr->current_balance - $amount);
                DB::table('ledger_masters')->where('id', $cr->id)->update([
                    'current_balance' => $next,
                    'updated_at' => now(),
                ]);
            }
        }
    }

    private function postDoubleEntryVoucher(
        string $voucherNo,
        string $type,
        string $branchName,
        string $debitLedger,
        string $creditLedger,
        float $amount,
        string $mode,
        string $narration,
        ?string $date = null,
        string $status = 'Approved'
    ): array {
        $externalId = $this->makeId('vch');
        $vchDate = $date ?: now()->toDateString();

        $id = DB::table('vouchers')->insertGetId([
            'external_id' => $externalId,
            'voucher_no' => $voucherNo,
            'date' => $vchDate,
            'voucher_type' => $type,
            'branch_name' => $branchName,
            'debit_ledger' => $debitLedger,
            'credit_ledger' => $creditLedger,
            'amount' => $amount,
            'payment_mode' => $mode,
            'narration' => $narration,
            'status' => $status,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->applyVoucherToLedgers($debitLedger, $creditLedger, $amount);

        return $this->mapCoreRow('vouchers', DB::table('vouchers')->find($id));
    }

    private function mapCompany(?object $row): array
    {
        if (!$row) {
            return [];
        }
        return [
            'companyName' => (string) $row->company_name,
            'shortName' => (string) $row->short_name,
            'about' => (string) ($row->about ?? ''),
            'regNo' => (string) $row->reg_no,
            'pan' => (string) $row->pan,
            'tan' => (string) ($row->tan ?? ''),
            'gstin' => (string) ($row->gstin ?? ''),
            'category' => (string) ($row->category ?? ''),
            'companyClass' => (string) ($row->company_class ?? ''),
            'authCapital' => (float) $row->auth_capital,
            'paidUpCapital' => (float) $row->paid_up_capital,
            'stateOfRegn' => (string) ($row->state_of_regn ?? ''),
            'dateOfIncorporation' => (string) ($row->date_of_incorporation ?? ''),
            'address' => (string) ($row->address ?? ''),
            'email' => (string) ($row->email ?? ''),
            'phoneNo' => (string) ($row->phone_no ?? ''),
            'landLine' => (string) ($row->land_line ?? ''),
            'companyLogo' => (string) ($row->company_logo ?? ''),
            'signatory' => (string) ($row->signatory ?? ''),
            'loginLogo' => (string) ($row->login_logo ?? ''),
        ];
    }

    private function mapCoreRow(string $collection, object $row): array
    {
        $id = (string) ($row->external_id ?? $row->id);

        return match ($collection) {
            'branches' => [
                'id' => $id,
                'branchCode' => (string) $row->branch_code,
                'branchName' => (string) $row->branch_name,
                'openingDate' => (string) $row->opening_date,
                'branchAddress' => (string) $row->branch_address,
                'managerName' => (string) $row->manager_name,
                'prefix' => (string) $row->prefix,
                'mobileNumber' => (string) $row->mobile_number,
                'city' => (string) $row->city,
                'state' => (string) $row->state,
                'status' => (string) $row->status,
            ],
            'financeYears' => [
                'id' => $id,
                'financialYear' => (string) $row->financial_year,
                'startDate' => (string) $row->start_date,
                'endDate' => (string) $row->end_date,
                'status' => (string) $row->status,
            ],
            'depSchemes' => [
                'id' => $id,
                'schemeCode' => (string) $row->scheme_code,
                'schemeName' => (string) $row->scheme_name,
                'type' => (string) $row->type,
                'frequency' => (string) $row->frequency,
                'payoutMode' => (string) $row->payout_mode,
                'minAmount' => (float) $row->min_amount,
                'maxAmount' => $row->max_amount !== null ? (float) $row->max_amount : null,
                'tenureMonths' => (int) $row->tenure_months,
                'roiPercent' => (float) $row->roi_percent,
                'seniorBonusPercent' => (float) $row->senior_bonus_percent,
                'lockInMonths' => (int) $row->lock_in_months,
                'graceDays' => (int) $row->grace_days,
                'lateFeePercent' => (float) $row->late_fee_percent,
                'status' => (string) $row->status,
            ],
            'members' => [
                'id' => $id,
                'memberCode' => (string) $row->member_code,
                'fullName' => (string) $row->full_name,
                'guardianName' => (string) ($row->guardian_name ?? ''),
                'dob' => (string) ($row->dob ?? ''),
                'gender' => (string) $row->gender,
                'mobile' => (string) $row->mobile,
                'email' => (string) ($row->email ?? ''),
                'address' => (string) ($row->address ?? ''),
                'city' => (string) ($row->city ?? ''),
                'state' => (string) ($row->state ?? ''),
                'branchId' => (string) ($row->branch_id ?? ''),
                'branchName' => (string) ($row->branch_name ?? ''),
                'collectorId' => (string) ($row->collector_id ?? ''),
                'collectorName' => (string) ($row->collector_name ?? ''),
                'occupation' => (string) ($row->occupation ?? ''),
                'nomineeName' => (string) ($row->nominee_name ?? ''),
                'nomineeRelation' => (string) ($row->nominee_relation ?? ''),
                'joiningDate' => (string) ($row->joining_date ?? ''),
                'kycStatus' => (string) $row->kyc_status,
                'aadhaarNo' => (string) ($row->aadhaar_no ?? ''),
                'panNo' => (string) ($row->pan_no ?? ''),
                'photoUrl' => (string) ($row->photo_url ?? ''),
                'cibilScore' => $row->cibil_score !== null ? (int) $row->cibil_score : null,
                'cibilCheckedAt' => $row->cibil_checked_at ? (string) $row->cibil_checked_at : null,
                'cibilRemarks' => $row->cibil_remarks ? (string) $row->cibil_remarks : null,
                'cdBalance' => (float) $row->cd_balance,
                'shareCount' => (int) $row->share_count,
                'status' => (string) $row->status,
                'blockReason' => $row->block_reason ? (string) $row->block_reason : null,
            ],
            'deposits' => [
                'id' => $id,
                'accountNo' => (string) $row->account_no,
                'memberId' => (string) $row->member_id,
                'memberCode' => (string) ($row->member_code ?? ''),
                'memberName' => (string) ($row->member_name ?? ''),
                'branchName' => (string) ($row->branch_name ?? ''),
                'collectorName' => (string) ($row->collector_name ?? ''),
                'schemeName' => (string) $row->scheme_name,
                'depositType' => (string) $row->deposit_type,
                'frequency' => (string) $row->frequency,
                'openDate' => (string) $row->open_date,
                'maturityDate' => (string) $row->maturity_date,
                'installmentAmount' => (float) $row->installment_amount,
                'totalInstallments' => (int) $row->total_installments,
                'totalDeposited' => (float) $row->total_deposited,
                'roiPercent' => (float) $row->roi_percent,
                'tenureMonths' => (int) $row->tenure_months,
                'maturityAmount' => (float) $row->maturity_amount,
                'monthlyPayout' => $row->monthly_payout !== null ? (float) $row->monthly_payout : null,
                'status' => (string) $row->status,
            ],
            'loans' => [
                'id' => $id,
                'loanNo' => (string) $row->loan_no,
                'loanCategory' => (string) $row->loan_category,
                'memberId' => (string) $row->member_id,
                'memberCode' => (string) ($row->member_code ?? ''),
                'memberName' => (string) ($row->member_name ?? ''),
                'branchId' => (string) ($row->branch_id ?? ''),
                'branchName' => (string) ($row->branch_name ?? ''),
                'collectorId' => (string) ($row->collector_id ?? ''),
                'collectorName' => (string) ($row->collector_name ?? ''),
                'schemeName' => (string) $row->scheme_name,
                'applyDate' => (string) $row->apply_date,
                'disburseDate' => $row->disburse_date ? (string) $row->disburse_date : null,
                'principalAmount' => (float) $row->principal_amount,
                'interestRate' => (float) $row->interest_rate,
                'rateType' => (string) $row->rate_type,
                'tenureMonths' => (int) $row->tenure_months,
                'emiAmount' => (float) $row->emi_amount,
                'paidEmis' => (int) $row->paid_emis,
                'totalPayable' => (float) $row->total_payable,
                'outstandingAmount' => (float) $row->outstanding_amount,
                'nextDueDate' => (string) ($row->next_due_date ?? ''),
                'overdueDays' => (int) $row->overdue_days,
                'status' => (string) $row->status,
                'itemGroup' => $row->item_group,
                'purity' => $row->purity,
                'grossWeightGrams' => $row->gross_weight_grams !== null ? (float) $row->gross_weight_grams : null,
                'netWeightGrams' => $row->net_weight_grams !== null ? (float) $row->net_weight_grams : null,
                'goldValuation' => $row->gold_valuation !== null ? (float) $row->gold_valuation : null,
                'lockerNo' => $row->locker_no,
                'valuerName' => $row->valuer_name,
                'centerName' => $row->center_name,
                'groupName' => $row->group_name,
            ],
            'savingsAccounts' => [
                'id' => $id,
                'accountNo' => (string) $row->account_no,
                'memberId' => (string) $row->member_id,
                'memberCode' => (string) ($row->member_code ?? ''),
                'memberName' => (string) ($row->member_name ?? ''),
                'branchName' => (string) ($row->branch_name ?? ''),
                'planName' => (string) $row->plan_name,
                'openDate' => (string) $row->open_date,
                'balance' => (float) $row->balance,
                'interestRate' => (float) $row->interest_rate,
                'status' => (string) $row->status,
            ],
            'ledgerMasters' => [
                'id' => $id,
                'ledgerCode' => (string) $row->ledger_code,
                'ledgerName' => (string) $row->ledger_name,
                'groupName' => (string) $row->group_name,
                'nature' => (string) $row->nature,
                'openingBalance' => (float) $row->opening_balance,
                'currentBalance' => (float) $row->current_balance,
                'balanceType' => (string) $row->balance_type,
            ],
            'vouchers' => [
                'id' => $id,
                'voucherNo' => (string) $row->voucher_no,
                'date' => (string) $row->date,
                'voucherType' => (string) $row->voucher_type,
                'branchName' => (string) $row->branch_name,
                'debitLedger' => (string) $row->debit_ledger,
                'creditLedger' => (string) $row->credit_ledger,
                'amount' => (float) $row->amount,
                'paymentMode' => (string) $row->payment_mode,
                'narration' => (string) ($row->narration ?? ''),
                'status' => (string) $row->status,
            ],
            'shares' => [
                'id' => $id,
                'folioNo' => (string) $row->folio_no,
                'certificateNo' => (string) $row->certificate_no,
                'memberId' => (string) $row->member_id,
                'memberCode' => (string) ($row->member_code ?? ''),
                'memberName' => (string) ($row->member_name ?? ''),
                'allotmentDate' => (string) $row->allotment_date,
                'numShares' => (int) $row->num_shares,
                'faceValuePerShare' => (float) $row->face_value_per_share,
                'totalValue' => (float) $row->total_value,
                'distinctiveFrom' => (int) $row->distinctive_from,
                'distinctiveTo' => (int) $row->distinctive_to,
                'status' => (string) $row->status,
            ],
        };
    }

    private function mapInputToDbColumns(string $collection, array $input): array
    {
        $map = match ($collection) {
            'branches' => [
                'id' => 'external_id',
                'branchCode' => 'branch_code',
                'branchName' => 'branch_name',
                'openingDate' => 'opening_date',
                'branchAddress' => 'branch_address',
                'managerName' => 'manager_name',
                'prefix' => 'prefix',
                'mobileNumber' => 'mobile_number',
                'city' => 'city',
                'state' => 'state',
                'status' => 'status',
            ],
            'financeYears' => [
                'id' => 'external_id',
                'financialYear' => 'financial_year',
                'startDate' => 'start_date',
                'endDate' => 'end_date',
                'status' => 'status',
            ],
            'depSchemes' => [
                'id' => 'external_id',
                'schemeCode' => 'scheme_code',
                'schemeName' => 'scheme_name',
                'type' => 'type',
                'frequency' => 'frequency',
                'payoutMode' => 'payout_mode',
                'minAmount' => 'min_amount',
                'maxAmount' => 'max_amount',
                'tenureMonths' => 'tenure_months',
                'roiPercent' => 'roi_percent',
                'seniorBonusPercent' => 'senior_bonus_percent',
                'lockInMonths' => 'lock_in_months',
                'graceDays' => 'grace_days',
                'lateFeePercent' => 'late_fee_percent',
                'status' => 'status',
            ],
            'members' => [
                'id' => 'external_id',
                'memberCode' => 'member_code',
                'fullName' => 'full_name',
                'guardianName' => 'guardian_name',
                'dob' => 'dob',
                'gender' => 'gender',
                'mobile' => 'mobile',
                'email' => 'email',
                'address' => 'address',
                'city' => 'city',
                'state' => 'state',
                'branchId' => 'branch_id',
                'branchName' => 'branch_name',
                'collectorId' => 'collector_id',
                'collectorName' => 'collector_name',
                'occupation' => 'occupation',
                'nomineeName' => 'nominee_name',
                'nomineeRelation' => 'nominee_relation',
                'joiningDate' => 'joining_date',
                'kycStatus' => 'kyc_status',
                'aadhaarNo' => 'aadhaar_no',
                'panNo' => 'pan_no',
                'photoUrl' => 'photo_url',
                'cibilScore' => 'cibil_score',
                'cibilCheckedAt' => 'cibil_checked_at',
                'cibilRemarks' => 'cibil_remarks',
                'cdBalance' => 'cd_balance',
                'shareCount' => 'share_count',
                'status' => 'status',
                'blockReason' => 'block_reason',
            ],
            'deposits' => [
                'id' => 'external_id',
                'accountNo' => 'account_no',
                'memberId' => 'member_id',
                'memberCode' => 'member_code',
                'memberName' => 'member_name',
                'branchName' => 'branch_name',
                'collectorName' => 'collector_name',
                'schemeName' => 'scheme_name',
                'depositType' => 'deposit_type',
                'frequency' => 'frequency',
                'openDate' => 'open_date',
                'maturityDate' => 'maturity_date',
                'installmentAmount' => 'installment_amount',
                'totalInstallments' => 'total_installments',
                'totalDeposited' => 'total_deposited',
                'roiPercent' => 'roi_percent',
                'tenureMonths' => 'tenure_months',
                'maturityAmount' => 'maturity_amount',
                'monthlyPayout' => 'monthly_payout',
                'status' => 'status',
            ],
            'loans' => [
                'id' => 'external_id',
                'loanNo' => 'loan_no',
                'loanCategory' => 'loan_category',
                'memberId' => 'member_id',
                'memberCode' => 'member_code',
                'memberName' => 'member_name',
                'branchId' => 'branch_id',
                'branchName' => 'branch_name',
                'collectorId' => 'collector_id',
                'collectorName' => 'collector_name',
                'schemeName' => 'scheme_name',
                'applyDate' => 'apply_date',
                'disburseDate' => 'disburse_date',
                'principalAmount' => 'principal_amount',
                'interestRate' => 'interest_rate',
                'rateType' => 'rate_type',
                'tenureMonths' => 'tenure_months',
                'emiAmount' => 'emi_amount',
                'paidEmis' => 'paid_emis',
                'totalPayable' => 'total_payable',
                'outstandingAmount' => 'outstanding_amount',
                'nextDueDate' => 'next_due_date',
                'overdueDays' => 'overdue_days',
                'status' => 'status',
                'itemGroup' => 'item_group',
                'purity' => 'purity',
                'grossWeightGrams' => 'gross_weight_grams',
                'netWeightGrams' => 'net_weight_grams',
                'goldValuation' => 'gold_valuation',
                'lockerNo' => 'locker_no',
                'valuerName' => 'valuer_name',
                'centerName' => 'center_name',
                'groupName' => 'group_name',
            ],
            'savingsAccounts' => [
                'id' => 'external_id',
                'accountNo' => 'account_no',
                'memberId' => 'member_id',
                'memberCode' => 'member_code',
                'memberName' => 'member_name',
                'branchName' => 'branch_name',
                'planName' => 'plan_name',
                'openDate' => 'open_date',
                'balance' => 'balance',
                'interestRate' => 'interest_rate',
                'status' => 'status',
            ],
            'ledgerMasters' => [
                'id' => 'external_id',
                'ledgerCode' => 'ledger_code',
                'ledgerName' => 'ledger_name',
                'groupName' => 'group_name',
                'nature' => 'nature',
                'openingBalance' => 'opening_balance',
                'currentBalance' => 'current_balance',
                'balanceType' => 'balance_type',
            ],
            'vouchers' => [
                'id' => 'external_id',
                'voucherNo' => 'voucher_no',
                'date' => 'date',
                'voucherType' => 'voucher_type',
                'branchName' => 'branch_name',
                'debitLedger' => 'debit_ledger',
                'creditLedger' => 'credit_ledger',
                'amount' => 'amount',
                'paymentMode' => 'payment_mode',
                'narration' => 'narration',
                'status' => 'status',
            ],
            'shares' => [
                'id' => 'external_id',
                'folioNo' => 'folio_no',
                'certificateNo' => 'certificate_no',
                'memberId' => 'member_id',
                'memberCode' => 'member_code',
                'memberName' => 'member_name',
                'allotmentDate' => 'allotment_date',
                'numShares' => 'num_shares',
                'faceValuePerShare' => 'face_value_per_share',
                'totalValue' => 'total_value',
                'distinctiveFrom' => 'distinctive_from',
                'distinctiveTo' => 'distinctive_to',
                'status' => 'status',
            ],
            default => [],
        };

        $out = [];
        foreach ($map as $camel => $snake) {
            if (array_key_exists($camel, $input)) {
                $out[$snake] = $input[$camel];
            } elseif (array_key_exists($snake, $input)) {
                $out[$snake] = $input[$snake];
            }
        }
        return $out;
    }

    private function buildBootstrapArray(): array
    {
        $this->ensureSeeded();

        $payload = [
            'company' => $this->mapCompany(DB::table('companies')->first()),
        ];

        foreach (self::CORE_TABLE_MAP as $collection => $table) {
            $orderColumn = $collection === 'ledgerMasters' ? 'ledger_code' : 'id';
            $rows = $collection === 'ledgerMasters'
                ? DB::table($table)->orderBy($orderColumn)->get()
                : DB::table($table)->orderByDesc($orderColumn)->get();

            $payload[$collection] = $rows
                ->map(fn ($row) => $this->mapCoreRow($collection, $row))
                ->values()
                ->all();
        }

        foreach (self::KV_COLLECTIONS as $collectionKey) {
            $payload[$collectionKey] = $this->getKvItems($collectionKey);
        }

        $nextDistinctive = DB::table('erp_meta')
            ->where('meta_key', 'nextDistinctiveNo')
            ->value('meta_value');
        $payload['nextDistinctiveNo'] = $nextDistinctive !== null ? (int) $nextDistinctive : 10071;

        return $payload;
    }

    public function health(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'framework' => 'Laravel 13',
            'service' => 'Fortress NBFC ERP',
        ]);
    }

    public function bootstrap(): JsonResponse
    {
        return response()->json($this->buildBootstrapArray());
    }

    public function dashboard(): JsonResponse
    {
        $db = $this->buildBootstrapArray();
        $today = now()->toDateString();

        $totalMembers = count(array_filter($db['members'], fn ($m) => ($m['status'] ?? '') !== 'Closed'));
        $activeLoansList = array_values(array_filter($db['loans'], fn ($l) => ($l['status'] ?? '') === 'Active'));
        $activeLoansCount = count($activeLoansList);
        $activeLoansPortfolio = array_reduce($activeLoansList, fn ($acc, $l) => $acc + (float) ($l['outstandingAmount'] ?? 0), 0.0);

        $collectionsToday = array_reduce($db['vouchers'], function ($acc, $v) use ($today) {
            $d = $v['date'] ?? '';
            if (($v['voucherType'] ?? '') === 'Receipt' && ($d === $today || $d === '2026-12-01')) {
                return $acc + (float) ($v['amount'] ?? 0);
            }
            return $acc;
        }, 0.0) + array_reduce($db['memberLedgers'], function ($acc, $l) use ($today) {
            $d = $l['date'] ?? '';
            if (($l['entryType'] ?? '') === 'Loan EMI' && ($d === $today || $d === '2026-12-01')) {
                return $acc + (float) ($l['credit'] ?? 0);
            }
            return $acc;
        }, 0.0);

        $totalDeposits = array_reduce($db['deposits'], fn ($acc, $d) => ($d['status'] ?? '') === 'Active' ? $acc + (float) ($d['totalDeposited'] ?? 0) : $acc, 0.0);
        $totalSavings = array_reduce($db['savingsAccounts'], fn ($acc, $s) => ($s['status'] ?? '') === 'Active' ? $acc + (float) ($s['balance'] ?? 0) : $acc, 0.0);

        $maturityDueCount = count(array_filter($db['maturityRequests'], fn ($m) => in_array($m['status'] ?? '', ['Pending', 'Approved'], true)))
            + count(array_filter($db['deposits'], fn ($d) => ($d['status'] ?? '') === 'Active' && ($d['maturityDate'] ?? '') <= '2027-01-31'));

        $maturityDueAmount = array_reduce(
            $db['deposits'],
            fn ($acc, $d) => (($d['status'] ?? '') === 'Active' && ($d['maturityDate'] ?? '') <= '2027-01-31')
                ? $acc + (float) ($d['maturityAmount'] ?? 0)
                : $acc,
            0.0
        );

        $pendingApprovals = count(array_filter($db['mobileApprovals'], fn ($a) => ($a['status'] ?? '') === 'Pending'))
            + count(array_filter($db['loans'], fn ($l) => ($l['status'] ?? '') === 'Pending'))
            + count(array_filter($db['members'], fn ($m) => in_array($m['kycStatus'] ?? '', ['Uploaded', 'Pending'], true)))
            + count(array_filter($db['maturityRequests'], fn ($m) => ($m['status'] ?? '') === 'Pending'))
            + count(array_filter($db['savingsTransfers'], fn ($t) => ($t['status'] ?? '') === 'Pending'));

        $collectionTrends = [
            ['label' => 'Jul', 'emi' => 285000, 'deposit' => 190000, 'savings' => 112000],
            ['label' => 'Aug', 'emi' => 312000, 'deposit' => 215000, 'savings' => 128000],
            ['label' => 'Sep', 'emi' => 348000, 'deposit' => 230000, 'savings' => 141000],
            ['label' => 'Oct', 'emi' => 389000, 'deposit' => 268000, 'savings' => 155000],
            ['label' => 'Nov', 'emi' => 421000, 'deposit' => 295000, 'savings' => 169000],
            ['label' => 'Dec', 'emi' => 445000 + round($collectionsToday), 'deposit' => 310000, 'savings' => 173500],
        ];

        $loanDisbursement = [];
        foreach (['Personal Loan', 'Gold Loan', 'Group Loan'] as $category) {
            $matching = array_filter($db['loans'], fn ($l) => ($l['loanCategory'] ?? '') === $category);
            $valid = array_filter($matching, fn ($l) => ($l['status'] ?? '') !== 'Rejected');
            $loanDisbursement[] = [
                'category' => $category,
                'amount' => array_reduce($valid, fn ($a, $b) => $a + (float) ($b['principalAmount'] ?? 0), 0.0),
                'count' => count($matching),
            ];
        }

        $businessGrowth = [
            ['month' => 'Jul', 'aum' => 1120000, 'deposits' => 620000],
            ['month' => 'Aug', 'aum' => 1280000, 'deposits' => 710000],
            ['month' => 'Sep', 'aum' => 1410000, 'deposits' => 790000],
            ['month' => 'Oct', 'aum' => 1590000, 'deposits' => 860000],
            ['month' => 'Nov', 'aum' => 1780000, 'deposits' => 930000],
            ['month' => 'Dec', 'aum' => max(1950000, $activeLoansPortfolio + $totalDeposits + $totalSavings), 'deposits' => $totalDeposits + $totalSavings],
        ];

        return response()->json([
            'kpis' => [
                'totalMembers' => $totalMembers,
                'activeLoansCount' => $activeLoansCount,
                'activeLoansPortfolio' => $activeLoansPortfolio,
                'collectionsToday' => $collectionsToday,
                'totalDeposits' => $totalDeposits + $totalSavings,
                'maturityDueCount' => $maturityDueCount,
                'maturityDueAmount' => $maturityDueAmount,
                'pendingApprovals' => $pendingApprovals,
            ],
            'charts' => [
                'collectionTrends' => $collectionTrends,
                'loanDisbursement' => $loanDisbursement,
                'businessGrowth' => $businessGrowth,
            ],
        ]);
    }

    public function updateCompany(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $input = $request->all();
        $map = [
            'companyName' => 'company_name',
            'shortName' => 'short_name',
            'about' => 'about',
            'regNo' => 'reg_no',
            'pan' => 'pan',
            'tan' => 'tan',
            'gstin' => 'gstin',
            'category' => 'category',
            'companyClass' => 'company_class',
            'authCapital' => 'auth_capital',
            'paidUpCapital' => 'paid_up_capital',
            'stateOfRegn' => 'state_of_regn',
            'dateOfIncorporation' => 'date_of_incorporation',
            'address' => 'address',
            'email' => 'email',
            'phoneNo' => 'phone_no',
            'landLine' => 'land_line',
            'companyLogo' => 'company_logo',
            'signatory' => 'signatory',
            'loginLogo' => 'login_logo',
        ];

        $payload = ['updated_at' => now()];
        foreach ($map as $camel => $snake) {
            if (array_key_exists($camel, $input)) {
                $payload[$snake] = $input[$camel];
            } elseif (array_key_exists($snake, $input)) {
                $payload[$snake] = $input[$snake];
            }
        }

        $company = DB::table('companies')->first();
        if ($company) {
            DB::table('companies')->where('id', $company->id)->update($payload);
        } else {
            $payload['created_at'] = now();
            DB::table('companies')->insert($payload);
        }

        return response()->json($this->mapCompany(DB::table('companies')->first()));
    }

    public function indexCollection(string $name): JsonResponse
    {
        $this->ensureSeeded();
        $this->assertCollection($name);

        if ($this->isCoreCollection($name)) {
            $table = self::CORE_TABLE_MAP[$name];
            $rows = $name === 'ledgerMasters'
                ? DB::table($table)->orderBy('ledger_code')->get()
                : DB::table($table)->orderByDesc('id')->get();
            return response()->json($rows->map(fn ($row) => $this->mapCoreRow($name, $row))->values());
        }

        return response()->json($this->getKvItems($name));
    }

    public function storeCollection(Request $request, string $name): JsonResponse
    {
        $this->ensureSeeded();
        $this->assertCollection($name);

        $input = $request->all();
        if (empty($input['id'])) {
            $input['id'] = $this->makeId(substr($name, 0, 3));
        }

        // Auto-sequence codes if omitted
        if ($name === 'members' && empty($input['memberCode'])) {
            $input['memberCode'] = $this->nextCode('Member Code', 'MEM');
        } elseif ($name === 'collectors' && empty($input['collectorCode'])) {
            $input['collectorCode'] = $this->nextCode('Collector Code', 'COL');
        } elseif ($name === 'loans' && empty($input['loanNo'])) {
            $input['loanNo'] = $this->nextCode('Loan Account', 'LN');
        } elseif ($name === 'deposits' && empty($input['accountNo'])) {
            $input['accountNo'] = $this->nextCode('Deposit Account', 'DEP');
        } elseif ($name === 'savingsAccounts' && empty($input['accountNo'])) {
            $input['accountNo'] = $this->nextCode('Savings Account', 'SB');
        } elseif ($name === 'vouchers') {
            $amt = (float) ($input['amount'] ?? 0);
            if ($amt <= 0) {
                return response()->json(['error' => 'Voucher amount must be greater than zero'], 400);
            }
            if (empty($input['voucherNo'])) {
                $input['voucherNo'] = $this->nextCode('Voucher No', 'VCH');
            }
            $this->applyVoucherToLedgers(
                (string) ($input['debitLedger'] ?? ''),
                (string) ($input['creditLedger'] ?? ''),
                $amt
            );
        }

        if ($this->isCoreCollection($name)) {
            $table = self::CORE_TABLE_MAP[$name];
            $columns = $this->mapInputToDbColumns($name, $input);
            $columns['external_id'] = (string) $input['id'];
            $columns['created_at'] = now();
            $columns['updated_at'] = now();
            $id = DB::table($table)->insertGetId($columns);
            return response()->json($this->mapCoreRow($name, DB::table($table)->find($id)), 201);
        }

        $created = $this->prependKvItem($name, $input);
        return response()->json($created, 201);
    }

    public function updateCollection(Request $request, string $name, string $id): JsonResponse
    {
        $this->ensureSeeded();
        $this->assertCollection($name);

        $input = $request->all();
        if ($this->isCoreCollection($name)) {
            $table = self::CORE_TABLE_MAP[$name];
            $row = $this->findCoreRow($table, $id);
            if (!$row) {
                return response()->json(['error' => 'Record not found'], 404);
            }
            $columns = $this->mapInputToDbColumns($name, $input);
            unset($columns['external_id']);
            $columns['updated_at'] = now();
            DB::table($table)->where('id', $row->id)->update($columns);
            return response()->json($this->mapCoreRow($name, DB::table($table)->find($row->id)));
        }

        $updated = $this->updateKvItem($name, $id, $input);
        if (!$updated) {
            return response()->json(['error' => 'Record not found'], 404);
        }
        return response()->json($updated);
    }

    public function destroyCollection(string $name, string $id): JsonResponse
    {
        $this->ensureSeeded();
        $this->assertCollection($name);

        if ($this->isCoreCollection($name)) {
            $table = self::CORE_TABLE_MAP[$name];
            $row = $this->findCoreRow($table, $id);
            if (!$row) {
                return response()->json(['error' => 'Record not found'], 404);
            }
            $mapped = $this->mapCoreRow($name, $row);
            DB::table($table)->where('id', $row->id)->delete();
            return response()->json(['deleted' => $mapped]);
        }

        $row = DB::table('erp_collection_records')
            ->where('collection_key', $name)
            ->where('record_id', $id)
            ->first();
        if (!$row) {
            return response()->json(['error' => 'Record not found'], 404);
        }
        $deleted = json_decode((string) $row->payload, true);
        DB::table('erp_collection_records')->where('id', $row->id)->delete();
        return response()->json(['deleted' => $deleted]);
    }

    public function cibilCheck(string $id): JsonResponse
    {
        $this->ensureSeeded();
        $member = $this->findCoreRow('members', $id);
        if (!$member) {
            return response()->json(['error' => 'Member not found'], 404);
        }

        $seed = array_sum(array_map('ord', str_split((string) $member->member_code)));
        $score = 650 + ($seed % 185);
        $remarks = $score >= 750
            ? 'Prime Tier — Eligible for expedited sanction & base ROI'
            : ($score >= 700
                ? 'Standard Tier — Approved subject to income/gold collateral check'
                : 'Sub-Prime Watch — Co-applicant or gold collateral mandatory');

        DB::table('members')->where('id', $member->id)->update([
            'cibil_score' => $score,
            'cibil_checked_at' => now()->toDateString(),
            'cibil_remarks' => $remarks,
            'updated_at' => now(),
        ]);

        return response()->json($this->mapCoreRow('members', DB::table('members')->find($member->id)));
    }

    public function postMemberLedger(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $memberId = (string) $request->input('memberId', '');
        $member = $this->findCoreRow('members', $memberId);
        if (!$member) {
            return response()->json(['error' => 'Member not found'], 404);
        }

        $dAmt = (float) $request->input('debit', 0);
        $cAmt = (float) $request->input('credit', 0);
        $newBalance = max(0.0, (float) $member->cd_balance + $cAmt - $dAmt);

        DB::table('members')->where('id', $member->id)->update([
            'cd_balance' => $newBalance,
            'updated_at' => now(),
        ]);

        $voucherNo = $this->nextCode('Voucher No', 'VCH');
        $entry = $this->prependKvItem('memberLedgers', [
            'id' => $this->makeId('ml'),
            'date' => (string) ($request->input('date') ?: now()->toDateString()),
            'memberId' => (string) ($member->external_id ?? $member->id),
            'memberCode' => (string) $member->member_code,
            'memberName' => (string) $member->full_name,
            'branchName' => (string) ($member->branch_name ?? ''),
            'entryType' => (string) ($request->input('entryType') ?: 'Ledger Entry'),
            'particulars' => (string) ($request->input('particulars') ?: 'Manual Ledger Posting'),
            'debit' => $dAmt,
            'credit' => $cAmt,
            'balance' => $newBalance,
            'voucherNo' => $voucherNo,
        ]);

        return response()->json($entry, 201);
    }

    public function generateCdInterest(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $rate = (float) ($request->input('ratePercent', 6.5));
        $today = now()->toDateString();
        $created = [];

        $members = DB::table('members')->where('status', 'Active')->where('cd_balance', '>', 0)->get();
        foreach ($members as $member) {
            $interest = round((((float) $member->cd_balance) * ($rate / 100.0)) / 4.0);
            if ($interest <= 0) {
                continue;
            }
            $nextBalance = (float) $member->cd_balance + $interest;
            DB::table('members')->where('id', $member->id)->update([
                'cd_balance' => $nextBalance,
                'updated_at' => now(),
            ]);

            $memberExtId = (string) ($member->external_id ?? $member->id);
            $cdTxn = $this->prependKvItem('cdTransactions', [
                'id' => $this->makeId('cd'),
                'date' => $today,
                'memberId' => $memberExtId,
                'memberCode' => (string) $member->member_code,
                'memberName' => (string) $member->full_name,
                'type' => 'Interest Credit',
                'amount' => $interest,
                'ratePercent' => $rate,
                'balanceAfter' => $nextBalance,
                'remarks' => "Quarterly CD Interest Batch @ {$rate}%",
            ]);

            $this->prependKvItem('memberLedgers', [
                'id' => $this->makeId('ml'),
                'date' => $today,
                'memberId' => $memberExtId,
                'memberCode' => (string) $member->member_code,
                'memberName' => (string) $member->full_name,
                'branchName' => (string) ($member->branch_name ?? ''),
                'entryType' => 'CD Interest',
                'particulars' => "CD Interest @ {$rate}% p.a.",
                'debit' => 0,
                'credit' => $interest,
                'balance' => $nextBalance,
                'voucherNo' => $this->nextCode('Voucher No', 'VCH'),
            ]);

            $created[] = $cdTxn;
        }

        return response()->json([
            'generatedCount' => count($created),
            'transactions' => $created,
        ]);
    }

    public function withdrawCd(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $member = $this->findCoreRow('members', (string) $request->input('memberId', ''));
        if (!$member) {
            return response()->json(['error' => 'Member not found'], 404);
        }

        $amt = (float) $request->input('amount', 0);
        if ($amt <= 0 || $amt > (float) $member->cd_balance) {
            return response()->json(['error' => 'Invalid withdrawal amount or insufficient CD balance'], 400);
        }

        $today = now()->toDateString();
        $nextBalance = (float) $member->cd_balance - $amt;
        $remarks = (string) ($request->input('remarks') ?: 'Compulsory Deposit Withdrawal');
        $memberExtId = (string) ($member->external_id ?? $member->id);

        DB::table('members')->where('id', $member->id)->update([
            'cd_balance' => $nextBalance,
            'updated_at' => now(),
        ]);

        $cdTxn = $this->prependKvItem('cdTransactions', [
            'id' => $this->makeId('cd'),
            'date' => $today,
            'memberId' => $memberExtId,
            'memberCode' => (string) $member->member_code,
            'memberName' => (string) $member->full_name,
            'type' => 'Withdrawal',
            'amount' => $amt,
            'ratePercent' => 0,
            'balanceAfter' => $nextBalance,
            'remarks' => $remarks,
        ]);

        $this->prependKvItem('memberLedgers', [
            'id' => $this->makeId('ml'),
            'date' => $today,
            'memberId' => $memberExtId,
            'memberCode' => (string) $member->member_code,
            'memberName' => (string) $member->full_name,
            'branchName' => (string) ($member->branch_name ?? ''),
            'entryType' => 'CD Withdrawal',
            'particulars' => $remarks,
            'debit' => $amt,
            'credit' => 0,
            'balance' => $nextBalance,
            'voucherNo' => $this->nextCode('Voucher No', 'VCH'),
        ]);

        return response()->json($cdTxn, 201);
    }

    public function approveLoan(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();
        $loan = $this->findCoreRow('loans', $id);
        if (!$loan) {
            return response()->json(['error' => 'Loan not found'], 404);
        }

        $status = $request->input('decision') === 'Reject' ? 'Rejected' : 'Approved';
        DB::table('loans')->where('id', $loan->id)->update(['status' => $status, 'updated_at' => now()]);

        return response()->json($this->mapCoreRow('loans', DB::table('loans')->find($loan->id)));
    }

    public function disburseLoan(string $id): JsonResponse
    {
        $this->ensureSeeded();

        return DB::transaction(function () use ($id) {
            $loan = $this->findCoreRowForUpdate('loans', $id);
            if (!$loan) {
                return response()->json(['error' => 'Loan not found'], 404);
            }

            $today = now()->toDateString();
            DB::table('loans')->where('id', $loan->id)->update([
                'status' => 'Active',
                'disburse_date' => $today,
                'updated_at' => now(),
            ]);

            if (!empty($loan->locker_no)) {
                $lockerRow = DB::table('erp_collection_records')
                    ->where('collection_key', 'lockers')
                    ->get()
                    ->first(function ($r) use ($loan) {
                        $decoded = json_decode((string) $r->payload, true);
                        return is_array($decoded) && ($decoded['lockerNo'] ?? null) === $loan->locker_no;
                    });
                if ($lockerRow) {
                    $locker = json_decode((string) $lockerRow->payload, true);
                    $occupied = min((int) ($locker['capacityPackets'] ?? 0), ((int) ($locker['occupiedPackets'] ?? 0)) + 1);
                    $locker['occupiedPackets'] = $occupied;
                    if ($occupied >= (int) ($locker['capacityPackets'] ?? 0)) {
                        $locker['status'] = 'Full';
                    }
                    DB::table('erp_collection_records')->where('id', $lockerRow->id)->update([
                        'payload' => json_encode($locker, JSON_UNESCAPED_UNICODE),
                        'updated_at' => now(),
                    ]);
                }
            }

            $this->postDoubleEntryVoucher(
                $this->nextCode('Voucher No', 'PMT'),
                'Payment',
                (string) ($loan->branch_name ?? 'Mumbai Corporate HQ'),
                'Retail & Gold Loan Principal',
                'HDFC Current Account',
                (float) $loan->principal_amount,
                'Bank',
                "Loan Disbursement {$loan->loan_no} to {$loan->member_name}",
                $today
            );

            return response()->json($this->mapCoreRow('loans', DB::table('loans')->find($loan->id)));
        });
    }

    public function collectLoanEmi(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();

        return DB::transaction(function () use ($request, $id) {
            $loan = $this->findCoreRowForUpdate('loans', $id);
            if (!$loan) {
                return response()->json(['error' => 'Loan not found'], 404);
            }

            $payAmt = (float) ($request->input('amount') ?? $loan->emi_amount);
            if ($payAmt <= 0) {
                return response()->json(['error' => 'EMI collection amount must be greater than zero'], 400);
            }

            $today = now()->toDateString();
            $nextPaid = (int) $loan->paid_emis + 1;
            $remaining = max(0.0, (float) $loan->outstanding_amount - $payAmt);

            DB::table('loans')->where('id', $loan->id)->update([
                'paid_emis' => $nextPaid,
                'outstanding_amount' => $remaining,
                'overdue_days' => 0,
                'status' => $remaining === 0.0 ? 'Closed' : $loan->status,
                'updated_at' => now(),
            ]);

            $voucherNo = $this->nextCode('Voucher No', 'RCT');
            $this->postDoubleEntryVoucher(
                $voucherNo,
                'Receipt',
                (string) ($loan->branch_name ?? 'Mumbai Corporate HQ'),
                'Cash in Hand - Head Office',
                'Retail & Gold Loan Principal',
                $payAmt,
                (string) $request->input('mode', 'Cash'),
                "EMI #{$nextPaid} collected for {$loan->loan_no} ({$loan->member_name})",
                $today
            );

            $this->prependKvItem('memberLedgers', [
                'id' => $this->makeId('ml'),
                'date' => $today,
                'memberId' => (string) $loan->member_id,
                'memberCode' => (string) ($loan->member_code ?? ''),
                'memberName' => (string) ($loan->member_name ?? ''),
                'branchName' => (string) ($loan->branch_name ?? ''),
                'entryType' => 'Loan EMI',
                'particulars' => "EMI #{$nextPaid} for {$loan->loan_no}",
                'debit' => 0,
                'credit' => $payAmt,
                'balance' => $remaining,
                'voucherNo' => $voucherNo,
            ]);

            return response()->json($this->mapCoreRow('loans', DB::table('loans')->find($loan->id)));
        });
    }

    public function settleLoan(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();

        return DB::transaction(function () use ($request, $id) {
            $loan = $this->findCoreRowForUpdate('loans', $id);
            if (!$loan) {
                return response()->json(['error' => 'Loan not found'], 404);
            }

            $waiver = max(0.0, (float) $request->input('waiverAmount', 0));
            $settled = max(0.0, (float) $loan->outstanding_amount - $waiver);
            $today = now()->toDateString();

            DB::table('loans')->where('id', $loan->id)->update([
                'outstanding_amount' => 0,
                'overdue_days' => 0,
                'status' => 'Closed',
                'updated_at' => now(),
            ]);

            if (!empty($loan->locker_no)) {
                $lockerRow = DB::table('erp_collection_records')
                    ->where('collection_key', 'lockers')
                    ->get()
                    ->first(function ($r) use ($loan) {
                        $decoded = json_decode((string) $r->payload, true);
                        return is_array($decoded) && ($decoded['lockerNo'] ?? null) === $loan->locker_no;
                    });
                if ($lockerRow) {
                    $locker = json_decode((string) $lockerRow->payload, true);
                    if ((int) ($locker['occupiedPackets'] ?? 0) > 0) {
                        $locker['occupiedPackets'] = ((int) $locker['occupiedPackets']) - 1;
                        $locker['status'] = 'Available';
                        DB::table('erp_collection_records')->where('id', $lockerRow->id)->update([
                            'payload' => json_encode($locker, JSON_UNESCAPED_UNICODE),
                            'updated_at' => now(),
                        ]);
                    }
                }
            }

            $this->postDoubleEntryVoucher(
                $this->nextCode('Voucher No', 'RCT'),
                'Receipt',
                (string) ($loan->branch_name ?? 'Mumbai Corporate HQ'),
                'HDFC Current Account',
                'Retail & Gold Loan Principal',
                $settled,
                'Bank',
                "Full Foreclosure & Settlement for {$loan->loan_no} (Waiver: ₹{$waiver})",
                $today
            );

            return response()->json($this->mapCoreRow('loans', DB::table('loans')->find($loan->id)));
        });
    }

    public function collectGroupEmi(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $loanIds = $request->input('loanIds', []);
        if (!is_array($loanIds)) {
            $loanIds = [];
        }

        return DB::transaction(function () use ($loanIds) {
            $today = now()->toDateString();
            $totalCollected = 0.0;
            $count = 0;

            foreach ($loanIds as $id) {
                $loan = $this->findCoreRowForUpdate('loans', (string) $id);
                if (!$loan || $loan->status !== 'Active') {
                    continue;
                }
                $payAmt = min((float) $loan->emi_amount, (float) $loan->outstanding_amount);
                $nextPaid = (int) $loan->paid_emis + 1;
                $remaining = max(0.0, (float) $loan->outstanding_amount - $payAmt);

                DB::table('loans')->where('id', $loan->id)->update([
                    'paid_emis' => $nextPaid,
                    'outstanding_amount' => $remaining,
                    'overdue_days' => 0,
                    'status' => $remaining === 0.0 ? 'Closed' : $loan->status,
                    'updated_at' => now(),
                ]);

                $totalCollected += $payAmt;
                $count += 1;

                $this->prependKvItem('memberLedgers', [
                    'id' => $this->makeId('ml'),
                    'date' => $today,
                    'memberId' => (string) $loan->member_id,
                    'memberCode' => (string) ($loan->member_code ?? ''),
                    'memberName' => (string) ($loan->member_name ?? ''),
                    'branchName' => (string) ($loan->branch_name ?? ''),
                    'entryType' => 'Loan EMI',
                    'particulars' => "Group EMI #{$nextPaid} for {$loan->loan_no}",
                    'debit' => 0,
                    'credit' => $payAmt,
                    'balance' => $remaining,
                    'voucherNo' => $this->nextCode('Voucher No', 'RCT'),
                ]);
            }

            if ($totalCollected > 0) {
                $this->postDoubleEntryVoucher(
                    $this->nextCode('Voucher No', 'RCT'),
                    'Receipt',
                    'Mumbai Corporate HQ',
                    'Cash in Hand - Head Office',
                    'Retail & Gold Loan Principal',
                    $totalCollected,
                    'Cash',
                    "Group Center EMI Batch ({$count} accounts)",
                    $today
                );
            }

            return response()->json([
                'count' => $count,
                'totalCollected' => $totalCollected,
            ]);
        });
    }

    public function calculateDeposit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => 'required|in:FD,RD,DRD,DD,MIS',
            'frequency' => 'nullable|in:Monthly,Weekly,Daily,Lump Sum',
            'payout_mode' => 'nullable|in:Cumulative,On Maturity,Monthly Payout,Quarterly Payout',
            'amount' => 'required|numeric|min:1',
            'tenure_months' => 'required|integer|min:1|max:240',
            'roi_percent' => 'required|numeric|min:0|max:50',
        ]);

        $frequency = $data['frequency'] ?? DepositCalculator::defaultFrequency($data['type']);
        $projection = DepositCalculator::project(
            $data['type'],
            $frequency,
            $data['payout_mode'] ?? 'On Maturity',
            (float) $data['amount'],
            (int) $data['tenure_months'],
            (float) $data['roi_percent']
        );

        return response()->json($projection);
    }

    public function decideMaturity(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();
        $row = DB::table('erp_collection_records')
            ->where('collection_key', 'maturityRequests')
            ->where('record_id', $id)
            ->first();

        if (!$row) {
            return response()->json(['error' => 'Maturity request not found'], 404);
        }

        $maturity = json_decode((string) $row->payload, true);
        $action = (string) $request->input('action', '');
        $today = now()->toDateString();

        if ($action === 'Approve') {
            $maturity['status'] = 'Approved';
        } elseif ($action === 'Reject') {
            $maturity['status'] = 'Rejected';
        } elseif ($action === 'Pay') {
            $maturity['status'] = 'Paid';
            $maturity['paymentMode'] = (string) ($request->input('paymentMode') ?: 'Bank Transfer');
            $maturity['paymentDate'] = $today;

            $dep = DB::table('deposits')
                ->where('external_id', $maturity['depositId'] ?? '')
                ->orWhere('account_no', $maturity['accountNo'] ?? '')
                ->first();
            if ($dep) {
                DB::table('deposits')->where('id', $dep->id)->update([
                    'status' => ($maturity['requestType'] ?? '') === 'Pre-Maturity' ? 'Pre-Matured' : 'Matured',
                    'updated_at' => now(),
                ]);
            }

            $this->postDoubleEntryVoucher(
                $this->nextCode('Voucher No', 'PMT'),
                'Payment',
                (string) ($maturity['branchName'] ?? 'Mumbai Corporate HQ'),
                'Member Fixed & RD Deposits',
                'HDFC Current Account',
                (float) ($maturity['netPayable'] ?? 0),
                'Bank',
                "Maturity Payout {$maturity['requestNo']} for {$maturity['accountNo']} ({$maturity['memberName']})",
                $today
            );
        }

        DB::table('erp_collection_records')->where('id', $row->id)->update([
            'payload' => json_encode($maturity, JSON_UNESCAPED_UNICODE),
            'updated_at' => now(),
        ]);

        return response()->json($maturity);
    }

    public function savingsTransaction(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $amt = (float) $request->input('amount', 0);
        if ($amt <= 0) {
            return response()->json(['error' => 'Transaction amount must be greater than zero'], 400);
        }

        $accountId = (string) $request->input('accountId', '');
        $type = (string) $request->input('type', '');
        if (!in_array($type, ['Deposit', 'Withdrawal'], true)) {
            return response()->json(['error' => 'Invalid transaction type'], 400);
        }

        return DB::transaction(function () use ($request, $accountId, $type, $amt) {
            $acct = $this->findCoreRowForUpdate('savings_accounts', $accountId);
            if (!$acct) {
                return response()->json(['error' => 'Savings account not found'], 404);
            }
            if ($acct->status !== 'Active') {
                return response()->json(['error' => 'Account is not active'], 400);
            }
            if ($type === 'Withdrawal' && $amt > (float) $acct->balance) {
                return response()->json(['error' => 'Insufficient savings balance'], 400);
            }

            $newBalance = $type === 'Withdrawal'
                ? (float) $acct->balance - $amt
                : (float) $acct->balance + $amt;

            DB::table('savings_accounts')->where('id', $acct->id)->update([
                'balance' => $newBalance,
                'updated_at' => now(),
            ]);

            $today = now()->toDateString();
            $mode = (string) ($request->input('mode') ?: 'Cash');
            $remarks = (string) ($request->input('remarks') ?: "{$type} via Branch Desk");

            $txn = $this->prependKvItem('savingsTransactions', [
                'id' => $this->makeId('sbt'),
                'date' => $today,
                'accountId' => (string) ($acct->external_id ?? $acct->id),
                'accountNo' => (string) $acct->account_no,
                'memberName' => (string) ($acct->member_name ?? ''),
                'type' => $type,
                'amount' => $amt,
                'balanceAfter' => $newBalance,
                'mode' => $mode,
                'remarks' => $remarks,
            ]);

            $this->postDoubleEntryVoucher(
                $this->nextCode('Voucher No', $type === 'Deposit' ? 'RCT' : 'PMT'),
                $type === 'Deposit' ? 'Receipt' : 'Payment',
                (string) ($acct->branch_name ?? 'Mumbai Corporate HQ'),
                $type === 'Deposit' ? 'Cash in Hand - Head Office' : 'Member Savings Balances',
                $type === 'Deposit' ? 'Member Savings Balances' : 'Cash in Hand - Head Office',
                $amt,
                $mode === 'NEFT/IMPS' ? 'Bank' : 'Cash',
                "Savings {$type} on {$acct->account_no} ({$acct->member_name})",
                $today
            );

            return response()->json($txn, 201);
        });
    }

    public function decideSavingsTransfer(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();

        return DB::transaction(function () use ($request, $id) {
            $row = DB::table('erp_collection_records')
                ->where('collection_key', 'savingsTransfers')
                ->where('record_id', $id)
                ->lockForUpdate()
                ->first();

            if (!$row) {
                return response()->json(['error' => 'Transfer requisition not found'], 404);
            }

            $trf = json_decode((string) $row->payload, true);
            if ($request->input('decision') === 'Reject') {
                $trf['status'] = 'Rejected';
                DB::table('erp_collection_records')->where('id', $row->id)->update([
                    'payload' => json_encode($trf, JSON_UNESCAPED_UNICODE),
                    'updated_at' => now(),
                ]);
                return response()->json($trf);
            }

            $fromAcct = DB::table('savings_accounts')->where('account_no', $trf['fromAccountNo'] ?? '')->lockForUpdate()->first();
            $toAcct = DB::table('savings_accounts')->where('account_no', $trf['toAccountNo'] ?? '')->lockForUpdate()->first();

            if (!$fromAcct || !$toAcct) {
                return response()->json(['error' => 'Source or destination account not found'], 404);
            }

            $amt = (float) ($trf['amount'] ?? 0);
            if ((float) $fromAcct->balance < $amt) {
                return response()->json(['error' => 'Insufficient balance in source account'], 400);
            }

            $fromNext = (float) $fromAcct->balance - $amt;
            $toNext = (float) $toAcct->balance + $amt;
            $today = now()->toDateString();

            DB::table('savings_accounts')->where('id', $fromAcct->id)->update(['balance' => $fromNext, 'updated_at' => now()]);
            DB::table('savings_accounts')->where('id', $toAcct->id)->update(['balance' => $toNext, 'updated_at' => now()]);

            $trf['status'] = 'Approved';
            DB::table('erp_collection_records')->where('id', $row->id)->update([
                'payload' => json_encode($trf, JSON_UNESCAPED_UNICODE),
                'updated_at' => now(),
            ]);

            $this->prependKvItem('savingsTransactions', [
                'id' => $this->makeId('sbt'),
                'date' => $today,
                'accountId' => (string) ($toAcct->external_id ?? $toAcct->id),
                'accountNo' => (string) $toAcct->account_no,
                'memberName' => (string) ($toAcct->member_name ?? ''),
                'type' => 'Transfer In',
                'amount' => $amt,
                'balanceAfter' => $toNext,
                'mode' => 'Internal',
                'remarks' => "Transfer from {$fromAcct->account_no} ({$trf['requisitionNo']})",
            ]);

            $this->prependKvItem('savingsTransactions', [
                'id' => $this->makeId('sbt'),
                'date' => $today,
                'accountId' => (string) ($fromAcct->external_id ?? $fromAcct->id),
                'accountNo' => (string) $fromAcct->account_no,
                'memberName' => (string) ($fromAcct->member_name ?? ''),
                'type' => 'Transfer Out',
                'amount' => $amt,
                'balanceAfter' => $fromNext,
                'mode' => 'Internal',
                'remarks' => "Transfer to {$toAcct->account_no} ({$trf['requisitionNo']})",
            ]);

            return response()->json($trf);
        });
    }

    public function decideMobileApproval(Request $request, string $id): JsonResponse
    {
        $this->ensureSeeded();
        $row = DB::table('erp_collection_records')
            ->where('collection_key', 'mobileApprovals')
            ->where('record_id', $id)
            ->first();

        if (!$row) {
            return response()->json(['error' => 'Approval request not found'], 404);
        }

        $item = json_decode((string) $row->payload, true);
        $decision = (string) $request->input('decision', 'Approve');
        $item['status'] = $decision === 'Reject' ? 'Rejected' : 'Approved';
        $today = now()->toDateString();

        if ($item['status'] === 'Approved') {
            $branch = DB::table('branches')->where('branch_name', $item['branchName'] ?? '')->first()
                ?? DB::table('branches')->first();

            if (($item['category'] ?? '') === 'Member Joining') {
                $emailSlug = strtolower(preg_replace('/\s+/', '.', trim((string) ($item['memberName'] ?? 'member'))));
                DB::table('members')->insert([
                    'external_id' => $this->makeId('mem'),
                    'member_code' => $this->nextCode('Member Code', 'MEM'),
                    'full_name' => (string) $item['memberName'],
                    'guardian_name' => 'Verified via Mobile KYC',
                    'dob' => '1992-01-15',
                    'gender' => 'Male',
                    'mobile' => '9820012345',
                    'email' => "{$emailSlug}@example.in",
                    'address' => $branch->branch_address ?? 'Branch Area',
                    'city' => $branch->city ?? 'Mumbai',
                    'state' => $branch->state ?? 'Maharashtra',
                    'branch_id' => (string) ($branch->external_id ?? $branch->id ?? 'br-1'),
                    'branch_name' => (string) ($branch->branch_name ?? 'Mumbai Corporate HQ'),
                    'collector_id' => 'col-1',
                    'collector_name' => (string) ($item['submittedBy'] ?? 'Field Collector'),
                    'occupation' => 'Self-Employed Artisan / Tailor',
                    'nominee_name' => 'Family Nominee',
                    'nominee_relation' => 'Spouse',
                    'joining_date' => $today,
                    'kyc_status' => 'Approved',
                    'aadhaar_no' => 'XXXX-XXXX-8291',
                    'pan_no' => 'MOBPK8291A',
                    'photo_url' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg',
                    'cibil_score' => null,
                    'cibil_checked_at' => null,
                    'cibil_remarks' => null,
                    'cd_balance' => (float) ($item['amount'] ?? 0),
                    'share_count' => 10,
                    'status' => 'Active',
                    'block_reason' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } elseif (($item['category'] ?? '') === 'Collector Joining') {
                $emailSlug = strtolower(preg_replace('/\s+/', '.', trim((string) ($item['memberName'] ?? 'collector'))));
                $this->prependKvItem('collectors', [
                    'id' => $this->makeId('col'),
                    'collectorCode' => $this->nextCode('Collector Code', 'COL'),
                    'fullName' => (string) $item['memberName'],
                    'mobile' => '9823009911',
                    'email' => "{$emailSlug}@fortressfinance.in",
                    'branchId' => (string) ($branch->external_id ?? $branch->id ?? 'br-1'),
                    'branchName' => (string) ($branch->branch_name ?? 'Mumbai Corporate HQ'),
                    'rankLevel' => 1,
                    'rankName' => 'Field Advisor',
                    'sponsorId' => 'col-2',
                    'sponsorName' => (string) ($item['submittedBy'] ?? 'HO Direct'),
                    'joiningDate' => $today,
                    'totalBusiness' => 0,
                    'selfCollection' => 0,
                    'photoUrl' => '/src/assets/images/avatar_field_collector_1796121739023.jpg',
                    'status' => 'Active',
                ]);
            } elseif ((float) ($item['amount'] ?? 0) > 0) {
                $this->postDoubleEntryVoucher(
                    $this->nextCode('Voucher No', 'RCT'),
                    'Receipt',
                    (string) ($item['branchName'] ?? 'Mumbai Corporate HQ'),
                    'Cash in Hand - Head Office',
                    'Loan Interest Earned',
                    (float) $item['amount'],
                    'Cash',
                    "Mobile App Approved ({$item['requestCode']}): {$item['details']}",
                    $today
                );
            }
        }

        DB::table('erp_collection_records')->where('id', $row->id)->update([
            'payload' => json_encode($item, JSON_UNESCAPED_UNICODE),
            'updated_at' => now(),
        ]);

        return response()->json($item);
    }

    public function allotShares(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $memberId = (string) $request->input('memberId', '');
        $count = (int) $request->input('numShares', 0);
        $face = (float) ($request->input('faceValuePerShare') ?: 100);

        if ($count <= 0) {
            return response()->json(['error' => 'Number of shares must be positive'], 400);
        }

        return DB::transaction(function () use ($memberId, $count, $face) {
            $member = $this->findCoreRowForUpdate('members', $memberId);
            if (!$member) {
                return response()->json(['error' => 'Member not found'], 404);
            }

            $metaValue = DB::table('erp_meta')->where('meta_key', 'nextDistinctiveNo')->lockForUpdate()->value('meta_value');
            $from = $metaValue !== null ? (int) $metaValue : ((int) (DB::table('shares')->max('distinctive_to') ?? 10070) + 1);
            $to = $from + $count - 1;

            DB::table('erp_meta')->updateOrInsert(
                ['meta_key' => 'nextDistinctiveNo'],
                ['meta_value' => (string) ($to + 1), 'updated_at' => now()]
            );

            DB::table('members')->where('id', $member->id)->increment('share_count', $count);

            $certIndex = DB::table('shares')->count() + 1;
            $externalId = $this->makeId('shr');
            $id = DB::table('shares')->insertGetId([
                'external_id' => $externalId,
                'folio_no' => sprintf('FOL-%03d', $certIndex),
                'certificate_no' => sprintf('SC-2026-%04d', $certIndex),
                'member_id' => (string) ($member->external_id ?? $member->id),
                'member_code' => (string) $member->member_code,
                'member_name' => (string) $member->full_name,
                'allotment_date' => now()->toDateString(),
                'num_shares' => $count,
                'face_value_per_share' => $face,
                'total_value' => $count * $face,
                'distinctive_from' => $from,
                'distinctive_to' => $to,
                'status' => 'Active',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json($this->mapCoreRow('shares', DB::table('shares')->find($id)), 201);
        });
    }

    public function resetDemo(): JsonResponse
    {
        ErpSeedData::seed(true);
        return response()->json($this->buildBootstrapArray());
    }

    public function authStatus(): JsonResponse
    {
        $this->ensureSeeded();
        $company = $this->mapCompany(DB::table('companies')->first());

        $branches = DB::table('branches')
            ->where('status', 'Active')
            ->get()
            ->map(fn ($b) => [
                'id' => (string) ($b->external_id ?? $b->id),
                'branchCode' => (string) $b->branch_code,
                'branchName' => (string) $b->branch_name,
            ])
            ->values()
            ->all();

        $financeYears = DB::table('finance_years')
            ->get()
            ->map(fn ($f) => [
                'id' => (string) ($f->external_id ?? $f->id),
                'financialYear' => (string) $f->financial_year,
                'status' => (string) $f->status,
            ])
            ->values()
            ->all();

        $systemUsers = array_values(array_filter(
            $this->getKvItems('systemUsers'),
            fn ($u) => ($u['status'] ?? '') === 'Active'
        ));
        $appUsers = array_slice(array_values(array_filter(
            $this->getKvItems('appUsers'),
            fn ($u) => ($u['deviceStatus'] ?? '') === 'Active' && ($u['role'] ?? '') === 'Collector'
        )), 0, 2);

        $users = array_merge(
            array_map(fn ($u) => [
                'username' => (string) $u['username'],
                'fullName' => (string) $u['fullName'],
                'accessType' => (string) $u['accessType'],
                'branchName' => (string) ($u['branchName'] ?? ''),
            ], $systemUsers),
            array_map(fn ($u) => [
                'username' => (string) $u['username'],
                'fullName' => (string) $u['fullName'],
                'accessType' => (string) $u['role'],
                'branchName' => (string) ($u['branchName'] ?? ''),
            ], $appUsers)
        );

        return response()->json([
            'authConfigured' => ErpAuthService::authConfigured(),
            'envPasscodeActive' => ErpAuthService::envPasscode() !== '',
            'company' => [
                'companyName' => $company['companyName'] ?? 'Fortress Institutional Finance Ltd.',
                'shortName' => $company['shortName'] ?? 'FORTRESS NBFC',
                'about' => $company['about'] ?? '',
                'regNo' => $company['regNo'] ?? '',
                'category' => $company['category'] ?? '',
                'companyLogo' => $company['companyLogo'] ?? '',
                'loginLogo' => $company['loginLogo'] ?? '',
            ],
            'branches' => $branches,
            'financeYears' => $financeYears,
            'users' => $users,
        ]);
    }

    public function authSetup(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        if (ErpAuthService::authConfigured()) {
            return response()->json(['error' => 'Workspace passcode is already configured. Please sign in.'], 409);
        }

        $password = (string) $request->input('password', '');
        if (strlen(trim($password)) < 6) {
            return response()->json(['error' => 'Passcode must be at least 6 characters.'], 400);
        }

        $username = (string) $request->input('username', 'admin.rajesh');
        $profile = ErpAuthService::resolveUserProfile(
            $username,
            $request->input('branchName'),
            $request->input('financialYear')
        );
        if (!$profile) {
            return response()->json(['error' => 'Selected user profile was not found.'], 404);
        }

        ErpAuthService::claimPasscode($password);
        $token = ErpAuthService::signToken($profile);

        return response()->json(['token' => $token, 'user' => $profile], 201);
    }

    public function authLogin(Request $request): JsonResponse
    {
        $this->ensureSeeded();
        $username = trim((string) $request->input('username', ''));
        $password = (string) $request->input('password', '');
        if ($username === '' || $password === '') {
            return response()->json(['error' => 'Username and password are required.'], 400);
        }

        $profile = ErpAuthService::resolveUserProfile(
            $username,
            $request->input('branchName'),
            $request->input('financialYear')
        );
        if (!$profile) {
            return response()->json(['error' => 'Invalid user ID or inactive account.'], 401);
        }

        if (!ErpAuthService::authConfigured()) {
            return response()->json(['error' => 'Workspace passcode is not initialized. Complete first-run setup first.'], 403);
        }

        if (!ErpAuthService::verifyCredentials($password)) {
            return response()->json(['error' => 'Invalid password.'], 401);
        }

        return response()->json([
            'token' => ErpAuthService::signToken($profile),
            'user' => $profile,
        ]);
    }

    public function authMe(Request $request): JsonResponse
    {
        $header = (string) $request->header('Authorization', '');
        $token = str_starts_with($header, 'Bearer ') ? trim(substr($header, 7)) : '';
        $user = $token !== '' ? ErpAuthService::verifyToken($token) : null;
        if (!$user) {
            return response()->json(['error' => 'Authentication required.'], 401);
        }
        return response()->json(['user' => $user]);
    }

    public function authLogout(): JsonResponse
    {
        return response()->json(['ok' => true]);
    }
}
