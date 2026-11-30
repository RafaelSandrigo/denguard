import { useCallback, useState } from 'react'
import type { HttpClient } from '../api/httpClient'
import { fetchPlanoSemana } from '../api/painelApi'
import type { PlanoSemana as Plano, SetorDoPlano, Urgencia } from '../api/types'
import { formatarIndice } from './setor'
import { useRecurso } from './useRecurso'

const URGENCIAS: Record<Urgencia, string> = {
  baixa: 'Urgência baixa',
  moderada: 'Urgência moderada',
  alta: 'Urgência alta',
  critica: 'Urgência crítica',
}
const PES_VISIVEIS = 6

type PlanoSemanaProps = { http: HttpClient; aoSelecionar: (cdSetor: string) => void }

/**
 * Plano da semana: o gestor informa quantas equipes tem e recebe os setores de cada uma,
 * com os motivos, mais os pontos estratégicos vencidos. Gerado por template na API, sem IA.
 *
 * Exemplo: `<PlanoSemana http={http} aoSelecionar={setSelecionado} />`
 */
export function PlanoSemana({ http, aoSelecionar }: PlanoSemanaProps) {
  const [equipes, setEquipes] = useState(4)
  const [setoresPorEquipe, setSetoresPorEquipe] = useState(3)
  const buscar = useCallback(
    (cliente: HttpClient) => fetchPlanoSemana(cliente, equipes, setoresPorEquipe),
    [equipes, setoresPorEquipe],
  )
  const plano = useRecurso(buscar, http)

  return (
    <section className="lateral__bloco plano" aria-label="Plano da semana">
      <h2>Plano da semana</h2>
      <div className="plano__campos">
        <CampoNumero rotulo="Equipes" valor={equipes} maximo={10} aoMudar={setEquipes} />
        <CampoNumero
          rotulo="Setores por equipe"
          valor={setoresPorEquipe}
          maximo={6}
          aoMudar={setSetoresPorEquipe}
        />
      </div>
      {plano.erro && <p className="painel__aviso">Falha ao gerar o plano: {plano.erro}</p>}
      {plano.dados && <ConteudoPlano plano={plano.dados} aoSelecionar={aoSelecionar} />}
    </section>
  )
}

type CampoNumeroProps = {
  rotulo: string
  valor: number
  maximo: number
  aoMudar: (valor: number) => void
}

function CampoNumero({ rotulo, valor, maximo, aoMudar }: CampoNumeroProps) {
  return (
    <label className="campo">
      {rotulo}
      <input
        type="number"
        min={1}
        max={maximo}
        value={valor}
        onChange={(evento) =>
          aoMudar(Math.min(Math.max(Number(evento.target.value) || 1, 1), maximo))
        }
      />
    </label>
  )
}

function ConteudoPlano({
  plano,
  aoSelecionar,
}: {
  plano: Plano
  aoSelecionar: (cdSetor: string) => void
}) {
  return (
    <>
      <p className={`urgencia urgencia--${plano.urgencia}`}>
        {URGENCIAS[plano.urgencia]} · alerta nível {plano.alerta.nivel}, tendência{' '}
        {plano.alerta.tendencia}
        {plano.denuncias_pendentes > 0 && ` · ${plano.denuncias_pendentes} denúncias pendentes`}
      </p>
      {plano.equipes.map(({ equipe, setores }) => (
        <div key={equipe} className="plano__equipe">
          <h3>Equipe {equipe}</h3>
          <ol>
            {setores.map((setor) => (
              <ItemPlano key={setor.cd_setor} setor={setor} aoSelecionar={aoSelecionar} />
            ))}
          </ol>
        </div>
      ))}
      <PesVencidos pontos={plano.pontos_estrategicos_vencidos} />
    </>
  )
}

function ItemPlano({
  setor,
  aoSelecionar,
}: {
  setor: SetorDoPlano
  aoSelecionar: (cdSetor: string) => void
}) {
  return (
    <li>
      <button type="button" className="plano__setor" onClick={() => aoSelecionar(setor.cd_setor)}>
        <span className="plano__linha">
          <strong title={setor.rotulo}>{setor.rotulo}</strong>
          <span>{formatarIndice(setor.prioridade)}</span>
        </span>
        <small>{setor.motivos.join(' · ') || 'rotina'}</small>
      </button>
    </li>
  )
}

function PesVencidos({ pontos }: { pontos: Plano['pontos_estrategicos_vencidos'] }) {
  if (pontos.length === 0) return null
  const restantes = pontos.length - PES_VISIVEIS
  return (
    <div className="plano__equipe">
      <h3>Pontos estratégicos vencidos ({pontos.length})</h3>
      <ul>
        {pontos.slice(0, PES_VISIVEIS).map(({ id, nome, dias_sem_vistoria }) => (
          <li key={id}>
            {nome} ·{' '}
            {dias_sem_vistoria === null
              ? 'nunca vistoriado'
              : `${dias_sem_vistoria} dias sem vistoria`}
          </li>
        ))}
      </ul>
      {restantes > 0 && <p className="lateral__subtitulo">e mais {restantes}</p>}
    </div>
  )
}
