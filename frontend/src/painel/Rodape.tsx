import { formatarDataHora } from './alerta'

const FONTES = [
  'IBGE (Censo 2022)',
  'Receita Federal (CNPJ)',
  'InfoDengue (Fiocruz e FGV)',
  'Open-Meteo',
  'OpenStreetMap',
  'Nominatim',
]

/**
 * Rodapé fixo: avisa que as visitas de campo são simuladas e credita as fontes de dados.
 *
 * Exemplo: `<Rodape dataReferencia="2026-11-29T18:00:00Z" />`
 */
export function Rodape({ dataReferencia }: { dataReferencia: string | null }) {
  return (
    <footer className="rodape">
      <span className="rodape__selo">Dados de campo simulados para demonstração</span>
      <span>Fontes: {FONTES.join(' · ')}</span>
      {dataReferencia && (
        <span className="rodape__referencia">Referência: {formatarDataHora(dataReferencia)}</span>
      )}
    </footer>
  )
}
