<?php

namespace App\Http\Middleware;

use App\Services\ErpAuthService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ErpBearerAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $header = (string) $request->header('Authorization', '');
        $token = str_starts_with($header, 'Bearer ') ? trim(substr($header, 7)) : '';
        $user = $token !== '' ? ErpAuthService::verifyToken($token) : null;

        if (!$user) {
            return response()->json(['error' => 'Authentication required. Please sign in.'], 401);
        }

        $request->attributes->set('erpUser', $user);

        return $next($request);
    }
}
