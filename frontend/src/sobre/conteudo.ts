// Texto da página pública (raiz do site). Fica separado do componente para o teste conferir que os
// pesos são os mesmos da view prioridade_setor (docs/db/02_view_prioridade_setor.sql).

export const TITULO_DA_PAGINA = 'Denguard: do alerta da cidade à ação no bairro'

export type Fator = { nome: string; peso: number; descricao: string }

export const FATORES: Fator[] = [
  {
    nome: 'Risco estrutural',
    peso: 40,
    descricao:
      'Condições do setor no Censo 2022 do IBGE que favorecem criadouros: abastecimento de água inadequado, lixo sem coleta e densidade de moradores.',
  },
  {
    nome: 'Falta de vistoria',
    peso: 30,
    descricao:
      'Quanto dos domicílios do setor foi vistoriado nos últimos 30 dias. Setor de risco alto e quase sem vistoria vira ponto cego.',
  },
  {
    nome: 'Focos encontrados',
    peso: 20,
    descricao:
      'Proporção de imóveis vistoriados com foco do mosquito. Sem vistoria no mês, o sistema usa o risco estrutural como estimativa e avisa.',
  },
  {
    nome: 'Pontos estratégicos vencidos',
    peso: 10,
    descricao:
      'Borracharias, ferros-velhos, desmanches e outros locais que acumulam água, achados nos dados abertos de CNPJ, sem vistoria há mais de 15 dias.',
  },
]

export type Publico = { quem: string; uso: string }

export const PUBLICOS: Publico[] = [
  {
    quem: 'Vigilância em saúde e coordenação de endemias do município',
    uso: 'Vê no mapa onde agir primeiro, entende o motivo de cada prioridade e gera o plano da semana a partir do número de equipes.',
  },
  {
    quem: 'Agentes de combate às endemias',
    uso: 'Registram a visita pelo celular, com o setor e os pontos estratégicos próximos achados pelo GPS. A prioridade do setor é recalculada a cada visita.',
  },
  {
    quem: 'Moradores',
    uso: 'Avisam de água parada pelo celular, sem cadastro e sem dado pessoal. A denúncia aparece no mapa da equipe.',
  },
]

export const FONTES = [
  'IBGE: setores censitários e Censo Demográfico 2022',
  'Receita Federal: dados abertos de CNPJ',
  'InfoDengue (Fiocruz e FGV): alerta semanal por município',
  'Open-Meteo: previsão de chuva e temperatura',
  'OpenStreetMap: mapa base e geocodificação (Nominatim)',
]

export const PRIVACIDADE = [
  'Nenhum dado de paciente: o alerta do InfoDengue é agregado por município e semana.',
  'Microempreendedores individuais (MEI) não aparecem no mapa, porque o endereço da empresa costuma ser a casa da pessoa; eles só contam na prioridade do setor.',
  'O CNPJ não é guardado: cada ponto recebe um código que não permite voltar ao CNPJ.',
  'As fotos perdem os metadados (EXIF e localização do celular) antes de serem gravadas, e telefone ou e-mail escritos na denúncia são mascarados.',
]
