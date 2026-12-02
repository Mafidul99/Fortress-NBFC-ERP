<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class ErpAuthService
{
    public const META_PASS_KEY = 'erp_admin_password_hash';

    public static function mapRoleType(string $accessType): string
    {
        $lower = strtolower($accessType);
        if (str_contains($lower, 'branch')) {
            return 'Branch';
        }
        if (str_contains($lower, 'collector')) {
            return 'Collector';
        }
        if (str_contains($lower, 'member')) {
            return 'Member';
        }
        return 'Admin';
    }

    public static function envPasscode(): string
    {
        return trim((string) env('ERP_ADMIN_PASSCODE', ''));
    }

    public static function storedHash(): ?string
    {
        $val = DB::table('erp_meta')->where('meta_key', self::META_PASS_KEY)->value('meta_value');
        return $val ? (string) $val : null;
    }

    public static function authConfigured(): bool
    {
        return self::envPasscode() !== '' || self::storedHash() !== null;
    }

    public static function claimPasscode(string $password): void
    {
        DB::table('erp_meta')->updateOrInsert(
            ['meta_key' => self::META_PASS_KEY],
            [
                'meta_value' => Hash::make($password),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    public static function verifyCredentials(string $password): bool
    {
        $env = self::envPasscode();
        if ($env !== '') {
            return hash_equals(hash('sha256', $env), hash('sha256', $password));
        }
        $stored = self::storedHash();
        if ($stored) {
            return Hash::check($password, $stored);
        }
        return false;
    }

    public static function resolveUserProfile(string $usernameInput, ?string $branchName = null, ?string $financialYear = null): ?array
    {
        $needle = strtolower(trim($usernameInput));
        if ($needle === '') {
            return null;
        }

        $activeFy = $financialYear
            ?: (string) (DB::table('finance_years')->where('status', 'Active')->value('financial_year') ?? '2026-2027');
        $defaultBranch = (string) (DB::table('branches')->where('status', 'Active')->value('branch_name') ?? 'Mumbai Corporate HQ');

        $systemUsers = DB::table('erp_collection_records')
            ->where('collection_key', 'systemUsers')
            ->get();

        foreach ($systemUsers as $row) {
            $u = json_decode((string) $row->payload, true);
            if (!is_array($u) || ($u['status'] ?? '') !== 'Active') {
                continue;
            }
            $uname = strtolower((string) ($u['username'] ?? ''));
            $email = strtolower((string) ($u['email'] ?? ''));
            if ($uname === $needle || $email === $needle) {
                $access = (string) ($u['accessType'] ?? 'Super Admin');
                return [
                    'username' => (string) $u['username'],
                    'fullName' => (string) $u['fullName'],
                    'email' => (string) ($u['email'] ?? ''),
                    'accessType' => $access,
                    'roleType' => self::mapRoleType($access),
                    'branchName' => $branchName ?: (string) ($u['branchName'] ?? $defaultBranch),
                    'financialYear' => $activeFy,
                ];
            }
        }

        $appUsers = DB::table('erp_collection_records')
            ->where('collection_key', 'appUsers')
            ->get();

        foreach ($appUsers as $row) {
            $u = json_decode((string) $row->payload, true);
            if (!is_array($u) || ($u['deviceStatus'] ?? '') !== 'Active') {
                continue;
            }
            if (strtolower((string) ($u['username'] ?? '')) === $needle) {
                $role = (string) ($u['role'] ?? 'Collector');
                return [
                    'username' => (string) $u['username'],
                    'fullName' => (string) $u['fullName'],
                    'email' => strtolower((string) $u['username']) . '@fortressfinance.in',
                    'accessType' => $role,
                    'roleType' => self::mapRoleType($role),
                    'branchName' => $branchName ?: (string) ($u['branchName'] ?? $defaultBranch),
                    'financialYear' => $activeFy,
                ];
            }
        }

        return null;
    }

    private static function signingKey(): string
    {
        $configured = (string) (env('ERP_SESSION_SECRET') ?: config('app.key', ''));
        if ($configured !== '') {
            return $configured;
        }
        $existing = DB::table('erp_meta')->where('meta_key', 'erp_session_hmac_key')->value('meta_value');
        if ($existing) {
            return (string) $existing;
        }
        $generated = bin2hex(random_bytes(32));
        DB::table('erp_meta')->updateOrInsert(
            ['meta_key' => 'erp_session_hmac_key'],
            ['meta_value' => $generated, 'created_at' => now(), 'updated_at' => now()]
        );
        return $generated;
    }

    public static function signToken(array $user): string
    {
        $payload = [
            'user' => $user,
            'exp' => time() + (24 * 60 * 60),
        ];
        $encoded = rtrim(strtr(base64_encode((string) json_encode($payload, JSON_UNESCAPED_UNICODE)), '+/', '-_'), '=');
        $rawSig = hash_hmac('sha256', $encoded, self::signingKey(), true);
        $sig = rtrim(strtr(base64_encode($rawSig), '+/', '-_'), '=');
        return $encoded . '.' . $sig;
    }

    public static function verifyToken(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 2) {
            return null;
        }
        [$encoded, $sig] = $parts;
        $rawSig = hash_hmac('sha256', $encoded, self::signingKey(), true);
        $expected = rtrim(strtr(base64_encode($rawSig), '+/', '-_'), '=');
        if (!hash_equals($expected, $sig)) {
            return null;
        }

        $padded = str_pad(strtr($encoded, '-_', '+/'), strlen($encoded) % 4 === 0 ? strlen($encoded) : strlen($encoded) + 4 - (strlen($encoded) % 4), '=', STR_PAD_RIGHT);
        $decoded = json_decode((string) base64_decode($padded), true);
        if (!is_array($decoded) || empty($decoded['exp']) || (int) $decoded['exp'] < time() || empty($decoded['user']['username'])) {
            return null;
        }

        return $decoded['user'];
    }
}
