const FONTES = [
  'IBGE (Censo 2022)',
  'Receita Federal (dados abertos de CNPJ)',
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
      {dataReferencia && <span>Referência: {formatarDataHora(dataReferencia)}</span>}
    </footer>
  )
}

function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  })
}
