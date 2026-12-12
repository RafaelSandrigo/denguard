import { useEffect, useState } from 'react'
import type { HttpClient } from '../api/httpClient'
import {
  carregarImpressao,
  imprimirQuandoPronto,
  parametrosDaBusca,
  type DadosImpressao,
} from './impressao'
import { PlanoImpresso } from './PlanoImpresso'
import './impressao.css'

type ImprimirPlanoAppProps = { http: HttpClient; busca: string }
type Estado = { dados: DadosImpressao | null; erro: string | null }

/**
 * Rota /plano/imprimir: carrega o plano com os parâmetros da URL e abre a impressão do navegador
 * quando os dados e as fontes estão prontos.
 *
 * Exemplo: `<ImprimirPlanoApp http={http} busca={window.location.search} />`
 */
export function ImprimirPlanoApp({ http, busca }: ImprimirPlanoAppProps) {
  const [estado, setEstado] = useState<Estado>({ dados: null, erro: null })

  useEffect(() => {
    let obsoleta = false
    carregarImpressao(http, parametrosDaBusca(busca))
      .then((dados) => !obsoleta && setEstado({ dados, erro: null }))
      .catch((motivo: Error) => !obsoleta && setEstado({ dados: null, erro: motivo.message }))
    return () => {
      obsoleta = true
    }
  }, [http, busca])

  useEffect(() => {
    if (estado.dados) void imprimirQuandoPronto(document.fonts, () => window.print())
  }, [estado.dados])

  if (estado.erro) return <p className="impressao__aviso">Falha ao gerar o plano: {estado.erro}</p>
  if (!estado.dados) return <p className="impressao__aviso">Montando o plano para impressão…</p>
  return (
    <>
      <div className="impressao__acoes">
        <button type="button" onClick={() => window.print()}>
          Imprimir de novo
        </button>
      </div>
      <PlanoImpresso {...estado.dados} />
    </>
  )
}
