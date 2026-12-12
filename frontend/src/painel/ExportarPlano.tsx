import { useEffect, useMemo, useState } from 'react'
import type { PlanoSemana, PontosEstrategicosCollection } from '../api/types'
import { copiarTexto } from '../plano/copiar'
import { parametrosDoPlano, urlImpressao } from '../plano/impressao'
import { formatarPlanoCompletoWhatsapp, formatarPlanoWhatsapp } from '../plano/planoWhatsapp'
import { cruzarPontosVencidos } from '../plano/pontosDoPlano'
import './exportar.css'

const TEMPO_COPIADO_MS = 2000
const CHAVE_COMPLETO = 'completo'

type ExportarPlanoProps = { plano: PlanoSemana; pontos: PontosEstrategicosCollection | null }
type Texto = { chave: string; rotulo: string; texto: string }
type Aviso = { chave: string; copiou: boolean }

/**
 * Saídas do plano para usar fora do sistema: texto de cada equipe e do plano completo para o
 * WhatsApp (copiar ou compartilhar) e o link da versão para imprimir.
 *
 * Exemplo: `<ExportarPlano plano={plano} pontos={pontos.dados} />`
 */
export function ExportarPlano({ plano, pontos }: ExportarPlanoProps) {
  const textos = useMemo(() => montarTextos(plano, pontos), [plano, pontos])
  const [aviso, setAviso] = useState<Aviso | null>(null)
  useEffect(() => {
    if (!aviso) return
    const espera = window.setTimeout(() => setAviso(null), TEMPO_COPIADO_MS)
    return () => window.clearTimeout(espera)
  }, [aviso])

  const copiar = ({ chave, texto }: Texto) =>
    void copiarTexto(texto).then((copiou) => setAviso({ chave, copiou }))
  const [completo, ...porEquipe] = textos
  return (
    <div className="exportar" role="group" aria-label="Exportar plano">
      <ul className="exportar__lista">
        {[...porEquipe, completo].map((item) => (
          <LinhaExportar key={item.chave} item={item} aviso={aviso} aoCopiar={copiar} />
        ))}
      </ul>
      <a
        className="exportar__botao exportar__botao--imprimir"
        href={urlImpressao(parametrosDoPlano(plano), window.location.search)}
        target="_blank"
        rel="noopener"
      >
        Imprimir plano
      </a>
    </div>
  )
}

function montarTextos(plano: PlanoSemana, pontos: PontosEstrategicosCollection | null): Texto[] {
  const cruzados = cruzarPontosVencidos(plano, pontos)
  const urlAgente = `${window.location.origin}/agente`
  const completo: Texto = {
    chave: CHAVE_COMPLETO,
    rotulo: 'Plano completo',
    texto: formatarPlanoCompletoWhatsapp(plano, cruzados, urlAgente),
  }
  const porEquipe = plano.equipes.map(({ equipe }) => ({
    chave: `equipe-${equipe}`,
    rotulo: `Equipe ${equipe}`,
    texto: formatarPlanoWhatsapp(plano, equipe, cruzados, urlAgente),
  }))
  return [completo, ...porEquipe]
}

type LinhaExportarProps = { item: Texto; aviso: Aviso | null; aoCopiar: (item: Texto) => void }

function LinhaExportar({ item, aviso, aoCopiar }: LinhaExportarProps) {
  const completo = item.chave === CHAVE_COMPLETO
  return (
    <li className="exportar__linha">
      {!completo && <span className="exportar__rotulo">{item.rotulo}</span>}
      <button
        type="button"
        className="exportar__botao"
        aria-live="polite"
        onClick={() => aoCopiar(item)}
      >
        {rotuloCopiar(completo, aviso?.chave === item.chave ? aviso : null)}
      </button>
      {typeof navigator.share === 'function' && (
        <button
          type="button"
          className="exportar__botao"
          onClick={() => void navigator.share({ text: item.texto }).catch(() => undefined)}
        >
          Compartilhar
        </button>
      )}
    </li>
  )
}

function rotuloCopiar(completo: boolean, aviso: Aviso | null): string {
  if (aviso) return aviso.copiou ? 'Copiado' : 'Não deu para copiar'
  return completo ? 'Copiar plano completo' : 'Copiar para WhatsApp'
}
