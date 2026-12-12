import { useState } from 'react'
import type { Coordenada } from '../agente/geo'
import { Logo } from '../marca/Logo'
import { AcoesSecundarias, type AcoesSecundariasProps } from './AcoesSecundarias'
import { CENTRO_DE_BIRIGUI, dentroDeBirigui } from './birigui'
import { BotaoConfirmar, type BotaoConfirmarProps } from './BotaoConfirmar'
import { CartaoEscolha } from './CartaoEscolha'
import './local.css'
import { MapaEscolha } from './MapaEscolha'

type EscolhaLocalProps = Omit<BotaoConfirmarProps, 'ponto'> &
  AcoesSecundariasProps & {
    // Qual tela pediu o local, mostrado ao lado da marca.
    contexto: 'Visita de campo' | 'Denúncia'
    // O local atual, já marcado quando a tela abre para correção.
    inicial: Coordenada | null
  }

/**
 * Tela cheia para marcar o local no mapa, quando o GPS falha, cai fora da cidade ou erra.
 *
 * Exemplo: `<EscolhaLocal contexto="Denúncia" motivo="gps" erro={erro} inicial={null} setores={setores} tentandoGps={false} aoConfirmar={confirmar} aoTentarGps={tentarGps} />`
 */
export function EscolhaLocal(props: EscolhaLocalProps) {
  const { contexto, inicial, setores, aoConfirmar, ...saidas } = props
  const [marcado, setMarcado] = useState(() =>
    inicial && dentroDeBirigui(setores, inicial) ? inicial : null,
  )
  const [centroInicial] = useState(() => marcado ?? CENTRO_DE_BIRIGUI)
  return (
    <main className="marcar-local">
      <div className="marcar-local__conteudo">
        <header className="marcar-local__topo">
          <div className="campo__marca">
            <Logo tamanho={28} />
            <strong>Denguard</strong>
            <span>· {contexto}</span>
          </div>
          <h1>Onde fica o local?</h1>
          <p>Toque no mapa para marcar o ponto.</p>
        </header>
        <MapaEscolha centroInicial={centroInicial} marcado={marcado} aoMarcar={setMarcado} />
        <CartaoEscolha ponto={marcado} setores={setores} />
        <AcoesSecundarias {...saidas} />
      </div>
      <footer className="marcar-local__rodape">
        <BotaoConfirmar ponto={marcado} setores={setores} aoConfirmar={aoConfirmar} />
      </footer>
    </main>
  )
}
