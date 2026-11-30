<?php

use App\Http\Controllers\AlertaController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PontoCegoController;
use App\Http\Controllers\PontoEstrategicoController;
use App\Http\Controllers\RankingController;
use App\Http\Controllers\SetorController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class);
    Route::get('/setores', SetorController::class);
    Route::get('/ranking', RankingController::class);
    Route::get('/pontos-cegos', PontoCegoController::class);
    Route::get('/pontos-estrategicos', PontoEstrategicoController::class);
    Route::get('/alerta', AlertaController::class);

    Route::get('/user', fn (Request $request) => $request->user())->middleware('auth:sanctum');
});
