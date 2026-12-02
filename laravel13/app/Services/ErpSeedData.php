<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class ErpSeedData
{
    public static function seed(bool $reset = false): void
    {
        if ($reset) {
            DB::table('erp_collection_records')->delete();
            DB::table('erp_meta')->delete();
            DB::table('shares')->delete();
            DB::table('vouchers')->delete();
            DB::table('ledger_masters')->delete();
            DB::table('savings_accounts')->delete();
            DB::table('loans')->delete();
            DB::table('deposits')->delete();
            DB::table('members')->delete();
            DB::table('dep_schemes')->delete();
            DB::table('finance_years')->delete();
            DB::table('branches')->delete();
            DB::table('companies')->delete();
        }

        if (DB::table('companies')->exists()) {
            return;
        }

        $now = now();
        $today = '2026-12-01';

        DB::table('companies')->insert([
            'company_name' => 'Fortress Institutional Finance Ltd.',
            'short_name' => 'FORTRESS NBFC',
            'about' => 'RBI-registered Systemically Important Non-Deposit Accepting & Micro-Credit NBFC serving retail, gold-backed, and community group lending across Western & Northern India.',
            'reg_no' => 'N-13.02489',
            'pan' => 'AABCF8492K',
            'tan' => 'MUMF19284C',
            'gstin' => '27AABCF8492K1Z5',
            'category' => 'NBFC - Investment & Credit Company (ICC)',
            'company_class' => 'Public Limited',
            'auth_capital' => 250000000,
            'paid_up_capital' => 185000000,
            'state_of_regn' => 'Maharashtra',
            'date_of_incorporation' => '2016-04-18',
            'address' => 'Level 14, Trade Crest Tower, Bandra Kurla Complex, Mumbai - 400051',
            'email' => 'compliance@fortressfinance.in',
            'phone_no' => '+91 22 6842 9100',
            'land_line' => '022-2654-8821',
            'company_logo' => '/src/assets/images/nbfc_corporate_emblem_1796121738232.jpg',
            'signatory' => '/src/assets/images/nbfc_corporate_emblem_1796121738232.jpg',
            'login_logo' => '/src/assets/images/nbfc_corporate_emblem_1796121738232.jpg',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('branches')->insert([
            ['external_id' => 'br-1', 'branch_code' => 'MUM-001', 'branch_name' => 'Mumbai Corporate HQ', 'opening_date' => '2016-04-18', 'branch_address' => 'Bandra Kurla Complex, Mumbai', 'manager_name' => 'Rajesh Kulkarni', 'prefix' => 'MUM', 'mobile_number' => '9820114501', 'city' => 'Mumbai', 'state' => 'Maharashtra', 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'br-2', 'branch_code' => 'PUN-002', 'branch_name' => 'Pune Deccan Branch', 'opening_date' => '2018-07-10', 'branch_address' => 'FC Road, Shivajinagar, Pune', 'manager_name' => 'Sneha Deshmukh', 'prefix' => 'PUN', 'mobile_number' => '9823056712', 'city' => 'Pune', 'state' => 'Maharashtra', 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'br-3', 'branch_code' => 'AMD-003', 'branch_name' => 'Ahmedabad CG Road', 'opening_date' => '2020-01-15', 'branch_address' => 'Navrangpura, Ahmedabad', 'manager_name' => 'Kiran Patel', 'prefix' => 'AMD', 'mobile_number' => '9825098341', 'city' => 'Ahmedabad', 'state' => 'Gujarat', 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'br-4', 'branch_code' => 'JAI-004', 'branch_name' => 'Jaipur MI Road', 'opening_date' => '2022-03-22', 'branch_address' => 'Panch Batti, MI Road, Jaipur', 'manager_name' => 'Vikram Rathore', 'prefix' => 'JAI', 'mobile_number' => '9829044120', 'city' => 'Jaipur', 'state' => 'Rajasthan', 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('finance_years')->insert([
            ['external_id' => 'fy-1', 'financial_year' => '2024-2025', 'start_date' => '2024-04-01', 'end_date' => '2025-03-31', 'status' => 'Closed', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'fy-2', 'financial_year' => '2025-2026', 'start_date' => '2025-04-01', 'end_date' => '2026-03-31', 'status' => 'Closed', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'fy-3', 'financial_year' => '2026-2027', 'start_date' => '2026-04-01', 'end_date' => '2027-03-31', 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('dep_schemes')->insert([
            ['external_id' => 'ds-1', 'scheme_code' => 'FD-M12', 'scheme_name' => 'Fortress Monthly FD 12M', 'type' => 'FD', 'frequency' => 'Monthly', 'payout_mode' => 'Cumulative', 'min_amount' => 10000, 'max_amount' => 5000000, 'tenure_months' => 12, 'roi_percent' => 8.5, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 3, 'grace_days' => 0, 'late_fee_percent' => 0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-5', 'scheme_code' => 'FD-MP24', 'scheme_name' => 'Fortress Monthly Income FD 24M', 'type' => 'FD', 'frequency' => 'Monthly', 'payout_mode' => 'Monthly Payout', 'min_amount' => 25000, 'max_amount' => 5000000, 'tenure_months' => 24, 'roi_percent' => 9.0, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 6, 'grace_days' => 0, 'late_fee_percent' => 0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-6', 'scheme_code' => 'RD-W12', 'scheme_name' => 'Sanchay Weekly RD 12M', 'type' => 'RD', 'frequency' => 'Weekly', 'payout_mode' => 'Cumulative', 'min_amount' => 250, 'max_amount' => 25000, 'tenure_months' => 12, 'roi_percent' => 8.75, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 3, 'grace_days' => 3, 'late_fee_percent' => 1.0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-2', 'scheme_code' => 'RD-M24', 'scheme_name' => 'Sanchay Monthly RD 24M', 'type' => 'RD', 'frequency' => 'Monthly', 'payout_mode' => 'Cumulative', 'min_amount' => 1000, 'max_amount' => 100000, 'tenure_months' => 24, 'roi_percent' => 9.25, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 6, 'grace_days' => 5, 'late_fee_percent' => 1.5, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-9', 'scheme_code' => 'DRD-D12', 'scheme_name' => 'Daily Micro DRD 12M', 'type' => 'DRD', 'frequency' => 'Daily', 'payout_mode' => 'Cumulative', 'min_amount' => 100, 'max_amount' => 10000, 'tenure_months' => 12, 'roi_percent' => 7.5, 'senior_bonus_percent' => 0.25, 'lock_in_months' => 3, 'grace_days' => 2, 'late_fee_percent' => 0.5, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-7', 'scheme_code' => 'DRD-W12', 'scheme_name' => 'Weekly Bazaar DRD 12M', 'type' => 'DRD', 'frequency' => 'Weekly', 'payout_mode' => 'Cumulative', 'min_amount' => 500, 'max_amount' => 25000, 'tenure_months' => 12, 'roi_percent' => 8.0, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 3, 'grace_days' => 3, 'late_fee_percent' => 1.0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-8', 'scheme_code' => 'DRD-M24', 'scheme_name' => 'Monthly Flexi DRD 24M', 'type' => 'DRD', 'frequency' => 'Monthly', 'payout_mode' => 'Cumulative', 'min_amount' => 1000, 'max_amount' => 50000, 'tenure_months' => 24, 'roi_percent' => 8.5, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 6, 'grace_days' => 5, 'late_fee_percent' => 1.0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ds-4', 'scheme_code' => 'MIS-M36', 'scheme_name' => 'Monthly Income Scheme 36M', 'type' => 'MIS', 'frequency' => 'Monthly', 'payout_mode' => 'Monthly Payout', 'min_amount' => 50000, 'max_amount' => 2500000, 'tenure_months' => 36, 'roi_percent' => 9.5, 'senior_bonus_percent' => 0.5, 'lock_in_months' => 12, 'grace_days' => 0, 'late_fee_percent' => 0, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('members')->insert([
            ['external_id' => 'mem-1', 'member_code' => 'MEM01001', 'full_name' => 'Aarav Mehta', 'guardian_name' => 'Suresh Mehta', 'dob' => '1988-05-14', 'gender' => 'Male', 'mobile' => '9819223410', 'email' => 'aarav.mehta@example.in', 'address' => '402, Shanti Niketan, Dadar West', 'city' => 'Mumbai', 'state' => 'Maharashtra', 'branch_id' => 'br-1', 'branch_name' => 'Mumbai Corporate HQ', 'collector_id' => 'col-1', 'collector_name' => 'Meera Joshi', 'occupation' => 'Retail Merchant / Kirana', 'nominee_name' => 'Kavita Mehta', 'nominee_relation' => 'Spouse', 'joining_date' => '2024-06-12', 'kyc_status' => 'Approved', 'aadhaar_no' => 'XXXX-XXXX-4821', 'pan_no' => 'ABCPM4821K', 'photo_url' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'cibil_score' => 768, 'cibil_checked_at' => '2026-10-15', 'cibil_remarks' => 'Prime tier — Zero DPD across 4 active tradelines', 'cd_balance' => 14500, 'share_count' => 25, 'status' => 'Active', 'block_reason' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'mem-2', 'member_code' => 'MEM01002', 'full_name' => 'Priya Kulkarni', 'guardian_name' => 'Anil Kulkarni', 'dob' => '1991-09-22', 'gender' => 'Female', 'mobile' => '9822450911', 'email' => 'priya.k@example.in', 'address' => '18, Prabhat Road, Deccan Gymkhana', 'city' => 'Pune', 'state' => 'Maharashtra', 'branch_id' => 'br-2', 'branch_name' => 'Pune Deccan Branch', 'collector_id' => 'col-2', 'collector_name' => 'Rohan Pawar', 'occupation' => 'Self-Employed Artisan / Tailor', 'nominee_name' => 'Anil Kulkarni', 'nominee_relation' => 'Father', 'joining_date' => '2024-11-04', 'kyc_status' => 'Approved', 'aadhaar_no' => 'XXXX-XXXX-9104', 'pan_no' => 'BCTPK9104L', 'photo_url' => '/src/assets/images/avatar_field_collector_1796121739023.jpg', 'cibil_score' => 742, 'cibil_checked_at' => '2026-11-02', 'cibil_remarks' => 'Good repayment history on micro-enterprise credit', 'cd_balance' => 9800, 'share_count' => 15, 'status' => 'Active', 'block_reason' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'mem-3', 'member_code' => 'MEM01003', 'full_name' => 'Harshad Parmar', 'guardian_name' => 'Mahesh Parmar', 'dob' => '1984-02-08', 'gender' => 'Male', 'mobile' => '9879112034', 'email' => 'harshad.parmar@example.in', 'address' => 'B-12, Samarth Enclave, Navrangpura', 'city' => 'Ahmedabad', 'state' => 'Gujarat', 'branch_id' => 'br-3', 'branch_name' => 'Ahmedabad CG Road', 'collector_id' => 'col-3', 'collector_name' => 'Nikhil Shah', 'occupation' => 'Transport & Logistics Operator', 'nominee_name' => 'Nisha Parmar', 'nominee_relation' => 'Spouse', 'joining_date' => '2025-02-19', 'kyc_status' => 'Uploaded', 'aadhaar_no' => 'XXXX-XXXX-3318', 'pan_no' => 'ADEPP3318R', 'photo_url' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'cibil_score' => 685, 'cibil_checked_at' => '2026-09-20', 'cibil_remarks' => '1 past 30-DPD settled; moderate utilization', 'cd_balance' => 12000, 'share_count' => 20, 'status' => 'Active', 'block_reason' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'mem-4', 'member_code' => 'MEM01004', 'full_name' => 'Sunita Rathore', 'guardian_name' => 'Mahendra Rathore', 'dob' => '1993-12-01', 'gender' => 'Female', 'mobile' => '9829087651', 'email' => 'sunita.r@example.in', 'address' => '72, Bapu Nagar, Tonk Road', 'city' => 'Jaipur', 'state' => 'Rajasthan', 'branch_id' => 'br-4', 'branch_name' => 'Jaipur MI Road', 'collector_id' => 'col-4', 'collector_name' => 'Deepak Sharma', 'occupation' => 'Salaried Private Sector', 'nominee_name' => 'Mahendra Rathore', 'nominee_relation' => 'Father', 'joining_date' => '2025-08-11', 'kyc_status' => 'Approved', 'aadhaar_no' => 'XXXX-XXXX-7742', 'pan_no' => 'CKSPR7742D', 'photo_url' => '/src/assets/images/avatar_field_collector_1796121739023.jpg', 'cibil_score' => 791, 'cibil_checked_at' => '2026-11-18', 'cibil_remarks' => 'Excellent score — Eligible for lowest tier ROI', 'cd_balance' => 7500, 'share_count' => 10, 'status' => 'Active', 'block_reason' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'mem-5', 'member_code' => 'MEM01005', 'full_name' => 'Dinesh Solanki', 'guardian_name' => 'Kantilal Solanki', 'dob' => '1979-07-19', 'gender' => 'Male', 'mobile' => '9724098123', 'email' => 'dinesh.s@example.in', 'address' => '19, Maninagar East', 'city' => 'Ahmedabad', 'state' => 'Gujarat', 'branch_id' => 'br-3', 'branch_name' => 'Ahmedabad CG Road', 'collector_id' => 'col-3', 'collector_name' => 'Nikhil Shah', 'occupation' => 'Retail Merchant / Kirana', 'nominee_name' => 'Geeta Solanki', 'nominee_relation' => 'Spouse', 'joining_date' => '2025-10-05', 'kyc_status' => 'Pending', 'aadhaar_no' => 'XXXX-XXXX-6620', 'pan_no' => 'BHJPS6620M', 'photo_url' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'cibil_score' => null, 'cibil_checked_at' => null, 'cibil_remarks' => null, 'cd_balance' => 4200, 'share_count' => 10, 'status' => 'Blocked', 'block_reason' => 'KYC Re-verification pending', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('deposits')->insert([
            ['external_id' => 'dep-1', 'account_no' => 'DEP003001', 'member_id' => 'mem-1', 'member_code' => 'MEM01001', 'member_name' => 'Aarav Mehta', 'branch_name' => 'Mumbai Corporate HQ', 'collector_name' => 'Meera Joshi', 'scheme_name' => 'Fortress Monthly FD 12M', 'deposit_type' => 'FD', 'frequency' => 'Monthly', 'open_date' => '2025-12-10', 'maturity_date' => '2026-12-10', 'installment_amount' => 200000, 'total_installments' => 1, 'total_deposited' => 200000, 'roi_percent' => 8.5, 'tenure_months' => 12, 'maturity_amount' => 217678, 'monthly_payout' => 1417, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'dep-2', 'account_no' => 'DEP003002', 'member_id' => 'mem-2', 'member_code' => 'MEM01002', 'member_name' => 'Priya Kulkarni', 'branch_name' => 'Pune Deccan Branch', 'collector_name' => 'Rohan Pawar', 'scheme_name' => 'Sanchay Monthly RD 24M', 'deposit_type' => 'RD', 'frequency' => 'Monthly', 'open_date' => '2025-01-15', 'maturity_date' => '2027-01-15', 'installment_amount' => 5000, 'total_installments' => 24, 'total_deposited' => 110000, 'roi_percent' => 9.25, 'tenure_months' => 24, 'maturity_amount' => 131563, 'monthly_payout' => null, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'dep-3', 'account_no' => 'DEP003003', 'member_id' => 'mem-4', 'member_code' => 'MEM01004', 'member_name' => 'Sunita Rathore', 'branch_name' => 'Jaipur MI Road', 'collector_name' => 'Deepak Sharma', 'scheme_name' => 'Monthly Income Scheme 36M', 'deposit_type' => 'MIS', 'frequency' => 'Monthly', 'open_date' => '2025-05-01', 'maturity_date' => '2028-05-01', 'installment_amount' => 150000, 'total_installments' => 1, 'total_deposited' => 150000, 'roi_percent' => 9.5, 'tenure_months' => 36, 'maturity_amount' => 192750, 'monthly_payout' => 1188, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'dep-4', 'account_no' => 'DEP003004', 'member_id' => 'mem-3', 'member_code' => 'MEM01003', 'member_name' => 'Harshad Parmar', 'branch_name' => 'Ahmedabad CG Road', 'collector_name' => 'Nikhil Shah', 'scheme_name' => 'Daily Micro DRD 12M', 'deposit_type' => 'DRD', 'frequency' => 'Daily', 'open_date' => '2026-01-05', 'maturity_date' => '2027-01-05', 'installment_amount' => 250, 'total_installments' => 360, 'total_deposited' => 45000, 'roi_percent' => 7.5, 'tenure_months' => 12, 'maturity_amount' => 93334, 'monthly_payout' => null, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'dep-5', 'account_no' => 'DEP003005', 'member_id' => 'mem-2', 'member_code' => 'MEM01002', 'member_name' => 'Priya Kulkarni', 'branch_name' => 'Pune Deccan Branch', 'collector_name' => 'Rohan Pawar', 'scheme_name' => 'Sanchay Weekly RD 12M', 'deposit_type' => 'RD', 'frequency' => 'Weekly', 'open_date' => '2026-03-01', 'maturity_date' => '2027-03-01', 'installment_amount' => 1000, 'total_installments' => 52, 'total_deposited' => 38000, 'roi_percent' => 8.75, 'tenure_months' => 12, 'maturity_amount' => 54319, 'monthly_payout' => null, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('loans')->insert([
            ['external_id' => 'ln-1', 'loan_no' => 'LN004001', 'loan_category' => 'Personal Loan', 'member_id' => 'mem-1', 'member_code' => 'MEM01001', 'member_name' => 'Aarav Mehta', 'branch_id' => 'br-1', 'branch_name' => 'Mumbai Corporate HQ', 'collector_id' => 'col-1', 'collector_name' => 'Meera Joshi', 'scheme_name' => 'MSME Business Express 24M', 'apply_date' => '2026-03-10', 'disburse_date' => '2026-03-15', 'principal_amount' => 250000, 'interest_rate' => 14.5, 'rate_type' => 'Reducing', 'tenure_months' => 24, 'emi_amount' => 12062, 'paid_emis' => 8, 'total_payable' => 289488, 'outstanding_amount' => 192992, 'next_due_date' => '2026-12-15', 'overdue_days' => 0, 'status' => 'Active', 'item_group' => null, 'purity' => null, 'gross_weight_grams' => null, 'net_weight_grams' => null, 'gold_valuation' => null, 'locker_no' => null, 'valuer_name' => null, 'center_name' => null, 'group_name' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ln-2', 'loan_no' => 'LN004002', 'loan_category' => 'Gold Loan', 'member_id' => 'mem-2', 'member_code' => 'MEM01002', 'member_name' => 'Priya Kulkarni', 'branch_id' => 'br-2', 'branch_name' => 'Pune Deccan Branch', 'collector_id' => 'col-2', 'collector_name' => 'Rohan Pawar', 'scheme_name' => 'Instant Gold Sovereign 12M', 'apply_date' => '2026-06-02', 'disburse_date' => '2026-06-03', 'principal_amount' => 180000, 'interest_rate' => 11.5, 'rate_type' => 'Flat', 'tenure_months' => 12, 'emi_amount' => 16725, 'paid_emis' => 5, 'total_payable' => 200700, 'outstanding_amount' => 117075, 'next_due_date' => '2026-12-03', 'overdue_days' => 0, 'status' => 'Active', 'item_group' => 'Gold Bangles & Necklace', 'purity' => '22K (91.6%)', 'gross_weight_grams' => 38.5, 'net_weight_grams' => 36.0, 'gold_valuation' => 252000, 'locker_no' => 'LCK-PUN-04', 'valuer_name' => 'Suresh Sonawane', 'center_name' => null, 'group_name' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ln-3', 'loan_no' => 'LN004003', 'loan_category' => 'Group Loan', 'member_id' => 'mem-3', 'member_code' => 'MEM01003', 'member_name' => 'Harshad Parmar', 'branch_id' => 'br-3', 'branch_name' => 'Ahmedabad CG Road', 'collector_id' => 'col-3', 'collector_name' => 'Nikhil Shah', 'scheme_name' => 'JLG Mahila & Micro Enterprise', 'apply_date' => '2026-04-20', 'disburse_date' => '2026-04-25', 'principal_amount' => 80000, 'interest_rate' => 16.0, 'rate_type' => 'Flat', 'tenure_months' => 12, 'emi_amount' => 7733, 'paid_emis' => 6, 'total_payable' => 92800, 'outstanding_amount' => 46402, 'next_due_date' => '2026-11-25', 'overdue_days' => 6, 'status' => 'Active', 'item_group' => null, 'purity' => null, 'gross_weight_grams' => null, 'net_weight_grams' => null, 'gold_valuation' => null, 'locker_no' => null, 'valuer_name' => null, 'center_name' => 'Navrangpura Center A', 'group_name' => 'Sankalp JLG-01', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ln-4', 'loan_no' => 'LN004004', 'loan_category' => 'Personal Loan', 'member_id' => 'mem-4', 'member_code' => 'MEM01004', 'member_name' => 'Sunita Rathore', 'branch_id' => 'br-4', 'branch_name' => 'Jaipur MI Road', 'collector_id' => 'col-4', 'collector_name' => 'Deepak Sharma', 'scheme_name' => 'Salaried Prime Personal 18M', 'apply_date' => '2026-11-28', 'disburse_date' => null, 'principal_amount' => 150000, 'interest_rate' => 13.5, 'rate_type' => 'Reducing', 'tenure_months' => 18, 'emi_amount' => 9251, 'paid_emis' => 0, 'total_payable' => 166518, 'outstanding_amount' => 166518, 'next_due_date' => '2027-01-05', 'overdue_days' => 0, 'status' => 'Pending', 'item_group' => null, 'purity' => null, 'gross_weight_grams' => null, 'net_weight_grams' => null, 'gold_valuation' => null, 'locker_no' => null, 'valuer_name' => null, 'center_name' => null, 'group_name' => null, 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'ln-5', 'loan_no' => 'LN004005', 'loan_category' => 'Gold Loan', 'member_id' => 'mem-1', 'member_code' => 'MEM01001', 'member_name' => 'Aarav Mehta', 'branch_id' => 'br-1', 'branch_name' => 'Mumbai Corporate HQ', 'collector_id' => 'col-1', 'collector_name' => 'Meera Joshi', 'scheme_name' => 'Instant Gold Sovereign 12M', 'apply_date' => '2025-10-12', 'disburse_date' => '2025-10-12', 'principal_amount' => 120000, 'interest_rate' => 11.5, 'rate_type' => 'Flat', 'tenure_months' => 12, 'emi_amount' => 11150, 'paid_emis' => 12, 'total_payable' => 133800, 'outstanding_amount' => 0, 'next_due_date' => '2026-10-12', 'overdue_days' => 0, 'status' => 'Closed', 'item_group' => 'Gold Chain & Ring', 'purity' => '24K (99.9%)', 'gross_weight_grams' => 22.0, 'net_weight_grams' => 21.5, 'gold_valuation' => 165000, 'locker_no' => 'LCK-MUM-01', 'valuer_name' => 'Anant Zaveri', 'center_name' => null, 'group_name' => null, 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('savings_accounts')->insert([
            ['external_id' => 'sb-1', 'account_no' => 'SB005001', 'member_id' => 'mem-1', 'member_code' => 'MEM01001', 'member_name' => 'Aarav Mehta', 'branch_name' => 'Mumbai Corporate HQ', 'plan_name' => 'Privilege Institutional Savings', 'open_date' => '2024-06-15', 'balance' => 84500, 'interest_rate' => 5.75, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'sb-2', 'account_no' => 'SB005002', 'member_id' => 'mem-2', 'member_code' => 'MEM01002', 'member_name' => 'Priya Kulkarni', 'branch_name' => 'Pune Deccan Branch', 'plan_name' => 'Regular Member Savings', 'open_date' => '2024-11-10', 'balance' => 36200, 'interest_rate' => 4.5, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'sb-3', 'account_no' => 'SB005003', 'member_id' => 'mem-4', 'member_code' => 'MEM01004', 'member_name' => 'Sunita Rathore', 'branch_name' => 'Jaipur MI Road', 'plan_name' => 'Regular Member Savings', 'open_date' => '2025-08-15', 'balance' => 52800, 'interest_rate' => 4.5, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('ledger_masters')->insert([
            ['external_id' => 'lm-1', 'ledger_code' => '100101', 'ledger_name' => 'Cash in Hand - Head Office', 'group_name' => 'Cash & Bank Balances', 'nature' => 'Assets', 'opening_balance' => 450000, 'current_balance' => 529250, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-2', 'ledger_code' => '100201', 'ledger_name' => 'HDFC Current Account', 'group_name' => 'Cash & Bank Balances', 'nature' => 'Assets', 'opening_balance' => 3200000, 'current_balance' => 3485000, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-3', 'ledger_code' => '100202', 'ledger_name' => 'ICICI Nodal Bank Account', 'group_name' => 'Cash & Bank Balances', 'nature' => 'Assets', 'opening_balance' => 1850000, 'current_balance' => 1915000, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-4', 'ledger_code' => '110101', 'ledger_name' => 'Retail & Gold Loan Principal', 'group_name' => 'Loan Portfolio Receivables', 'nature' => 'Assets', 'opening_balance' => 4200000, 'current_balance' => 4560000, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-5', 'ledger_code' => '200101', 'ledger_name' => 'Member Fixed & RD Deposits', 'group_name' => 'Member Deposits & Savings', 'nature' => 'Liabilities', 'opening_balance' => 3800000, 'current_balance' => 4120000, 'balance_type' => 'Cr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-6', 'ledger_code' => '200201', 'ledger_name' => 'Member Savings Balances', 'group_name' => 'Member Deposits & Savings', 'nature' => 'Liabilities', 'opening_balance' => 1450000, 'current_balance' => 1623500, 'balance_type' => 'Cr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-7', 'ledger_code' => '220101', 'ledger_name' => 'Paid-Up Equity Share Capital', 'group_name' => 'Share Capital & Reserves', 'nature' => 'Liabilities', 'opening_balance' => 4000000, 'current_balance' => 4000000, 'balance_type' => 'Cr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-8', 'ledger_code' => '300101', 'ledger_name' => 'Loan Interest Earned', 'group_name' => 'Interest & Processing Income', 'nature' => 'Income', 'opening_balance' => 0, 'current_balance' => 842500, 'balance_type' => 'Cr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-9', 'ledger_code' => '300102', 'ledger_name' => 'Processing & Documentation Fees', 'group_name' => 'Interest & Processing Income', 'nature' => 'Income', 'opening_balance' => 0, 'current_balance' => 118400, 'balance_type' => 'Cr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-10', 'ledger_code' => '400101', 'ledger_name' => 'Interest on Deposits Expense', 'group_name' => 'Deposit Interest & Commission', 'nature' => 'Expenses', 'opening_balance' => 0, 'current_balance' => 312000, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'lm-11', 'ledger_code' => '400102', 'ledger_name' => 'Collector Commission Expense', 'group_name' => 'Deposit Interest & Commission', 'nature' => 'Expenses', 'opening_balance' => 0, 'current_balance' => 146500, 'balance_type' => 'Dr', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('vouchers')->insert([
            ['external_id' => 'vch-1', 'voucher_no' => 'RCT-2088', 'date' => $today, 'voucher_type' => 'Receipt', 'branch_name' => 'Mumbai Corporate HQ', 'debit_ledger' => 'Cash in Hand - Head Office', 'credit_ledger' => 'Loan Interest Earned', 'amount' => 14250, 'payment_mode' => 'Cash', 'narration' => 'EMI received from Aarav Mehta (LN004001)', 'status' => 'Approved', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'vch-2', 'voucher_no' => 'PMT-1042', 'date' => '2026-11-28', 'voucher_type' => 'Payment', 'branch_name' => 'Pune Deccan Branch', 'debit_ledger' => 'Collector Commission Expense', 'credit_ledger' => 'HDFC Current Account', 'amount' => 18500, 'payment_mode' => 'Bank', 'narration' => 'Monthly advisor payout batch Nov 2026', 'status' => 'Approved', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'vch-3', 'voucher_no' => 'CNT-4019', 'date' => '2026-11-29', 'voucher_type' => 'Contra', 'branch_name' => 'Ahmedabad CG Road', 'debit_ledger' => 'ICICI Nodal Bank Account', 'credit_ledger' => 'Cash in Hand - Head Office', 'amount' => 65000, 'payment_mode' => 'Bank', 'narration' => 'Daily branch cash deposit to bank', 'status' => 'Approved', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'vch-4', 'voucher_no' => 'JRN-3015', 'date' => '2026-11-30', 'voucher_type' => 'Journal', 'branch_name' => 'Mumbai Corporate HQ', 'debit_ledger' => 'Interest on Deposits Expense', 'credit_ledger' => 'Member Fixed & RD Deposits', 'amount' => 12400, 'payment_mode' => 'Adjustment', 'narration' => 'Monthly FD interest accrual entry', 'status' => 'Approved', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('shares')->insert([
            ['external_id' => 'shr-1', 'folio_no' => 'FOL-001', 'certificate_no' => 'SC-2024-0001', 'member_id' => 'mem-1', 'member_code' => 'MEM01001', 'member_name' => 'Aarav Mehta', 'allotment_date' => '2024-06-12', 'num_shares' => 25, 'face_value_per_share' => 100, 'total_value' => 2500, 'distinctive_from' => 10001, 'distinctive_to' => 10025, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'shr-2', 'folio_no' => 'FOL-002', 'certificate_no' => 'SC-2024-0002', 'member_id' => 'mem-2', 'member_code' => 'MEM01002', 'member_name' => 'Priya Kulkarni', 'allotment_date' => '2024-11-04', 'num_shares' => 15, 'face_value_per_share' => 100, 'total_value' => 1500, 'distinctive_from' => 10026, 'distinctive_to' => 10040, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'shr-3', 'folio_no' => 'FOL-003', 'certificate_no' => 'SC-2025-0003', 'member_id' => 'mem-3', 'member_code' => 'MEM01003', 'member_name' => 'Harshad Parmar', 'allotment_date' => '2025-02-19', 'num_shares' => 20, 'face_value_per_share' => 100, 'total_value' => 2000, 'distinctive_from' => 10041, 'distinctive_to' => 10060, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
            ['external_id' => 'shr-4', 'folio_no' => 'FOL-004', 'certificate_no' => 'SC-2025-0004', 'member_id' => 'mem-4', 'member_code' => 'MEM01004', 'member_name' => 'Sunita Rathore', 'allotment_date' => '2025-08-11', 'num_shares' => 10, 'face_value_per_share' => 100, 'total_value' => 1000, 'distinctive_from' => 10061, 'distinctive_to' => 10070, 'status' => 'Active', 'created_at' => $now, 'updated_at' => $now],
        ]);

        DB::table('erp_meta')->insert([
            'meta_key' => 'nextDistinctiveNo',
            'meta_value' => '10071',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $collections = [
            'accessTypes' => [
                ['id' => 'at-1', 'userType' => 'Super Admin', 'designation' => 'Managing Director / HO', 'backDate' => true, 'extension' => true, 'canUpdate' => true, 'canDelete' => true, 'maxRank' => 10, 'allPlan' => true, 'reprint' => true, 'allBranchReport' => true],
                ['id' => 'at-2', 'userType' => 'Branch Manager', 'designation' => 'Branch Head', 'backDate' => false, 'extension' => true, 'canUpdate' => true, 'canDelete' => false, 'maxRank' => 6, 'allPlan' => true, 'reprint' => true, 'allBranchReport' => false],
                ['id' => 'at-3', 'userType' => 'Credit Officer', 'designation' => 'Loan Appraisal Desk', 'backDate' => false, 'extension' => false, 'canUpdate' => true, 'canDelete' => false, 'maxRank' => 4, 'allPlan' => false, 'reprint' => false, 'allBranchReport' => false],
                ['id' => 'at-4', 'userType' => 'Field Collector', 'designation' => 'Collection Executive', 'backDate' => false, 'extension' => false, 'canUpdate' => false, 'canDelete' => false, 'maxRank' => 3, 'allPlan' => false, 'reprint' => false, 'allBranchReport' => false],
            ],
            'systemUsers' => [
                ['id' => 'usr-1', 'username' => 'admin.rajesh', 'fullName' => 'Rajesh Kulkarni', 'email' => 'rajesh.k@fortressfinance.in', 'mobile' => '9820114501', 'accessType' => 'Super Admin', 'branchName' => 'Mumbai Corporate HQ', 'status' => 'Active'],
                ['id' => 'usr-2', 'username' => 'bm.sneha', 'fullName' => 'Sneha Deshmukh', 'email' => 'sneha.d@fortressfinance.in', 'mobile' => '9823056712', 'accessType' => 'Branch Manager', 'branchName' => 'Pune Deccan Branch', 'status' => 'Active'],
                ['id' => 'usr-3', 'username' => 'cr.kiran', 'fullName' => 'Kiran Patel', 'email' => 'kiran.p@fortressfinance.in', 'mobile' => '9825098341', 'accessType' => 'Credit Officer', 'branchName' => 'Ahmedabad CG Road', 'status' => 'Active'],
            ],
            'menuPermissions' => [
                ['id' => 'mp-1', 'accessTypeId' => 'at-1', 'userType' => 'Super Admin', 'moduleName' => 'Master Modules', 'canView' => true, 'canCreate' => true, 'canEdit' => true, 'canDelete' => true, 'canPrint' => true],
                ['id' => 'mp-2', 'accessTypeId' => 'at-1', 'userType' => 'Super Admin', 'moduleName' => 'Loans & Gold Appraisal', 'canView' => true, 'canCreate' => true, 'canEdit' => true, 'canDelete' => true, 'canPrint' => true],
                ['id' => 'mp-3', 'accessTypeId' => 'at-2', 'userType' => 'Branch Manager', 'moduleName' => 'Member Onboarding & KYC', 'canView' => true, 'canCreate' => true, 'canEdit' => true, 'canDelete' => false, 'canPrint' => true],
                ['id' => 'mp-4', 'accessTypeId' => 'at-2', 'userType' => 'Branch Manager', 'moduleName' => 'Deposits & Maturity', 'canView' => true, 'canCreate' => true, 'canEdit' => true, 'canDelete' => false, 'canPrint' => true],
                ['id' => 'mp-5', 'accessTypeId' => 'at-4', 'userType' => 'Field Collector', 'moduleName' => 'Group EMI & Renewals', 'canView' => true, 'canCreate' => true, 'canEdit' => false, 'canDelete' => false, 'canPrint' => false],
            ],
            'relations' => [
                ['id' => 'rel-1', 'code' => 'REL-01', 'relationName' => 'Spouse', 'status' => 'Active'],
                ['id' => 'rel-2', 'code' => 'REL-02', 'relationName' => 'Father', 'status' => 'Active'],
                ['id' => 'rel-3', 'code' => 'REL-03', 'relationName' => 'Mother', 'status' => 'Active'],
                ['id' => 'rel-4', 'code' => 'REL-04', 'relationName' => 'Son / Daughter', 'status' => 'Active'],
                ['id' => 'rel-5', 'code' => 'REL-05', 'relationName' => 'Brother / Sister', 'status' => 'Active'],
            ],
            'occupations' => [
                ['id' => 'occ-1', 'code' => 'OCC-01', 'name' => 'Retail Merchant / Kirana', 'riskCategory' => 'Low', 'status' => 'Active'],
                ['id' => 'occ-2', 'code' => 'OCC-02', 'name' => 'Salaried Private Sector', 'riskCategory' => 'Low', 'status' => 'Active'],
                ['id' => 'occ-3', 'code' => 'OCC-03', 'name' => 'Self-Employed Artisan / Tailor', 'riskCategory' => 'Medium', 'status' => 'Active'],
                ['id' => 'occ-4', 'code' => 'OCC-04', 'name' => 'Transport & Logistics Operator', 'riskCategory' => 'Medium', 'status' => 'Active'],
                ['id' => 'occ-5', 'code' => 'OCC-05', 'name' => 'Agriculture & Dairy Allied', 'riskCategory' => 'Medium', 'status' => 'Active'],
            ],
            'codeSequences' => [
                ['id' => 'cs-1', 'moduleName' => 'Member Code', 'prefix' => 'MEM', 'currentNumber' => 1008, 'paddingLength' => 5, 'sampleCode' => 'MEM01008'],
                ['id' => 'cs-2', 'moduleName' => 'Collector Code', 'prefix' => 'COL', 'currentNumber' => 205, 'paddingLength' => 4, 'sampleCode' => 'COL0205'],
                ['id' => 'cs-3', 'moduleName' => 'Loan Account', 'prefix' => 'LN', 'currentNumber' => 4012, 'paddingLength' => 6, 'sampleCode' => 'LN004012'],
                ['id' => 'cs-4', 'moduleName' => 'Deposit Account', 'prefix' => 'DEP', 'currentNumber' => 3024, 'paddingLength' => 6, 'sampleCode' => 'DEP003024'],
                ['id' => 'cs-5', 'moduleName' => 'Savings Account', 'prefix' => 'SB', 'currentNumber' => 5018, 'paddingLength' => 6, 'sampleCode' => 'SB005018'],
                ['id' => 'cs-6', 'moduleName' => 'Voucher No', 'prefix' => 'VCH', 'currentNumber' => 8814, 'paddingLength' => 5, 'sampleCode' => 'VCH08814'],
            ],
            'globalConfigs' => [
                ['id' => 'gc-1', 'configKey' => 'LATE_PENALTY_PERCENT', 'configValue' => '2.0', 'category' => 'Loans', 'description' => 'Monthly penal interest on overdue EMI'],
                ['id' => 'gc-2', 'configKey' => 'GRACE_PERIOD_DAYS', 'configValue' => '5', 'category' => 'Loans', 'description' => 'Grace days after due date before penal charge'],
                ['id' => 'gc-3', 'configKey' => 'SHARE_FACE_VALUE', 'configValue' => '100', 'category' => 'Shares', 'description' => 'Nominal face value per equity share in INR'],
                ['id' => 'gc-4', 'configKey' => 'TDS_THRESHOLD_INTEREST', 'configValue' => '40000', 'category' => 'Taxation', 'description' => 'Annual deposit interest threshold for TDS deduction'],
                ['id' => 'gc-5', 'configKey' => 'CD_ANNUAL_INTEREST_RATE', 'configValue' => '6.5', 'category' => 'Transactions', 'description' => 'Compulsory Deposit annual interest credit rate (%)'],
            ],
            'bankAccounts' => [
                ['id' => 'bnk-1', 'bankName' => 'HDFC Bank Ltd.', 'branchName' => 'BKC Mumbai', 'accountNo' => '50200048912031', 'ifscCode' => 'HDFC0000142', 'accountType' => 'Current', 'openingBalance' => 3485000, 'status' => 'Active'],
                ['id' => 'bnk-2', 'bankName' => 'ICICI Bank Ltd.', 'branchName' => 'Navrangpura Ahmedabad', 'accountNo' => '002405008912', 'ifscCode' => 'ICIC0000024', 'accountType' => 'Current', 'openingBalance' => 1915000, 'status' => 'Active'],
                ['id' => 'bnk-3', 'bankName' => 'State Bank of India', 'branchName' => 'Deccan Pune', 'accountNo' => '30981145602', 'ifscCode' => 'SBIN0001120', 'accountType' => 'OD/CC', 'openingBalance' => 850000, 'status' => 'Active'],
            ],
            'ranks' => [
                ['id' => 'rk-1', 'rankLevel' => 1, 'rankName' => 'Field Advisor', 'targetBusiness' => 250000, 'promotionCriteria' => '15 Active Members', 'directPercent' => 2.5, 'teamPercent' => 0],
                ['id' => 'rk-2', 'rankLevel' => 2, 'rankName' => 'Senior Advisor', 'targetBusiness' => 750000, 'promotionCriteria' => '3 Advisors + 7.5L Business', 'directPercent' => 3.5, 'teamPercent' => 1.0],
                ['id' => 'rk-3', 'rankLevel' => 3, 'rankName' => 'Development Officer', 'targetBusiness' => 2000000, 'promotionCriteria' => '5 Senior Advisors + 20L Business', 'directPercent' => 4.5, 'teamPercent' => 1.5],
                ['id' => 'rk-4', 'rankLevel' => 4, 'rankName' => 'Regional Director', 'targetBusiness' => 5000000, 'promotionCriteria' => '3 Dev Officers + 50L Business', 'directPercent' => 5.5, 'teamPercent' => 2.0],
            ],
            'rankAccounts' => [
                ['id' => 'ra-1', 'rankCode' => 'RK-01', 'rankName' => 'Field Advisor', 'accountHead' => 'Advisor Commission Payable', 'ledgerCode' => '210401', 'status' => 'Active'],
                ['id' => 'ra-2', 'rankCode' => 'RK-02', 'rankName' => 'Senior Advisor', 'accountHead' => 'Senior Override Commission', 'ledgerCode' => '210402', 'status' => 'Active'],
                ['id' => 'ra-3', 'rankCode' => 'RK-03', 'rankName' => 'Development Officer', 'accountHead' => 'DO Incentive Ledger', 'ledgerCode' => '210403', 'status' => 'Active'],
                ['id' => 'ra-4', 'rankCode' => 'RK-04', 'rankName' => 'Regional Director', 'accountHead' => 'Regional Royalty Expense', 'ledgerCode' => '420104', 'status' => 'Active'],
            ],
            'commissions' => [
                ['id' => 'cm-1', 'planType' => 'FD', 'rankName' => 'Field Advisor', 'termMonths' => 12, 'commissionPercent' => 1.5, 'renewalPercent' => 0.5],
                ['id' => 'cm-2', 'planType' => 'RD', 'rankName' => 'Field Advisor', 'termMonths' => 24, 'commissionPercent' => 3.0, 'renewalPercent' => 1.25],
                ['id' => 'cm-3', 'planType' => 'RD', 'rankName' => 'Senior Advisor', 'termMonths' => 36, 'commissionPercent' => 4.2, 'renewalPercent' => 1.75],
                ['id' => 'cm-4', 'planType' => 'Loan', 'rankName' => 'Development Officer', 'termMonths' => 12, 'commissionPercent' => 1.25, 'renewalPercent' => 0.25],
            ],
            'savingPlans' => [
                ['id' => 'sp-1', 'planCode' => 'SB-GEN', 'planName' => 'Regular Member Savings', 'minBalance' => 500, 'interestRatePercent' => 4.5, 'dailyWithdrawalLimit' => 25000, 'smsCharge' => 15, 'status' => 'Active'],
                ['id' => 'sp-2', 'planCode' => 'SB-PRV', 'planName' => 'Privilege Institutional Savings', 'minBalance' => 5000, 'interestRatePercent' => 5.75, 'dailyWithdrawalLimit' => 100000, 'smsCharge' => 0, 'status' => 'Active'],
            ],
            'memberLedgers' => [
                ['id' => 'ml-1', 'date' => '2026-11-10', 'memberId' => 'mem-1', 'memberCode' => 'MEM01001', 'memberName' => 'Aarav Mehta', 'branchName' => 'Mumbai Corporate HQ', 'entryType' => 'Loan EMI', 'particulars' => 'EMI #8 for LN004001', 'debit' => 0, 'credit' => 14250, 'balance' => 14500, 'voucherNo' => 'VCH08801'],
                ['id' => 'ml-2', 'date' => '2026-11-18', 'memberId' => 'mem-2', 'memberCode' => 'MEM01002', 'memberName' => 'Priya Kulkarni', 'branchName' => 'Pune Deccan Branch', 'entryType' => 'CD Interest', 'particulars' => 'Quarterly CD Interest @ 6.5%', 'debit' => 0, 'credit' => 480, 'balance' => 9800, 'voucherNo' => 'VCH08804'],
                ['id' => 'ml-3', 'date' => '2026-11-25', 'memberId' => 'mem-3', 'memberCode' => 'MEM01003', 'memberName' => 'Harshad Parmar', 'branchName' => 'Ahmedabad CG Road', 'entryType' => 'Free Entry', 'particulars' => 'Processing & Documentation Fee', 'debit' => 1500, 'credit' => 0, 'balance' => 12000, 'voucherNo' => 'VCH08809'],
                ['id' => 'ml-4', 'date' => $today, 'memberId' => 'mem-4', 'memberCode' => 'MEM01004', 'memberName' => 'Sunita Rathore', 'branchName' => 'Jaipur MI Road', 'entryType' => 'Loan EMI', 'particulars' => 'EMI #5 for LN004004', 'debit' => 0, 'credit' => 9850, 'balance' => 7500, 'voucherNo' => 'VCH08814'],
            ],
            'cdTransactions' => [
                ['id' => 'cd-1', 'date' => '2026-10-01', 'memberId' => 'mem-1', 'memberCode' => 'MEM01001', 'memberName' => 'Aarav Mehta', 'type' => 'Deposit', 'amount' => 2500, 'ratePercent' => 6.5, 'balanceAfter' => 14020, 'remarks' => 'Compulsory deposit contribution'],
                ['id' => 'cd-2', 'date' => '2026-11-18', 'memberId' => 'mem-1', 'memberCode' => 'MEM01001', 'memberName' => 'Aarav Mehta', 'type' => 'Interest Credit', 'amount' => 480, 'ratePercent' => 6.5, 'balanceAfter' => 14500, 'remarks' => 'FY 2026-27 Q2 CD Interest Batch'],
                ['id' => 'cd-3', 'date' => '2026-11-22', 'memberId' => 'mem-2', 'memberCode' => 'MEM01002', 'memberName' => 'Priya Kulkarni', 'type' => 'Interest Credit', 'amount' => 310, 'ratePercent' => 6.5, 'balanceAfter' => 9800, 'remarks' => 'FY 2026-27 Q2 CD Interest Batch'],
            ],
            'collectors' => [
                ['id' => 'col-1', 'collectorCode' => 'COL0201', 'fullName' => 'Meera Joshi', 'mobile' => '9820445100', 'email' => 'meera.joshi@fortressfinance.in', 'branchId' => 'br-1', 'branchName' => 'Mumbai Corporate HQ', 'rankLevel' => 3, 'rankName' => 'Development Officer', 'sponsorId' => null, 'sponsorName' => 'HO Direct', 'joiningDate' => '2021-05-10', 'totalBusiness' => 3450000, 'selfCollection' => 128000, 'photoUrl' => '/src/assets/images/avatar_field_collector_1796121739023.jpg', 'status' => 'Active'],
                ['id' => 'col-2', 'collectorCode' => 'COL0202', 'fullName' => 'Rohan Pawar', 'mobile' => '9823119822', 'email' => 'rohan.pawar@fortressfinance.in', 'branchId' => 'br-2', 'branchName' => 'Pune Deccan Branch', 'rankLevel' => 2, 'rankName' => 'Senior Advisor', 'sponsorId' => 'col-1', 'sponsorName' => 'Meera Joshi', 'joiningDate' => '2022-09-14', 'totalBusiness' => 1620000, 'selfCollection' => 94500, 'photoUrl' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'status' => 'Active'],
                ['id' => 'col-3', 'collectorCode' => 'COL0203', 'fullName' => 'Nikhil Shah', 'mobile' => '9825109234', 'email' => 'nikhil.shah@fortressfinance.in', 'branchId' => 'br-3', 'branchName' => 'Ahmedabad CG Road', 'rankLevel' => 2, 'rankName' => 'Senior Advisor', 'sponsorId' => 'col-1', 'sponsorName' => 'Meera Joshi', 'joiningDate' => '2023-03-01', 'totalBusiness' => 1180000, 'selfCollection' => 76200, 'photoUrl' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'status' => 'Active'],
                ['id' => 'col-4', 'collectorCode' => 'COL0204', 'fullName' => 'Deepak Sharma', 'mobile' => '9829556701', 'email' => 'deepak.sharma@fortressfinance.in', 'branchId' => 'br-4', 'branchName' => 'Jaipur MI Road', 'rankLevel' => 1, 'rankName' => 'Field Advisor', 'sponsorId' => 'col-2', 'sponsorName' => 'Rohan Pawar', 'joiningDate' => '2024-08-19', 'totalBusiness' => 485000, 'selfCollection' => 41000, 'photoUrl' => '/src/assets/images/avatar_admin_executive_1796121738581.jpg', 'status' => 'Active'],
            ],
            'loanConfigs' => [
                ['id' => 'lc-1', 'loanType' => 'Personal Loan', 'processingFeePercent' => 1.5, 'insurancePercent' => 0.75, 'penalInterestPercent' => 2.0, 'foreclosureChargePercent' => 3.0, 'graceDays' => 5],
                ['id' => 'lc-2', 'loanType' => 'Gold Loan', 'processingFeePercent' => 0.5, 'insurancePercent' => 0.25, 'penalInterestPercent' => 1.5, 'foreclosureChargePercent' => 0.0, 'graceDays' => 7],
                ['id' => 'lc-3', 'loanType' => 'Group Loan', 'processingFeePercent' => 1.0, 'insurancePercent' => 1.0, 'penalInterestPercent' => 1.5, 'foreclosureChargePercent' => 0.0, 'graceDays' => 3],
            ],
            'loanSchemes' => [
                ['id' => 'ls-1', 'schemeCode' => 'PL-MSME', 'schemeName' => 'MSME Business Express 24M', 'category' => 'Personal Loan', 'minAmount' => 50000, 'maxAmount' => 1000000, 'roiPercent' => 14.5, 'rateType' => 'Reducing', 'maxTenureMonths' => 36, 'frequency' => 'Monthly', 'status' => 'Active'],
                ['id' => 'ls-2', 'schemeCode' => 'PL-SAL', 'schemeName' => 'Salaried Prime Personal 18M', 'category' => 'Personal Loan', 'minAmount' => 25000, 'maxAmount' => 500000, 'roiPercent' => 13.5, 'rateType' => 'Reducing', 'maxTenureMonths' => 24, 'frequency' => 'Monthly', 'status' => 'Active'],
                ['id' => 'ls-3', 'schemeCode' => 'GL-SOV', 'schemeName' => 'Instant Gold Sovereign 12M', 'category' => 'Gold Loan', 'minAmount' => 15000, 'maxAmount' => 2500000, 'roiPercent' => 11.5, 'rateType' => 'Flat', 'maxTenureMonths' => 12, 'frequency' => 'Monthly', 'status' => 'Active'],
                ['id' => 'ls-4', 'schemeCode' => 'GL-JLG', 'schemeName' => 'JLG Mahila & Micro Enterprise', 'category' => 'Group Loan', 'minAmount' => 20000, 'maxAmount' => 100000, 'roiPercent' => 16.0, 'rateType' => 'Flat', 'maxTenureMonths' => 18, 'frequency' => 'Monthly', 'status' => 'Active'],
            ],
            'zones' => [
                ['id' => 'zn-1', 'zoneCode' => 'ZN-MUM-W', 'zoneName' => 'Mumbai Western Suburbs', 'branchName' => 'Mumbai Corporate HQ', 'areaCoverage' => 'Dadar to Borivali', 'householdsSurveyed' => 1420, 'riskRating' => 'Low'],
                ['id' => 'zn-2', 'zoneCode' => 'ZN-PUN-C', 'zoneName' => 'Pune Central & Kothrud', 'branchName' => 'Pune Deccan Branch', 'areaCoverage' => 'Deccan, Kothrud, Karve Nagar', 'householdsSurveyed' => 980, 'riskRating' => 'Low'],
                ['id' => 'zn-3', 'zoneCode' => 'ZN-AMD-W', 'zoneName' => 'Ahmedabad West Zone', 'branchName' => 'Ahmedabad CG Road', 'areaCoverage' => 'Navrangpura, Satellite, Bopal', 'householdsSurveyed' => 1150, 'riskRating' => 'Moderate'],
            ],
            'centers' => [
                ['id' => 'cnt-1', 'centerCode' => 'CTR-01', 'centerName' => 'Dadar Market Center', 'zoneName' => 'Mumbai Western Suburbs', 'branchName' => 'Mumbai Corporate HQ', 'meetingDay' => 'Wednesday', 'meetingTime' => '10:30 AM', 'leaderName' => 'Kavita Sawant'],
                ['id' => 'cnt-2', 'centerCode' => 'CTR-02', 'centerName' => 'Navrangpura Center A', 'zoneName' => 'Ahmedabad West Zone', 'branchName' => 'Ahmedabad CG Road', 'meetingDay' => 'Friday', 'meetingTime' => '11:00 AM', 'leaderName' => 'Nisha Parmar'],
            ],
            'groups' => [
                ['id' => 'grp-1', 'groupCode' => 'JLG-01', 'groupName' => 'Sankalp JLG-01', 'centerName' => 'Navrangpura Center A', 'maxMembers' => 10, 'activeMembers' => 6, 'formationDate' => '2025-04-10'],
                ['id' => 'grp-2', 'groupCode' => 'JLG-02', 'groupName' => 'Pragati JLG-02', 'centerName' => 'Dadar Market Center', 'maxMembers' => 10, 'activeMembers' => 8, 'formationDate' => '2025-06-15'],
            ],
            'itemGroups' => [
                ['id' => 'ig-1', 'code' => 'ORN-BNG', 'name' => 'Gold Bangles & Necklace', 'metalType' => 'Gold', 'status' => 'Active'],
                ['id' => 'ig-2', 'code' => 'ORN-CHN', 'name' => 'Gold Chain & Ring', 'metalType' => 'Gold', 'status' => 'Active'],
                ['id' => 'ig-3', 'code' => 'ORN-COIN', 'name' => 'Hallmarked Gold Coin / Bar', 'metalType' => 'Gold', 'status' => 'Active'],
            ],
            'purities' => [
                ['id' => 'pur-1', 'code' => '24K', 'purityName' => '24K (99.9%)', 'finenessPercent' => 99.9, 'maxLtvPercent' => 75],
                ['id' => 'pur-2', 'code' => '22K', 'purityName' => '22K (91.6%)', 'finenessPercent' => 91.6, 'maxLtvPercent' => 75],
                ['id' => 'pur-3', 'code' => '18K', 'purityName' => '18K (75.0%)', 'finenessPercent' => 75.0, 'maxLtvPercent' => 65],
            ],
            'goldRates' => [
                ['id' => 'gr-1', 'effectiveDate' => $today, 'purityName' => '24K (99.9%)', 'ratePerGram' => 7850, 'updatedBy' => 'HO Treasury'],
                ['id' => 'gr-2', 'effectiveDate' => $today, 'purityName' => '22K (91.6%)', 'ratePerGram' => 7195, 'updatedBy' => 'HO Treasury'],
                ['id' => 'gr-3', 'effectiveDate' => $today, 'purityName' => '18K (75.0%)', 'ratePerGram' => 5890, 'updatedBy' => 'HO Treasury'],
            ],
            'lockers' => [
                ['id' => 'lck-1', 'lockerNo' => 'LCK-MUM-01', 'branchName' => 'Mumbai Corporate HQ', 'capacityPackets' => 40, 'occupiedPackets' => 18, 'status' => 'Available'],
                ['id' => 'lck-2', 'lockerNo' => 'LCK-PUN-04', 'branchName' => 'Pune Deccan Branch', 'capacityPackets' => 30, 'occupiedPackets' => 14, 'status' => 'Available'],
                ['id' => 'lck-3', 'lockerNo' => 'LCK-AMD-02', 'branchName' => 'Ahmedabad CG Road', 'capacityPackets' => 25, 'occupiedPackets' => 25, 'status' => 'Full'],
            ],
            'valuers' => [
                ['id' => 'val-1', 'valuerCode' => 'VAL-01', 'name' => 'Anant Zaveri', 'licenseNo' => 'IBBI/GLD/2021/104', 'mobile' => '9820771122', 'branchName' => 'Mumbai Corporate HQ', 'status' => 'Active'],
                ['id' => 'val-2', 'valuerCode' => 'VAL-02', 'name' => 'Suresh Sonawane', 'licenseNo' => 'IBBI/GLD/2022/289', 'mobile' => '9823440099', 'branchName' => 'Pune Deccan Branch', 'status' => 'Active'],
            ],
            'vehicles' => [
                ['id' => 'veh-1', 'code' => 'VEH-2W', 'make' => 'Honda', 'model' => 'Activa 6G / Shine', 'category' => 'Two Wheeler', 'maxLtvPercent' => 80],
                ['id' => 'veh-2', 'code' => 'VEH-LCV', 'make' => 'Tata Motors', 'model' => 'Ace Gold LCV', 'category' => 'Commercial', 'maxLtvPercent' => 75],
            ],
            'dealers' => [
                ['id' => 'dlr-1', 'dealerCode' => 'DLR-01', 'dealerName' => 'Shree Ganesh Auto Wheels', 'gstin' => '27AABCS1122D1Z1', 'mobile' => '9820998877', 'city' => 'Mumbai', 'commissionPercent' => 1.25],
                ['id' => 'dlr-2', 'dealerCode' => 'DLR-02', 'dealerName' => 'Deccan Commercial Motors', 'gstin' => '27AABCD8899F1Z8', 'mobile' => '9823665544', 'city' => 'Pune', 'commissionPercent' => 1.5],
            ],
            'preMaturitySettings' => [
                ['id' => 'pm-1', 'depositType' => 'FD', 'minLockInMonths' => 3, 'penaltyPercent' => 1.0, 'revisedRoiPercent' => 6.5, 'autoDeductCharges' => 250],
                ['id' => 'pm-2', 'depositType' => 'RD', 'minLockInMonths' => 6, 'penaltyPercent' => 1.5, 'revisedRoiPercent' => 6.0, 'autoDeductCharges' => 150],
                ['id' => 'pm-3', 'depositType' => 'DRD', 'minLockInMonths' => 3, 'penaltyPercent' => 1.0, 'revisedRoiPercent' => 5.5, 'autoDeductCharges' => 100],
                ['id' => 'pm-4', 'depositType' => 'DD', 'minLockInMonths' => 3, 'penaltyPercent' => 1.0, 'revisedRoiPercent' => 5.5, 'autoDeductCharges' => 100],
                ['id' => 'pm-5', 'depositType' => 'MIS', 'minLockInMonths' => 12, 'penaltyPercent' => 2.0, 'revisedRoiPercent' => 7.0, 'autoDeductCharges' => 500],
            ],
            'maturityRequests' => [
                ['id' => 'mat-1', 'requestNo' => 'MAT-2026-014', 'depositId' => 'dep-1', 'accountNo' => 'DEP003001', 'memberName' => 'Aarav Mehta', 'branchName' => 'Mumbai Corporate HQ', 'depositType' => 'FD', 'requestType' => 'Regular Maturity', 'requestDate' => '2026-11-29', 'principalDeposited' => 200000, 'interestPayable' => 17000, 'penaltyDeducted' => 0, 'netPayable' => 217000, 'status' => 'Pending'],
            ],
            'savingsTransactions' => [
                ['id' => 'sbt-1', 'date' => '2026-11-20', 'accountId' => 'sb-1', 'accountNo' => 'SB005001', 'memberName' => 'Aarav Mehta', 'type' => 'Deposit', 'amount' => 25000, 'balanceAfter' => 84500, 'mode' => 'NEFT/IMPS', 'remarks' => 'Business surplus deposit'],
                ['id' => 'sbt-2', 'date' => '2026-11-24', 'accountId' => 'sb-2', 'accountNo' => 'SB005002', 'memberName' => 'Priya Kulkarni', 'type' => 'Withdrawal', 'amount' => 4000, 'balanceAfter' => 36200, 'mode' => 'Cash', 'remarks' => 'Branch counter withdrawal'],
            ],
            'savingsTransfers' => [
                ['id' => 'trf-1', 'requisitionNo' => 'TRF-2026-009', 'date' => '2026-11-30', 'fromAccountNo' => 'SB005001', 'fromMemberName' => 'Aarav Mehta', 'toAccountNo' => 'SB005002', 'toMemberName' => 'Priya Kulkarni', 'amount' => 5000, 'remarks' => 'Supplier trade settlement', 'status' => 'Pending'],
            ],
            'voucherMasters' => [
                ['id' => 'vm-1', 'voucherType' => 'Payment', 'prefix' => 'PMT', 'startingNo' => 1001, 'autoNumbering' => true, 'approvalRequired' => true],
                ['id' => 'vm-2', 'voucherType' => 'Receipt', 'prefix' => 'RCT', 'startingNo' => 2001, 'autoNumbering' => true, 'approvalRequired' => false],
                ['id' => 'vm-3', 'voucherType' => 'Journal', 'prefix' => 'JRN', 'startingNo' => 3001, 'autoNumbering' => true, 'approvalRequired' => true],
                ['id' => 'vm-4', 'voucherType' => 'Contra', 'prefix' => 'CNT', 'startingNo' => 4001, 'autoNumbering' => true, 'approvalRequired' => false],
            ],
            'accountGroups' => [
                ['id' => 'ag-1', 'groupCode' => 'AST-01', 'groupName' => 'Cash & Bank Balances', 'nature' => 'Assets', 'parentGroup' => 'Current Assets'],
                ['id' => 'ag-2', 'groupCode' => 'AST-02', 'groupName' => 'Loan Portfolio Receivables', 'nature' => 'Assets', 'parentGroup' => 'Loans & Advances'],
                ['id' => 'ag-3', 'groupCode' => 'LIA-01', 'groupName' => 'Member Deposits & Savings', 'nature' => 'Liabilities', 'parentGroup' => 'Current Liabilities'],
                ['id' => 'ag-4', 'groupCode' => 'LIA-02', 'groupName' => 'Share Capital & Reserves', 'nature' => 'Liabilities', 'parentGroup' => 'Capital Account'],
                ['id' => 'ag-5', 'groupCode' => 'INC-01', 'groupName' => 'Interest & Processing Income', 'nature' => 'Income', 'parentGroup' => 'Direct Income'],
                ['id' => 'ag-6', 'groupCode' => 'EXP-01', 'groupName' => 'Deposit Interest & Commission', 'nature' => 'Expenses', 'parentGroup' => 'Direct Expenses'],
            ],
            'cheques' => [
                ['id' => 'chq-1', 'chequeNo' => '884102', 'chequeDate' => '2026-11-28', 'bankName' => 'HDFC Bank Ltd.', 'partyName' => 'Aarav Mehta', 'voucherNo' => 'RCT-2085', 'type' => 'Received', 'amount' => 25000, 'status' => 'Pending'],
                ['id' => 'chq-2', 'chequeNo' => '449201', 'chequeDate' => '2026-11-26', 'bankName' => 'ICICI Bank Ltd.', 'partyName' => 'Shree Ganesh Auto Wheels', 'voucherNo' => 'PMT-1039', 'type' => 'Issued', 'amount' => 75000, 'status' => 'Cleared', 'clearedDate' => '2026-11-28'],
            ],
            'appUsers' => [
                ['id' => 'au-1', 'username' => 'col.meera', 'fullName' => 'Meera Joshi', 'role' => 'Collector', 'linkedCode' => 'COL0201', 'mobile' => '9820445100', 'branchName' => 'Mumbai Corporate HQ', 'deviceStatus' => 'Active', 'lastSync' => '2026-12-01 09:45'],
                ['id' => 'au-2', 'username' => 'col.rohan', 'fullName' => 'Rohan Pawar', 'role' => 'Collector', 'linkedCode' => 'COL0202', 'mobile' => '9823119822', 'branchName' => 'Pune Deccan Branch', 'deviceStatus' => 'Active', 'lastSync' => '2026-12-01 09:12'],
                ['id' => 'au-3', 'username' => 'mem.aarav', 'fullName' => 'Aarav Mehta', 'role' => 'Member', 'linkedCode' => 'MEM01001', 'mobile' => '9819223410', 'branchName' => 'Mumbai Corporate HQ', 'deviceStatus' => 'Active', 'lastSync' => '2026-11-30 18:20'],
            ],
            'mobileApprovals' => [
                ['id' => 'ma-1', 'requestCode' => 'MOB-MEM-401', 'category' => 'Member Joining', 'submittedBy' => 'Meera Joshi', 'collectorCode' => 'COL0201', 'branchName' => 'Mumbai Corporate HQ', 'memberName' => 'Rakesh Tiwari', 'amount' => 1500, 'submittedAt' => '2026-12-01 09:15', 'details' => 'New Member Onboarding + 10 Shares + KYC', 'status' => 'Pending'],
                ['id' => 'ma-2', 'requestCode' => 'MOB-COL-109', 'category' => 'Collector Joining', 'submittedBy' => 'Rohan Pawar', 'collectorCode' => 'COL0202', 'branchName' => 'Pune Deccan Branch', 'memberName' => 'Pallavi Shinde', 'amount' => 0, 'submittedAt' => '2026-12-01 08:50', 'details' => 'New Field Advisor under COL0202', 'status' => 'Pending'],
                ['id' => 'ma-3', 'requestCode' => 'MOB-DEP-214', 'category' => 'Deposit', 'submittedBy' => 'Nikhil Shah', 'collectorCode' => 'COL0203', 'branchName' => 'Ahmedabad CG Road', 'memberName' => 'Harshad Parmar', 'amount' => 5000, 'submittedAt' => '2026-12-01 09:30', 'details' => 'New RD Account (Sanchay 24M)', 'status' => 'Pending'],
                ['id' => 'ma-4', 'requestCode' => 'MOB-REN-318', 'category' => 'Renewal', 'submittedBy' => 'Rohan Pawar', 'collectorCode' => 'COL0202', 'branchName' => 'Pune Deccan Branch', 'memberName' => 'Priya Kulkarni', 'amount' => 5000, 'submittedAt' => '2026-12-01 10:02', 'details' => 'RD Installment #23 Renewal for DEP003002', 'status' => 'Pending'],
                ['id' => 'ma-5', 'requestCode' => 'MOB-EMI-882', 'category' => 'Loan EMI Collection', 'submittedBy' => 'Meera Joshi', 'collectorCode' => 'COL0201', 'branchName' => 'Mumbai Corporate HQ', 'memberName' => 'Aarav Mehta', 'amount' => 12062, 'submittedAt' => '2026-12-01 10:15', 'details' => 'EMI #9 Collection for LN004001', 'status' => 'Pending'],
                ['id' => 'ma-6', 'requestCode' => 'MOB-NEMI-112', 'category' => 'Loan Non-EMI Collection', 'submittedBy' => 'Deepak Sharma', 'collectorCode' => 'COL0204', 'branchName' => 'Jaipur MI Road', 'memberName' => 'Sunita Rathore', 'amount' => 2500, 'submittedAt' => '2026-12-01 09:40', 'details' => 'Processing & Documentation Fee', 'status' => 'Pending'],
                ['id' => 'ma-7', 'requestCode' => 'MOB-SB-504', 'category' => 'Savings Account', 'submittedBy' => 'Meera Joshi', 'collectorCode' => 'COL0201', 'branchName' => 'Mumbai Corporate HQ', 'memberName' => 'Aarav Mehta', 'amount' => 10000, 'submittedAt' => '2026-12-01 10:08', 'details' => 'Cash deposit into SB005001 via Mobile App', 'status' => 'Pending'],
            ],
        ];

        $batch = [];
        foreach ($collections as $key => $items) {
            foreach ($items as $idx => $item) {
                $batch[] = [
                    'collection_key' => $key,
                    'record_id' => $item['id'],
                    'payload' => json_encode($item, JSON_UNESCAPED_UNICODE),
                    'sort_order' => count($items) - $idx,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }
        DB::table('erp_collection_records')->insert($batch);
    }
}
