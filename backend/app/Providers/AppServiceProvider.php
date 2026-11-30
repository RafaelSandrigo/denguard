<?php

namespace App\Providers;

use App\Contracts\PhotoSanitizer;
use App\Services\GdPhotoSanitizer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /** @var array<class-string, class-string> */
    public array $bindings = [
        PhotoSanitizer::class => GdPhotoSanitizer::class,
    ];

    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('visitas', fn (Request $request): Limit => Limit::perMinute(
            (int) config('denguard.visitas.limite_por_minuto'),
        )->by((string) $request->ip()));

        // Dois limites na mesma rota precisam de chaves distintas, senão dividem o mesmo contador.
        RateLimiter::for('denuncias', fn (Request $request): array => [
            Limit::perMinute((int) config('denguard.denuncias.limite_por_minuto'))->by('minuto:'.$request->ip()),
            Limit::perHour((int) config('denguard.denuncias.limite_por_hora'))->by('hora:'.$request->ip()),
        ]);
    }
}
