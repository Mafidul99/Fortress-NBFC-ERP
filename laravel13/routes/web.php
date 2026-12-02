<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

Route::get('/{any?}', function () {
    $spaEntry = public_path('index.html');
    if (File::exists($spaEntry)) {
        return response()->file($spaEntry);
    }

    return response()->json([
        'service' => 'Fortress NBFC ERP — Laravel 13 API',
        'status' => 'running',
        'api_health' => url('/api/health'),
        'instructions' => 'Run `npm run build` in the project root and copy `dist/*` into `public/` to serve the React SPA directly from Laravel 13.',
    ]);
})->where('any', '^(?!api).*$');
