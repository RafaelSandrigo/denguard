import { type FormEvent, useState } from 'react'
import { Escolha, type Opcao } from './Escolha'
import { comprimirFoto } from './foto'
import type { PontoProximo } from './geo'
import {
  type Foco,
  type Situacao,
  type TipoDeposito,
  type TipoImovel,
  validarVisita,
  type Visita,
  VISITA_VAZIA,
} from './visita'

const TIPOS_IMOVEL: Opcao<TipoImovel>[] = [
  { valor: 'residencia', texto: 'Residência' },
  { valor: 'comercio', texto: 'Comércio' },
  { valor: 'terreno_baldio', texto: 'Terreno baldio' },
  { valor: 'ponto_estrategico', texto: 'Ponto estratégico' },
  { valor: 'outro', texto: 'Outro' },
]
const SITUACOES: Opcao<Situacao>[] = [
  { valor: 'trabalhado', texto: 'Trabalhado' },
  { valor: 'fechado', texto: 'Fechado' },
  { valor: 'recusado', texto: 'Recusado' },
]
const SIM_NAO: Opcao<boolean>[] = [
  { valor: true, texto: 'Sim' },
  { valor: false, texto: 'Não' },
]
// Classificação de depósitos do Programa Nacional de Controle da Dengue.
const DEPOSITOS: Opcao<TipoDeposito>[] = [
  { valor: 'A1', texto: 'A1', detalhe: "Caixa d'água elevada" },
  { valor: 'A2', texto: 'A2', detalhe: 'Tambor, tanque, cisterna' },
  { valor: 'B', texto: 'B', detalhe: 'Vaso, prato, bebedouro' },
  { valor: 'C', texto: 'C', detalhe: 'Calha, ralo, piscina' },
  { valor: 'D1', texto: 'D1', detalhe: 'Pneu' },
  { valor: 'D2', texto: 'D2', detalhe: 'Lixo, sucata, garrafa' },
  { valor: 'E', texto: 'E', detalhe: 'Bromélia, oco de árvore' },
]
const CHAVE_AGENTE = 'denguard.agente'

type FormVisitaProps = {
  proximos: PontoProximo[]
  enviando: boolean
  aoEnviar: (visita: Visita) => void
}

/**
 * Formulário da visita: tipo de imóvel, situação e foco, com o ponto estratégico e a foto quando se aplicam.
 *
 * Exemplo: `<FormVisita proximos={proximos} enviando={false} aoEnviar={registrar} />`
 */
export function FormVisita({ proximos, enviando, aoEnviar }: FormVisitaProps) {
  const [visita, setVisita] = useState<Visita>({ ...VISITA_VAZIA, agente: lerAgente() })
  const [faltas, setFaltas] = useState<string[]>([])
  const mudar = (parcial: Partial<Visita>) => setVisita((atual) => ({ ...atual, ...parcial }))
  // Atualização funcional: a foto chega depois da compressão e não pode apagar o que mudou nesse meio-tempo.
  const mudarFoco = (parcial: Partial<Foco>) =>
    setVisita((atual) => ({ ...atual, foco: { ...atual.foco, ...parcial } }))

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const pendencias = validarVisita(visita)
    setFaltas(pendencias)
    if (pendencias.length) return
    guardarAgente(visita.agente)
    aoEnviar(visita)
  }

  return (
    <form className="form-visita" onSubmit={enviar} noValidate>
      <CamposVisita visita={visita} proximos={proximos} aoMudar={mudar} />
      {visita.tem_foco && <CamposFoco foco={visita.foco} aoMudar={mudarFoco} />}
      <ListaFaltas faltas={faltas} />
      <button type="submit" className="botao-principal" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Registrar visita'}
      </button>
    </form>
  )
}

type CamposVisitaProps = {
  visita: Visita
  proximos: PontoProximo[]
  aoMudar: (parcial: Partial<Visita>) => void
}

function CamposVisita({ visita, proximos, aoMudar: mudar }: CamposVisitaProps) {
  return (
    <>
      <label className="campo-texto">
        Seu código de agente
        <input
          value={visita.agente}
          placeholder="ex.: ACE-03"
          onChange={(e) => mudar({ agente: e.target.value })}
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
        aoEscolher={(situacao) => mudar({ situacao })}
      />
      <Escolha
        rotulo="Encontrou foco?"
        opcoes={SIM_NAO}
        valor={visita.tem_foco}
        aoEscolher={(tem_foco) => mudar({ tem_foco })}
      />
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
  const [comprimindo, setComprimindo] = useState(false)
  const [erroFoto, setErroFoto] = useState<string | null>(null)
  const escolherFoto = (arquivo: File | undefined) => {
    if (!arquivo) return
    setComprimindo(true)
    setErroFoto(null)
    comprimirFoto(arquivo)
      .then((foto) => aoMudar({ foto }))
      .catch(() => setErroFoto('Não deu para usar essa foto. Tire outra ou envie sem foto.'))
      .finally(() => setComprimindo(false))
  }
  return (
    <>
      <Escolha
        rotulo="Tipo de depósito"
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
      <label className="campo-foto">
        {comprimindo
          ? 'Preparando a foto…'
          : foco.foto
            ? 'Foto pronta ✓ (toque para trocar)'
            : 'Tirar foto do foco (opcional)'}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => escolherFoto(e.target.files?.[0])}
        />
      </label>
      {erroFoto && <p className="aviso aviso--erro">{erroFoto}</p>}
    </>
  )
}

// O código do agente fica no aparelho para não ser digitado a cada visita.
function lerAgente(): string {
  try {
    return localStorage.getItem(CHAVE_AGENTE) ?? ''
  } catch {
    return ''
  }
}

function guardarAgente(agente: string): void {
  try {
    localStorage.setItem(CHAVE_AGENTE, agente.trim())
  } catch {
    // Sem armazenamento (aba anônima): o agente só digita de novo na próxima visita.
  }
}
