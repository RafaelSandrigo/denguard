<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_health_reports_test_database_and_installed_postgis(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('database', 'denguard_test');
        $this->assertMatchesRegularExpression('/^\d+\.\d+/', (string) $response->json('postgis'));
    }
}
