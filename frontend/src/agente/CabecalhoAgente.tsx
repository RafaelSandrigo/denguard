import type { SetorProps } from '../api/types'
import { Logo } from '../marca/Logo'
import { separarRotulo } from '../painel/setor'
import type { Posicao } from './localizador'

type CabecalhoAgenteProps = {
  agente: string
  posicao: Posicao | null
  buscando: boolean
  setor: SetorProps | null
  setoresCarregados: boolean
  erroSetores: string | null
}

/**
 * Faixa azul da tela do agente: a marca, o código dele e o lugar onde ele está.
 *
 * Exemplo: `<CabecalhoAgente agente="ACE-03" posicao={posicao} buscando={false} setor={setor} setoresCarregados erroSetores={null} />`
 */
export function CabecalhoAgente(props: CabecalhoAgenteProps) {
  const { agente } = props
  return (
    <header className="campo__topo campo__topo--agente">
      <div className="campo__marca">
        <Logo tamanho={32} fundo="escuro" />
        <strong>Denguard</strong>
        <span>· Visita de campo</span>
        {agente.trim() && <span className="campo__agente">{agente.trim()}</span>}
      </div>
      <div aria-live="polite">
        <Lugar {...props} />
      </div>
    </header>
  )
}

function Lugar(props: CabecalhoAgenteProps) {
  const { posicao, buscando, setor, setoresCarregados, erroSetores } = props
  if (erroSetores) return <p className="campo__lugar">Setores indisponíveis agora</p>
  if (buscando || (posicao && !setoresCarregados)) {
    return <p className="campo__lugar">Buscando sua localização…</p>
  }
  if (!posicao) return null
  const gps = `precisão do GPS ${Math.round(posicao.precisao_m)} m`
  if (!setor) {
    return (
      <>
        <p className="campo__lugar">Fora da área atendida (Birigui)</p>
        <p>{gps}</p>
      </>
    )
  }
  const { titulo, complemento } = separarRotulo(setor.rotulo)
  return (
    <>
      <p className="campo__rotulo">Você está em</p>
      <p className="campo__lugar">{titulo}</p>
      <p>{[complemento, gps].filter(Boolean).join(' · ')}</p>
    </>
  )
}
