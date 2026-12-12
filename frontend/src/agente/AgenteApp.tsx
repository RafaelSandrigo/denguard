import { useState } from 'react'
import { enviarVisita, type RespostaVisita } from '../api/agenteApi'
import type { HttpClient } from '../api/httpClient'
import { fetchPontosEstrategicos, fetchSetores } from '../api/painelApi'
import type { SetoresCollection, SetorProps } from '../api/types'
import { AvisoLocalManual } from '../local/AvisoLocalManual'
import { BotaoMarcarAgora } from '../local/BotaoMarcarAgora'
import { EscolhaLocal } from '../local/EscolhaLocal'
import { useLocalDoUsuario } from '../local/useLocalDoUsuario'
import { type EstadoRecurso, useRecurso } from '../painel/useRecurso'
import './agente.css'
import { CabecalhoAgente } from './CabecalhoAgente'
import { CartaoVizinhanca } from './CartaoVizinhanca'
import { lerAgente } from './codigoAgente'
import { FormVisita } from './FormVisita'
import { type Coordenada, pontosProximos, setorDoPonto } from './geo'
import type { Localizador } from './localizador'
import { mensagemParaUsuario } from './mensagemErro'
import { type Registro, Resultado } from './Resultado'
import { comPosicaoAtualizada, montarFormVisita, type Visita } from './visita'

type AgenteAppProps = { http: HttpClient; localizador: Localizador }
type Envio = { registro: Registro | null; erro: string | null; enviando: boolean }

const SEM_ENVIO: Envio = { registro: null, erro: null, enviando: false }

/**
 * Tela do agente de endemias (/agente): onde ele está, os pontos estratégicos por perto e o
 * registro da visita, que devolve a nova posição do setor no ranking.
 *
 * Exemplo: `<AgenteApp http={new FetchHttpClient()} localizador={new LocalizadorNavegador()} />`
 */
export function AgenteApp({ http, localizador }: AgenteAppProps) {
  const setores = useRecurso(fetchSetores, http)
  const onde = useLocalDoUsuario(localizador, setores.dados)
  const { local, motivo } = onde
  const manual = local?.precisao_m === null
  const pontos = useRecurso(fetchPontosEstrategicos, http)
  const [agente, setAgente] = useState(lerAgente)
  const { envio, setor, registrar, limpar } = useRegistroDeVisita(http, local, setores)
  const proximos = pontos.dados && local ? pontosProximos(pontos.dados, local) : null

  const tela = (
    // Escondida, não desmontada, enquanto se marca o local: o formulário preenchido fica.
    <main className="campo" hidden={motivo !== null}>
      <CabecalhoAgente
        agente={agente}
        posicao={local}
        buscando={onde.buscando && !manual}
        setor={setor}
        setoresCarregados={setores.dados !== null}
        erroSetores={setores.erro}
      />
      <div className="campo__corpo">
        <CartaoVizinhanca
          erro={manual ? null : onde.erro}
          buscando={onde.buscando}
          setor={setor}
          proximos={proximos}
          erroPontos={pontos.erro}
          aoAtualizar={manual ? undefined : onde.atualizar}
          aoCorrigir={local && !manual ? onde.corrigir : undefined}
        />
        {onde.buscando && !local && <BotaoMarcarAgora aoMarcar={onde.corrigir} />}
        {envio.erro && (
          <p className="aviso aviso--erro" role="alert">
            {envio.erro}
          </p>
        )}
        {envio.registro ? (
          <Resultado registro={envio.registro} setor={setor} aoNovaVisita={limpar} />
        ) : (
          local && (
            <>
              {manual && <AvisoLocalManual aoAlterar={onde.corrigir} />}
              <FormVisita
                agente={agente}
                aoMudarAgente={setAgente}
                proximos={proximos ?? []}
                enviando={envio.enviando}
                aoEnviar={registrar}
              />
            </>
          )
        )}
      </div>
    </main>
  )

  return (
    <>
      {tela}
      {motivo && (
        <EscolhaLocal
          contexto="Visita de campo"
          motivo={motivo}
          erro={onde.erro}
          inicial={local}
          setores={setores.dados}
          tentandoGps={onde.buscando}
          aoConfirmar={onde.confirmar}
          aoTentarGps={onde.tentarGps}
          aoVoltar={local ? onde.voltar : undefined}
        />
      )}
    </>
  )
}

// O setor onde o agente está, já com a posição devolvida pela última visita, e o envio dela.
function useRegistroDeVisita(
  http: HttpClient,
  posicao: Coordenada | null,
  setores: EstadoRecurso<SetoresCollection>,
) {
  const [envio, setEnvio] = useState<Envio>(SEM_ENVIO)
  // Fica depois de "Registrar outra visita", para o cartão não voltar à posição antiga.
  const [ultima, setUltima] = useState<RespostaVisita | null>(null)
  const bruto: SetorProps | null =
    setores.dados && posicao ? setorDoPonto(setores.dados, posicao) : null
  const setor = bruto && comPosicaoAtualizada(bruto, ultima)

  const registrar = (visita: Visita) => {
    if (!posicao) return
    const posicaoAnterior = setor?.ranking ?? null
    setEnvio({ ...SEM_ENVIO, enviando: true })
    enviarVisita(http, montarFormVisita(visita, posicao))
      .then((resposta) => {
        setUltima(resposta)
        setEnvio({ ...SEM_ENVIO, registro: { resposta, visita, posicaoAnterior } })
      })
      .catch((motivo: unknown) => setEnvio({ ...SEM_ENVIO, erro: mensagemParaUsuario(motivo) }))
  }

  return { envio, setor, registrar, limpar: () => setEnvio(SEM_ENVIO) }
}
