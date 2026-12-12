import type { Path } from 'leaflet'
import { useMemo } from 'react'
import { Pane, Polyline } from 'react-leaflet'
import type { PlanoSemana, SetoresCollection } from '../api/types'
import { corEquipe } from './cores'
import { centroDoSetor } from './geometria'

type CamadaRotasProps = { plano: PlanoSemana; setores: SetoresCollection }

/**
 * Linha de cada equipe ligando os setores dela na ordem das paradas do plano.
 *
 * Exemplo: `<CamadaRotas plano={plano} setores={setores} />`
 */
export function CamadaRotas({ plano, setores }: CamadaRotasProps) {
  const rotas = useMemo(() => {
    const centros = new Map(
      setores.features.map(({ geometry, properties }) => [
        properties.cd_setor,
        centroDoSetor(geometry),
      ]),
    )
    return plano.equipes.map(({ equipe, setores: paradas }) => ({
      equipe,
      // A chave muda com as paradas: a linha nova é redesenhada do começo.
      chave: paradas.map(({ cd_setor }) => cd_setor).join('-'),
      pontos: paradas.flatMap(({ cd_setor }) => {
        const centro = centros.get(cd_setor)
        return centro ? [centro] : []
      }),
    }))
  }, [plano, setores])

  return (
    // Painel próprio acima dos polígonos: o destaque do setor sob o mouse não cobre a linha.
    <Pane name="rotas" style={{ zIndex: 450, pointerEvents: 'none' }}>
      {rotas.map(({ equipe, chave, pontos }) => (
        <RotaEquipe key={chave} equipe={equipe} pontos={pontos} />
      ))}
    </Pane>
  )
}

// Duas linhas: a de baixo, clara, separa a rota dos setores pintados com a mesma cor.
function RotaEquipe({ equipe, pontos }: { equipe: number; pontos: [number, number][] }) {
  return (
    <>
      <Polyline
        positions={pontos}
        pathOptions={{ color: '#ffffff', weight: 7, className: 'rota' }}
        interactive={false}
        eventHandlers={AO_ENTRAR}
      />
      <Polyline
        positions={pontos}
        pathOptions={{ color: corEquipe(equipe), weight: 3.5, className: 'rota' }}
        interactive={false}
        eventHandlers={AO_ENTRAR}
      />
    </>
  )
}

// Comprimento normalizado em 1: o CSS anima o traço sem saber quantos pixels a rota tem, e o
// zoom, que muda esses pixels, não corta a linha.
const AO_ENTRAR = {
  add: ({ target }: { target: Path }) => target.getElement()?.setAttribute('pathLength', '1'),
}
