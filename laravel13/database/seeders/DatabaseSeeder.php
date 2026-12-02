<?php

namespace Database\Seeders;

use App\Services\ErpSeedData;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        ErpSeedData::seed(false);
    }
}
