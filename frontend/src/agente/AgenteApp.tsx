import { useState } from 'react'
import { enviarVisita, type RespostaVisita } from '../api/agenteApi'
import type { HttpClient } from '../api/httpClient'
import { fetchPontosEstrategicos, fetchSetores } from '../api/painelApi'
import type { SetorProps } from '../api/types'
import { Logo } from '../marca/Logo'
import { useRecurso } from '../painel/useRecurso'
import { pluralizar, separarRotulo } from '../painel/setor'
import './agente.css'
import { FormVisita } from './FormVisita'
import { type PontoProximo, pontosProximos, setorDoPonto } from './geo'
import { mensagemParaUsuario } from './mensagemErro'
import type { Localizador, Posicao } from './localizador'
import { useLocalizacao } from './useLocalizacao'
import { comPosicaoAtualizada, montarFormVisita, type Visita } from './visita'

type AgenteAppProps = { http: HttpClient; localizador: Localizador }
type Envio = { resposta: RespostaVisita | null; erro: string | null; enviando: boolean }

/**
 * Tela do agente de endemias (/agente): onde ele está, os pontos estratégicos por perto e o
 * registro da visita, que devolve a nova posição do setor no ranking.
 *
 * Exemplo: `<AgenteApp http={new FetchHttpClient()} localizador={new LocalizadorNavegador()} />`
 */
export function AgenteApp({ http, localizador }: AgenteAppProps) {
  const local = useLocalizacao(localizador)
  const setores = useRecurso(fetchSetores, http)
  const pontos = useRecurso(fetchPontosEstrategicos, http)
  const [envio, setEnvio] = useState<Envio>({ resposta: null, erro: null, enviando: false })
  // Fica depois de "Registrar outra visita", para o cartão não voltar à posição antiga.
  const [ultima, setUltima] = useState<RespostaVisita | null>(null)
  const setorBruto =
    setores.dados && local.posicao ? setorDoPonto(setores.dados, local.posicao) : null
  const setor = setorBruto && comPosicaoAtualizada(setorBruto, ultima)
  const proximos = pontos.dados && local.posicao ? pontosProximos(pontos.dados, local.posicao) : []

  const registrar = (visita: Visita) => {
    if (!local.posicao) return
    setEnvio({ resposta: null, erro: null, enviando: true })
    enviarVisita(http, montarFormVisita(visita, local.posicao))
      .then((resposta) => {
        setUltima(resposta)
        setEnvio({ resposta, erro: null, enviando: false })
      })
      .catch((motivo: unknown) =>
        setEnvio({ resposta: null, erro: mensagemParaUsuario(motivo), enviando: false }),
      )
  }

  return (
    <main className="agente">
      <header className="agente__topo">
        <strong>
          <Logo tamanho={24} />
          Denguard
        </strong>{' '}
        <span>Visita de campo</span>
      </header>
      <CartaoLocal
        posicao={local.posicao}
        erro={local.erro}
        buscando={local.buscando}
        setor={setor}
        proximos={proximos}
        aoAtualizar={local.atualizar}
      />
      {envio.erro && (
        <p className="aviso aviso--erro" role="alert">
          {envio.erro}
        </p>
      )}
      {envio.resposta ? (
        <Resultado
          resposta={envio.resposta}
          setor={setor}
          aoNovaVisita={() => setEnvio({ resposta: null, erro: null, enviando: false })}
        />
      ) : (
        local.posicao && (
          <FormVisita proximos={proximos} enviando={envio.enviando} aoEnviar={registrar} />
        )
      )}
    </main>
  )
}

type CartaoLocalProps = {
  posicao: Posicao | null
  erro: string | null
  buscando: boolean
  setor: SetorProps | null
  proximos: PontoProximo[]
  aoAtualizar: () => void
}

function CartaoLocal({ posicao, erro, buscando, setor, proximos, aoAtualizar }: CartaoLocalProps) {
  return (
    <section className="cartao" aria-live="polite">
      {buscando && <p>Buscando sua localização…</p>}
      {erro && <p className="aviso aviso--erro">{erro}</p>}
      {posicao && !buscando && <Onde setor={setor} posicao={posicao} proximos={proximos} />}
      <button type="button" className="botao-secundario" onClick={aoAtualizar} disabled={buscando}>
        Atualizar localização
      </button>
    </section>
  )
}

function Onde({
  setor,
  posicao,
  proximos,
}: {
  setor: SetorProps | null
  posicao: Posicao
  proximos: PontoProximo[]
}) {
  const vencidos = proximos.filter(({ vencido }) => vencido).length
  return (
    <>
      <p className="cartao__rotulo">Você está em</p>
      <p className="cartao__destaque">
        {setor ? separarRotulo(setor.rotulo).titulo : 'Fora da área atendida (Birigui)'}
      </p>
      {setor && (
        <p className="cartao__rotulo">
          {setor.ranking}º no ranking de prioridade · precisão do GPS{' '}
          {Math.round(posicao.precisao_m)} m
        </p>
      )}
      <p>
        {pluralizar(proximos.length, 'ponto estratégico', 'pontos estratégicos')} a menos de 200 m
        {vencidos > 0 && (
          <strong className="texto-alerta"> · {pluralizar(vencidos, 'vencido', 'vencidos')}</strong>
        )}
      </p>
    </>
  )
}

type ResultadoProps = {
  resposta: RespostaVisita
  setor: SetorProps | null
  aoNovaVisita: () => void
}

function Resultado({ resposta, setor, aoNovaVisita }: ResultadoProps) {
  const nome = setor ? separarRotulo(setor.rotulo).titulo : `O setor ${resposta.cd_setor}`
  return (
    <section className="cartao cartao--sucesso" role="status">
      <p className="cartao__rotulo">Visita registrada ✓</p>
      <p className="cartao__destaque">
        {nome} agora está em {resposta.setor.ranking}º lugar no ranking
      </p>
      <p>Prioridade {resposta.setor.prioridade.toFixed(2).replace('.', ',')}</p>
      <button type="button" className="botao-principal" onClick={aoNovaVisita}>
        Registrar outra visita
      </button>
    </section>
  )
}
