<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('companies', function (Blueprint $table) {
            $table->id();
            $table->string('company_name');
            $table->string('short_name', 40);
            $table->text('about')->nullable();
            $table->string('reg_no', 80);
            $table->string('pan', 20);
            $table->string('tan', 20)->nullable();
            $table->string('gstin', 20)->nullable();
            $table->string('category', 120)->nullable();
            $table->string('company_class', 80)->nullable();
            $table->decimal('auth_capital', 15, 2)->default(0);
            $table->decimal('paid_up_capital', 15, 2)->default(0);
            $table->string('state_of_regn', 80)->nullable();
            $table->date('date_of_incorporation')->nullable();
            $table->text('address')->nullable();
            $table->string('email')->nullable();
            $table->string('phone_no', 30)->nullable();
            $table->string('land_line', 30)->nullable();
            $table->longText('company_logo')->nullable();
            $table->longText('signatory')->nullable();
            $table->longText('login_logo')->nullable();
            $table->timestamps();
        });

        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('branch_code')->unique();
            $table->string('branch_name');
            $table->date('opening_date');
            $table->text('branch_address');
            $table->string('manager_name');
            $table->string('prefix', 12);
            $table->string('mobile_number', 20);
            $table->string('city', 80);
            $table->string('state', 80);
            $table->enum('status', ['Active', 'Inactive'])->default('Active');
            $table->timestamps();
        });

        Schema::create('finance_years', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('financial_year', 20)->unique();
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('status', ['Active', 'Closed', 'Upcoming'])->default('Active');
            $table->timestamps();
        });

        Schema::create('dep_schemes', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('scheme_code')->unique();
            $table->string('scheme_name');
            $table->enum('type', ['FD', 'RD', 'DRD', 'DD', 'MIS']);
            $table->enum('frequency', ['Daily', 'Weekly', 'Monthly'])->default('Monthly');
            $table->enum('payout_mode', ['Cumulative', 'Monthly Payout'])->default('Cumulative');
            $table->decimal('min_amount', 12, 2);
            $table->decimal('max_amount', 14, 2)->nullable();
            $table->integer('tenure_months');
            $table->decimal('roi_percent', 6, 2);
            $table->decimal('senior_bonus_percent', 6, 2)->default(0);
            $table->integer('lock_in_months')->default(0);
            $table->integer('grace_days')->default(0);
            $table->decimal('late_fee_percent', 6, 2)->default(0);
            $table->enum('status', ['Active', 'Inactive'])->default('Active');
            $table->timestamps();
        });

        Schema::create('members', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('member_code')->unique();
            $table->string('full_name');
            $table->string('guardian_name')->nullable();
            $table->date('dob')->nullable();
            $table->enum('gender', ['Male', 'Female', 'Other'])->default('Male');
            $table->string('mobile', 20);
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('city', 80)->nullable();
            $table->string('state', 80)->nullable();
            $table->string('branch_id', 64)->nullable();
            $table->string('branch_name')->nullable();
            $table->string('collector_id', 64)->nullable();
            $table->string('collector_name')->nullable();
            $table->string('occupation')->nullable();
            $table->string('nominee_name')->nullable();
            $table->string('nominee_relation')->nullable();
            $table->date('joining_date')->nullable();
            $table->enum('kyc_status', ['Pending', 'Uploaded', 'Approved', 'Rejected'])->default('Pending');
            $table->string('aadhaar_no', 32)->nullable();
            $table->string('pan_no', 20)->nullable();
            $table->longText('photo_url')->nullable();
            $table->integer('cibil_score')->nullable();
            $table->date('cibil_checked_at')->nullable();
            $table->string('cibil_remarks')->nullable();
            $table->decimal('cd_balance', 14, 2)->default(0);
            $table->integer('share_count')->default(0);
            $table->enum('status', ['Active', 'Blocked', 'Closed'])->default('Active');
            $table->string('block_reason')->nullable();
            $table->timestamps();
        });

        Schema::create('deposits', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('account_no')->unique();
            $table->string('member_id', 64);
            $table->string('member_code', 40)->nullable();
            $table->string('member_name')->nullable();
            $table->string('branch_name')->nullable();
            $table->string('collector_name')->nullable();
            $table->string('scheme_name');
            $table->enum('deposit_type', ['FD', 'RD', 'DRD', 'DD', 'MIS']);
            $table->enum('frequency', ['Daily', 'Weekly', 'Monthly'])->default('Monthly');
            $table->date('open_date');
            $table->date('maturity_date');
            $table->decimal('installment_amount', 14, 2);
            $table->integer('total_installments')->default(1);
            $table->decimal('total_deposited', 14, 2);
            $table->decimal('roi_percent', 6, 2);
            $table->integer('tenure_months');
            $table->decimal('maturity_amount', 14, 2);
            $table->decimal('monthly_payout', 14, 2)->nullable();
            $table->enum('status', ['Active', 'Matured', 'Pre-Matured', 'Closed'])->default('Active');
            $table->timestamps();
        });

        Schema::create('loans', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('loan_no')->unique();
            $table->enum('loan_category', ['Personal Loan', 'Gold Loan', 'Group Loan']);
            $table->string('member_id', 64);
            $table->string('member_code', 40)->nullable();
            $table->string('member_name')->nullable();
            $table->string('branch_id', 64)->nullable();
            $table->string('branch_name')->nullable();
            $table->string('collector_id', 64)->nullable();
            $table->string('collector_name')->nullable();
            $table->string('scheme_name');
            $table->date('apply_date');
            $table->date('disburse_date')->nullable();
            $table->decimal('principal_amount', 14, 2);
            $table->decimal('interest_rate', 6, 2);
            $table->enum('rate_type', ['Flat', 'Reducing'])->default('Reducing');
            $table->integer('tenure_months');
            $table->decimal('emi_amount', 14, 2);
            $table->integer('paid_emis')->default(0);
            $table->decimal('total_payable', 14, 2);
            $table->decimal('outstanding_amount', 14, 2);
            $table->date('next_due_date')->nullable();
            $table->integer('overdue_days')->default(0);
            $table->enum('status', ['Pending', 'Approved', 'Active', 'Closed', 'Rejected'])->default('Pending');
            $table->string('item_group')->nullable();
            $table->string('purity')->nullable();
            $table->decimal('gross_weight_grams', 10, 2)->nullable();
            $table->decimal('net_weight_grams', 10, 2)->nullable();
            $table->decimal('gold_valuation', 14, 2)->nullable();
            $table->string('locker_no')->nullable();
            $table->string('valuer_name')->nullable();
            $table->string('center_name')->nullable();
            $table->string('group_name')->nullable();
            $table->timestamps();
        });

        Schema::create('savings_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('account_no')->unique();
            $table->string('member_id', 64);
            $table->string('member_code', 40)->nullable();
            $table->string('member_name')->nullable();
            $table->string('branch_name')->nullable();
            $table->string('plan_name');
            $table->date('open_date');
            $table->decimal('balance', 14, 2)->default(0);
            $table->decimal('interest_rate', 6, 2);
            $table->enum('status', ['Active', 'Frozen', 'Closed'])->default('Active');
            $table->timestamps();
        });

        Schema::create('ledger_masters', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('ledger_code')->unique();
            $table->string('ledger_name')->unique();
            $table->string('group_name');
            $table->enum('nature', ['Assets', 'Liabilities', 'Income', 'Expenses']);
            $table->decimal('opening_balance', 15, 2)->default(0);
            $table->decimal('current_balance', 15, 2)->default(0);
            $table->enum('balance_type', ['Dr', 'Cr']);
            $table->timestamps();
        });

        Schema::create('vouchers', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('voucher_no')->unique();
            $table->date('date');
            $table->enum('voucher_type', ['Payment', 'Receipt', 'Journal', 'Contra']);
            $table->string('branch_name');
            $table->string('debit_ledger');
            $table->string('credit_ledger');
            $table->decimal('amount', 15, 2);
            $table->enum('payment_mode', ['Cash', 'Bank', 'Cheque', 'Adjustment'])->default('Cash');
            $table->text('narration')->nullable();
            $table->enum('status', ['Approved', 'Pending'])->default('Approved');
            $table->timestamps();
        });

        Schema::create('shares', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 64)->unique()->nullable();
            $table->string('folio_no')->unique();
            $table->string('certificate_no')->unique();
            $table->string('member_id', 64);
            $table->string('member_code', 40)->nullable();
            $table->string('member_name')->nullable();
            $table->date('allotment_date');
            $table->integer('num_shares');
            $table->decimal('face_value_per_share', 10, 2)->default(100);
            $table->decimal('total_value', 14, 2);
            $table->unsignedBigInteger('distinctive_from');
            $table->unsignedBigInteger('distinctive_to');
            $table->enum('status', ['Active', 'Transferred', 'Surrendered'])->default('Active');
            $table->timestamps();
        });

        // Unified persistence store for all remaining master, sub-ledger, config, and app workflow collections
        Schema::create('erp_collection_records', function (Blueprint $table) {
            $table->id();
            $table->string('collection_key', 64)->index();
            $table->string('record_id', 64);
            $table->json('payload');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['collection_key', 'record_id']);
        });

        Schema::create('erp_meta', function (Blueprint $table) {
            $table->string('meta_key', 64)->primary();
            $table->text('meta_value');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('erp_meta');
        Schema::dropIfExists('erp_collection_records');
        Schema::dropIfExists('shares');
        Schema::dropIfExists('vouchers');
        Schema::dropIfExists('ledger_masters');
        Schema::dropIfExists('savings_accounts');
        Schema::dropIfExists('loans');
        Schema::dropIfExists('deposits');
        Schema::dropIfExists('members');
        Schema::dropIfExists('dep_schemes');
        Schema::dropIfExists('finance_years');
        Schema::dropIfExists('branches');
        Schema::dropIfExists('companies');
    }
};
