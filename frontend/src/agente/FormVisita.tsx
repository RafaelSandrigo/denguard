import { type FormEvent, useState } from 'react'
import { CampoFoto } from './CampoFoto'
import { guardarAgente } from './codigoAgente'
import { Escolha } from './Escolha'
import type { PontoProximo } from './geo'
import { DEPOSITOS, SIM_NAO, SITUACOES, TIPOS_IMOVEL } from './opcoes'
import {
  comFoco,
  comSituacao,
  type Foco,
  semPontoForaDoRaio,
  type Situacao,
  validarVisita,
  type Visita,
  VISITA_VAZIA,
} from './visita'

type FormVisitaProps = {
  // O código vive na tela: ele também aparece no cabeçalho e vale para a próxima visita.
  agente: string
  aoMudarAgente: (agente: string) => void
  proximos: PontoProximo[]
  enviando: boolean
  aoEnviar: (visita: Visita) => void
}

/**
 * Formulário da visita: tipo de imóvel, situação e foco, com o ponto estratégico e a foto quando
 * se aplicam. O botão diz o que falta até a visita poder ser enviada.
 *
 * Exemplo: `<FormVisita agente={agente} aoMudarAgente={setAgente} proximos={proximos} enviando={false} aoEnviar={registrar} />`
 */
export function FormVisita(props: FormVisitaProps) {
  const { agente, aoMudarAgente, proximos, enviando, aoEnviar } = props
  const [respostas, setVisita] = useState<Visita>(VISITA_VAZIA)
  const [tentou, setTentou] = useState(false)
  const visita = semPontoForaDoRaio({ ...respostas, agente }, proximos)
  const pendencias = validarVisita(visita)
  const mudar = (parcial: Partial<Visita>) => setVisita((atual) => ({ ...atual, ...parcial }))
  // Atualização funcional: a foto chega depois da compressão e não pode apagar o que mudou nesse meio-tempo.
  const mudarFoco = (parcial: Partial<Foco>) =>
    setVisita((atual) => ({ ...atual, foco: { ...atual.foco, ...parcial } }))
  const mudarSituacao = (situacao: Situacao) => setVisita((atual) => comSituacao(atual, situacao))

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    setTentou(true)
    if (pendencias.length) return
    guardarAgente(agente)
    aoEnviar(visita)
  }

  return (
    <form className="form-visita" onSubmit={enviar} noValidate>
      <CamposVisita
        visita={visita}
        proximos={proximos}
        aoMudar={mudar}
        aoMudarAgente={aoMudarAgente}
        aoMudarSituacao={mudarSituacao}
      />
      {comFoco(visita) && <CamposFoco foco={visita.foco} aoMudar={mudarFoco} />}
      {tentou && <ListaFaltas faltas={pendencias} />}
      {/* Continua clicável com pendências: o toque lista tudo o que falta de uma vez. */}
      <button
        type="submit"
        className={pendencias.length ? 'botao-principal botao-principal--falta' : 'botao-principal'}
        disabled={enviando}
      >
        {textoDoBotao(enviando, pendencias)}
      </button>
    </form>
  )
}

function textoDoBotao(enviando: boolean, pendencias: string[]): string {
  if (enviando) return 'Enviando…'
  return pendencias[0]?.replace(/\.$/, '') ?? 'Registrar visita'
}

type CamposVisitaProps = {
  visita: Visita
  proximos: PontoProximo[]
  aoMudar: (parcial: Partial<Visita>) => void
  aoMudarAgente: (agente: string) => void
  aoMudarSituacao: (situacao: Situacao) => void
}

function CamposVisita(props: CamposVisitaProps) {
  const { visita, proximos, aoMudar: mudar, aoMudarAgente, aoMudarSituacao } = props
  return (
    <>
      <label className="campo-texto">
        Seu código de agente
        <input
          value={visita.agente}
          placeholder="ex.: ACE-03"
          onChange={(e) => aoMudarAgente(e.target.value)}
        />
      </label>
      <Escolha
        rotulo="Tipo de imóvel"
        opcoes={TIPOS_IMOVEL}
        valor={visita.tipo_imovel}
        aoEscolher={(tipo_imovel) => mudar({ tipo_imovel })}
      />
      {visita.tipo_imovel === 'ponto_estrategico' && (
        <EscolhaPonto
          proximos={proximos}
          valor={visita.ponto_estrategico_id}
          aoEscolher={(id) => mudar({ ponto_estrategico_id: id })}
        />
      )}
      <Escolha
        rotulo="Situação"
        opcoes={SITUACOES}
        valor={visita.situacao}
        aoEscolher={aoMudarSituacao}
      />
      {/* Fechado ou recusado não foi vistoriado por dentro: a pergunta do foco nem aparece. */}
      {visita.situacao === 'trabalhado' && (
        <Escolha
          rotulo="Encontrou foco?"
          opcoes={SIM_NAO}
          valor={visita.tem_foco}
          aoEscolher={(tem_foco) => mudar({ tem_foco })}
        />
      )}
    </>
  )
}

function ListaFaltas({ faltas }: { faltas: string[] }) {
  if (faltas.length === 0) return null
  return (
    <ul className="form-visita__faltas" role="alert">
      {faltas.map((falta) => (
        <li key={falta}>{falta}</li>
      ))}
    </ul>
  )
}

type EscolhaPontoProps = {
  proximos: PontoProximo[]
  valor: number | null
  aoEscolher: (id: number) => void
}

function EscolhaPonto({ proximos, valor, aoEscolher }: EscolhaPontoProps) {
  if (proximos.length === 0) {
    return <p className="aviso">Nenhum ponto estratégico cadastrado a menos de 200 m.</p>
  }
  const opcoes = proximos.map(({ id, nome, distancia_m }) => ({
    valor: id,
    texto: nome,
    detalhe: `${distancia_m} m`,
  }))
  return (
    <Escolha
      rotulo="Qual ponto estratégico?"
      opcoes={opcoes}
      valor={valor}
      aoEscolher={aoEscolher}
    />
  )
}

function CamposFoco({ foco, aoMudar }: { foco: Foco; aoMudar: (parcial: Partial<Foco>) => void }) {
  return (
    <>
      <Escolha
        rotulo="Onde estava o foco?"
        opcoes={DEPOSITOS}
        valor={foco.tipo_deposito}
        aoEscolher={(tipo_deposito) => aoMudar({ tipo_deposito })}
      />
      <label className="campo-texto">
        Quantidade de depósitos com foco
        <input
          type="number"
          min={1}
          inputMode="numeric"
          value={foco.quantidade}
          onChange={(e) => aoMudar({ quantidade: Math.max(1, Number(e.target.value) || 1) })}
        />
      </label>
      <CampoFoto
        foto={foco.foto}
        rotulo="Tirar foto do foco (opcional)"
        aoEscolher={(foto) => aoMudar({ foto })}
      />
    </>
  )
}
