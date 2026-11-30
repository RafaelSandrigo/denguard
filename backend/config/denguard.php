<?php

return [

    'municipio' => [
        'geocode' => env('DENGUARD_GEOCODE', '3506508'),
        'timezone' => env('DENGUARD_TIMEZONE', 'America/Sao_Paulo'),
    ],

    'visitas' => [
        'limite_por_minuto' => 30,
        'max_focos' => 3,
    ],

    'fotos' => [
        'disco' => 'public',
        'pasta' => 'focos',
        'max_kb' => 5120,
        'max_px' => 8000,
        'qualidade' => 85,
    ],

];
