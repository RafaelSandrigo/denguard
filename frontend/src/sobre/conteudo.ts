// Texto da página pública (raiz do site). Fica separado do componente para o teste conferir que os
// pesos são os mesmos da view prioridade_setor (docs/db/02_view_prioridade_setor.sql).

export const TITULO_DA_PAGINA = 'Denguard: do alerta da cidade à ação no bairro'

// Os dois abaixo também estão no index.html, que buscadores e o cartão do WhatsApp leem sem
// rodar JavaScript; o teste confere que são iguais.
export const TITULO_DA_ABA = 'Denguard: onde agir primeiro contra a dengue'

export const DESCRICAO_PARA_BUSCA =
  'O Denguard mostra à vigilância em saúde quais áreas da cidade visitar primeiro para combater a dengue, com dados oficiais e o registro das equipes em campo.'

export const RESUMO =
  'O Denguard ajuda a vigilância em saúde do município a decidir onde agir primeiro contra a dengue. O alerta por cidade já existe; nós mostramos em qual bairro agir nesta semana, com as equipes disponíveis.'

export const REPOSITORIO = 'https://github.com/RafaelSandrigo/denguard'

export type Evidencia = { numero: string; rotulo: string }

// Fixos no texto para a página abrir sem a API. São do Censo 2022 e do CNPJ, que só mudam com uma
// nova carga do ETL. Visitas e denúncias ficam de fora: na demonstração são simuladas.
export const EVIDENCIAS: Evidencia[] = [
  { numero: '269', rotulo: 'setores de Birigui com nota de prioridade' },
  { numero: '44.519', rotulo: 'domicílios nesses setores, segundo o Censo 2022' },
  { numero: '65', rotulo: 'pontos estratégicos no mapa, achados nos dados abertos de CNPJ' },
]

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

export type Fonte = { nome: string; uso: string; url: string }

export const FONTES: Fonte[] = [
  {
    nome: 'IBGE',
    uso: 'setores censitários e Censo Demográfico 2022',
    url: 'https://www.ibge.gov.br/',
  },
  {
    nome: 'Receita Federal',
    uso: 'dados abertos de CNPJ',
    url: 'https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj',
  },
  {
    nome: 'InfoDengue (Fiocruz e FGV)',
    uso: 'alerta semanal por município',
    url: 'https://info.dengue.mat.br/',
  },
  {
    nome: 'Open-Meteo',
    uso: 'previsão de chuva e temperatura',
    url: 'https://open-meteo.com/',
  },
  {
    nome: 'OpenStreetMap',
    uso: 'mapa base e localização dos endereços',
    url: 'https://www.openstreetmap.org/',
  },
]

export const PRIVACIDADE = [
  'Nenhum dado de paciente: o alerta do InfoDengue é agregado por município e semana.',
  'Microempreendedores individuais (MEI) não aparecem no mapa, porque o endereço da empresa costuma ser a casa da pessoa; eles só contam na prioridade do setor.',
  'O CNPJ não é guardado: cada ponto recebe um código que não permite voltar ao CNPJ.',
  'As fotos perdem os metadados (EXIF e localização do celular) antes de serem gravadas, e telefone ou e-mail escritos na denúncia são mascarados.',
]

export type Pergunta = { pergunta: string; resposta: string }

export const PERGUNTAS: Pergunta[] = [
  {
    pergunta: 'O que é o Denguard?',
    resposta:
      'Um sistema que divide a cidade em áreas pequenas e mostra quais precisam de visita primeiro para combater a dengue.',
  },
  {
    pergunta: 'Quem usa?',
    resposta:
      'A vigilância em saúde do município, os agentes de combate às endemias e os moradores.',
  },
  {
    pergunta: 'Quanto custa?',
    resposta:
      'O código é aberto e gratuito, sob a licença MIT. O município precisa apenas de um servidor para hospedar.',
  },
  {
    pergunta: 'Os dados são reais?',
    resposta:
      'Os setores, os pontos estratégicos e o alerta de dengue são reais. As visitas e as denúncias desta demonstração são simuladas.',
  },
  {
    pergunta: 'O morador precisa se identificar para denunciar?',
    resposta:
      'Não. A denúncia usa a localização, uma descrição e uma foto opcional, sem nome nem cadastro.',
  },
  {
    pergunta: 'Funciona em outra cidade?',
    resposta:
      'Sim. As fontes cobrem todo o Brasil: é preciso configurar o município e gerar os dados dele.',
  },
]
