<?php

return [

    'municipio' => [
        'geocode' => env('DENGUARD_GEOCODE', '3506508'),
        'timezone' => env('DENGUARD_TIMEZONE', 'America/Sao_Paulo'),
    ],

    // Padrões do GET /plano-semana: as equipes e os setores por equipe podem vir na query string (1 a 10 cada).
    'plano_semana' => [
        'equipes' => 4,
        'setores_por_equipe' => 4,
        'agentes_por_equipe' => 5,
        'max_equipes' => 10,
        'max_setores_por_equipe' => 10,
    ],

    'visitas' => [
        'limite_por_minuto' => 30,
        'max_focos' => 3,
    ],

    // Rota pública, sem login: o limite por minuto é o do contrato; o por hora barra o spam lento do mesmo IP.
    'denuncias' => [
        'limite_por_minuto' => 5,
        'limite_por_hora' => 30,
        'max_descricao' => 500,
        // Uma denúncia pendente a até raio_m metros, criada há menos de janela_horas, já cobre o novo aviso (M28).
        'duplicata' => [
            'raio_m' => 30,
            'janela_horas' => 24,
        ],
        // Teto de denúncias novas por setor e por hora: barra o cadastro em massa vindo de muitos IPs, que o
        // limite por IP não pega. Duplicatas não contam.
        'teto_por_setor_hora' => 10,
    ],

    'fotos' => [
        'disco' => 'public',
        'pastas' => [
            'focos' => 'focos',
            'denuncias' => 'denuncias',
        ],
        'max_kb' => 5120,
        'max_px' => 8000,
        // O GD abre a foto inteira na memória (4 bytes por pixel, x2 ao girar): 16 MP cabem folgados nos 256 MB
        // do PHP e cobrem a foto padrão de celular (12 MP). Acima disso, 422 em vez de estourar a memória.
        'max_megapixels' => 16,
        'qualidade' => 85,
    ],

];
