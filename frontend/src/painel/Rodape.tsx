const FONTES = [
  'IBGE (Censo 2022)',
  'Receita Federal (dados abertos de CNPJ)',
  'InfoDengue (Fiocruz e FGV)',
  'Open-Meteo',
  'OpenStreetMap',
  'Nominatim',
]

/**
 * Rodapé fixo: credita as fontes de dados. O aviso de dados simulados fica no cabeçalho.
 *
 * Exemplo: `<Rodape />`
 */
export function Rodape() {
  return (
    <footer className="rodape">
      <span>Fontes: {FONTES.join(' · ')}</span>
    </footer>
  )
}
