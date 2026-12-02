<?php

use App\Http\Controllers\NbfcErpController;
use App\Http\Middleware\ErpBearerAuth;
use Illuminate\Support\Facades\Route;

// Public Health & Authentication Endpoints
Route::get('/health', [NbfcErpController::class, 'health']);
Route::get('/auth/status', [NbfcErpController::class, 'authStatus']);
Route::post('/auth/setup', [NbfcErpController::class, 'authSetup']);
Route::post('/auth/login', [NbfcErpController::class, 'authLogin']);
Route::get('/auth/me', [NbfcErpController::class, 'authMe']);
Route::post('/auth/logout', [NbfcErpController::class, 'authLogout']);

// Protected ERP Workspace Endpoints (Requires Bearer Session Token)
Route::middleware([ErpBearerAuth::class])->group(function () {
    Route::get('/bootstrap', [NbfcErpController::class, 'bootstrap']);
    Route::get('/dashboard', [NbfcErpController::class, 'dashboard']);

    Route::put('/company', [NbfcErpController::class, 'updateCompany']);

    // Generic Master & Entity Collections (All 46 ERP Collections)
    Route::get('/collection/{name}', [NbfcErpController::class, 'indexCollection']);
    Route::post('/collection/{name}', [NbfcErpController::class, 'storeCollection']);
    Route::put('/collection/{name}/{id}', [NbfcErpController::class, 'updateCollection']);
    Route::delete('/collection/{name}/{id}', [NbfcErpController::class, 'destroyCollection']);

    // Member & Compulsory Deposit Operations
    Route::post('/members/{id}/cibil', [NbfcErpController::class, 'cibilCheck']);
    Route::post('/transactions/member-ledger', [NbfcErpController::class, 'postMemberLedger']);
    Route::post('/cd/generate-interest', [NbfcErpController::class, 'generateCdInterest']);
    Route::post('/cd/withdraw', [NbfcErpController::class, 'withdrawCd']);

    // Loan Lifecycle
    Route::post('/loans/group-emi', [NbfcErpController::class, 'collectGroupEmi']);
    Route::post('/loans/{id}/approve', [NbfcErpController::class, 'approveLoan']);
    Route::post('/loans/{id}/disburse', [NbfcErpController::class, 'disburseLoan']);
    Route::post('/loans/{id}/collect-emi', [NbfcErpController::class, 'collectLoanEmi']);
    Route::post('/loans/{id}/settle', [NbfcErpController::class, 'settleLoan']);

    // Deposit Projection & Maturity
    Route::post('/deposits/calculate', [NbfcErpController::class, 'calculateDeposit']);
    Route::post('/maturity/{id}/decide', [NbfcErpController::class, 'decideMaturity']);

    // Savings & Transfers
    Route::post('/savings/transaction', [NbfcErpController::class, 'savingsTransaction']);
    Route::post('/savings/transfer/{id}/decide', [NbfcErpController::class, 'decideSavingsTransfer']);

    // Mobile App Approvals, Share Allotments & Demo Reset
    Route::post('/mobile-approvals/{id}/decide', [NbfcErpController::class, 'decideMobileApproval']);
    Route::post('/shares/allot', [NbfcErpController::class, 'allotShares']);
    Route::post('/reset-demo', [NbfcErpController::class, 'resetDemo']);
});
