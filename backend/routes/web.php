<?php

use Illuminate\Support\Facades\Route;

// O frontend é uma SPA separada (frontend/), servida pelo nginx. O Laravel atende só /api, /sanctum e /up.
Route::get('/', fn () => response()->json(['app' => config('app.name')]));
