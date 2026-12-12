import { useEffect, useLayoutEffect } from 'react'
import { Logo } from '../marca/Logo'
import { linkDaTela } from '../painel/linkDaTela'
import { aplicarTema, temaDoNavegador } from '../tema/tema'
import {
  EVIDENCIAS,
  FATORES,
  FONTES,
  PERGUNTAS,
  PRIVACIDADE,
  PUBLICOS,
  REPOSITORIO,
  RESUMO,
  TITULO_DA_ABA,
  TITULO_DA_PAGINA,
} from './conteudo'
import './sobre.css'

type SobreAppProps = { busca: string }

/**
 * Página pública do projeto (raiz do site): o que o Denguard faz, para quem, como calcula a prioridade
 * e de onde vêm os dados. Não depende da API, então abre mesmo se o banco estiver fora.
 *
 * Exemplo: `<SobreApp busca={window.location.search} />`
 */
export function SobreApp({ busca }: SobreAppProps) {
  useEffect(() => {
    document.title = TITULO_DA_ABA
  }, [])
  // Segue a escolha feita no painel ou a do sistema; a página pública não tem botão. Antes da
  // primeira pintura, para não piscar no claro nem baixar a logo do outro tema.
  useLayoutEffect(() => aplicarTema(temaDoNavegador()), [])

  return (
    <main className="sobre">
      <header className="sobre__topo">
        <p className="sobre__marca">
          <Logo tamanho={220} versao="completa" />
        </p>
        <h1>{TITULO_DA_PAGINA}</h1>
        <p className="sobre__resumo">{RESUMO}</p>
        <a className="sobre__botao" href={linkDaTela('/painel', busca)}>
          Abrir o painel
        </a>
      </header>
      <Problema />
      <Evidencias />
      <ParaQuem busca={busca} />
      <ComoFunciona />
      <Dados />
      <Privacidade />
      <Perguntas />
      <Rodape />
    </main>
  )
}

function Problema() {
  return (
    <section className="sobre__secao">
      <h2>O que o Denguard faz</h2>
      <p>
        Divide a cidade em setores censitários do IBGE e dá a cada um uma nota de prioridade, de 0 a
        1, que junta o risco do lugar, o trabalho de campo já feito e os focos encontrados. O painel
        mostra no mapa onde agir primeiro, explica o motivo de cada prioridade e monta o plano da
        semana, dividindo os setores mais urgentes entre as equipes por proximidade.
      </p>
      <p>
        No topo do painel, o alerta semanal do InfoDengue mostra o nível de transmissão da cidade e
        se os casos estão subindo. O projeto começou por Birigui (SP).
      </p>
    </section>
  )
}

function Evidencias() {
  return (
    <section className="sobre__secao">
      <h2>O que já funciona em Birigui</h2>
      <p className="sobre__selo">Finalista do Hack Brasil 2026</p>
      <ul className="sobre__cartoes">
        {EVIDENCIAS.map(({ numero, rotulo }) => (
          <li key={rotulo} className="sobre__cartao">
            <strong className="sobre__numero">{numero}</strong>
            <p>{rotulo}</p>
          </li>
        ))}
      </ul>
      <p>
        O alerta da semana vem do InfoDengue, da Fiocruz e da FGV. O código é aberto e tem testes
        automáticos: <a href={REPOSITORIO}>veja no GitHub</a>.
      </p>
    </section>
  )
}

function ParaQuem({ busca }: SobreAppProps) {
  return (
    <section className="sobre__secao">
      <h2>Para quem é</h2>
      <ul className="sobre__cartoes">
        {PUBLICOS.map(({ quem, uso }) => (
          <li key={quem} className="sobre__cartao">
            <h3>{quem}</h3>
            <p>{uso}</p>
          </li>
        ))}
      </ul>
      <p className="sobre__links">
        Telas de campo: <a href={linkDaTela('/agente', busca)}>visita do agente</a> e{' '}
        <a href={linkDaTela('/denuncia', busca)}>denúncia do morador</a>.
      </p>
    </section>
  )
}

function ComoFunciona() {
  return (
    <section className="sobre__secao">
      <h2>Como a prioridade é calculada</h2>
      <p>Quatro fatores, cada um de 0 a 1, com estes pesos:</p>
      <ul className="sobre__fatores">
        {FATORES.map(({ nome, peso, descricao }) => (
          <li key={nome}>
            <span className="sobre__peso">{peso}%</span>
            <div>
              <h3>{nome}</h3>
              <p>{descricao}</p>
            </div>
          </li>
        ))}
      </ul>
      <p>
        Toda prioridade é explicável: ao clicar num setor, o painel mostra o valor de cada fator e
        os motivos, como &ldquo;sem vistoria nos últimos 30 dias&rdquo; ou &ldquo;ponto cego&rdquo;.
        O cálculo é atualizado a cada visita registrada e conferido por testes automáticos.
      </p>
    </section>
  )
}

function Dados() {
  return (
    <section className="sobre__secao">
      <h2>De onde vêm os dados</h2>
      <ul className="sobre__lista">
        {FONTES.map(({ nome, uso, url }) => (
          <li key={nome}>
            <a href={url}>{nome}</a>: {uso}
          </li>
        ))}
      </ul>
      <p>
        As fontes cobrem todos os municípios do Brasil. Para levar o Denguard a outra cidade, basta
        trocar o código do município na configuração e gerar os dados dela; o cálculo e as telas são
        os mesmos.
      </p>
      <p className="sobre__aviso">
        As visitas e denúncias desta demonstração são simuladas, para mostrar o sistema funcionando.
        Os dados de setores, pontos estratégicos e alerta são reais.
      </p>
    </section>
  )
}

function Privacidade() {
  return (
    <section className="sobre__secao">
      <h2>Privacidade</h2>
      <ul className="sobre__lista">
        {PRIVACIDADE.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

function Perguntas() {
  return (
    <section className="sobre__secao">
      <h2>Perguntas frequentes</h2>
      {PERGUNTAS.map(({ pergunta, resposta }) => (
        <div key={pergunta}>
          <h3>{pergunta}</h3>
          <p>{resposta}</p>
        </div>
      ))}
    </section>
  )
}

function Rodape() {
  return (
    <footer className="sobre__rodape">
      <p>
        Feito por Rafael, Felipe e Roberto, de Birigui, no Hack Brasil 2026. Código aberto sob a
        licença MIT. Por trás: ETL em Python, PostgreSQL com PostGIS, API em Laravel e painel em
        React, tudo em Docker.
      </p>
    </footer>
  )
}
