import { useMemo } from 'react'
import { BotaoFechar } from './BotaoFechar'
import { type ItemDaLista, linhasDeBaixo } from './itens'
import { ItemLista } from './ItemLista'
import type { Fechar } from './useSobreposicao'

type ListaCompletaProps = {
  titulo: string
  subtitulo: string
  itens: ItemDaLista[]
  fechar: Fechar
  aoSelecionar: (cdSetor: string) => void
}

/**
 * Todos os itens da lista em duas colunas, sobre o mapa, com a linha de detalhe que não cabe na
 * coluna da direita (risco e cobertura, motivos do plano ou rua da denúncia).
 *
 * Exemplo: `<ListaCompleta titulo="Pontos cegos" subtitulo="..." itens={itens} fechar={fechar} aoSelecionar={abrir} />`
 */
export function ListaCompleta({
  titulo,
  subtitulo,
  itens,
  fechar,
  aoSelecionar,
}: ListaCompletaProps) {
  const linhas = useMemo(() => linhasDeBaixo(itens), [itens])
  return (
    <>
      <CabecalhoLista titulo={titulo} subtitulo={subtitulo} fechar={fechar} />
      <ul className="lista-completa">
        {itens.map((item, indice) => (
          <li key={item.chave}>
            <ItemLista
              item={item}
              linhaDeBaixo={linhas[indice]}
              comDetalhe
              aoSelecionar={(cdSetor) => fechar(() => aoSelecionar(cdSetor))}
            />
          </li>
        ))}
      </ul>
    </>
  )
}

type PontoVencido = { id: number; nome: string; dias_sem_vistoria: number | null }

/**
 * Pontos estratégicos com vistoria vencida nos setores do plano, do mais atrasado ao menos.
 *
 * Exemplo: `<ListaPesVencidos pontos={plano.pontos_estrategicos_vencidos} fechar={fechar} />`
 */
export function ListaPesVencidos({ pontos, fechar }: { pontos: PontoVencido[]; fechar: Fechar }) {
  return (
    <>
      <CabecalhoLista
        titulo={`Pontos estratégicos vencidos (${pontos.length})`}
        subtitulo="Nos setores do plano desta semana, do mais atrasado ao menos"
        fechar={fechar}
      />
      <ul className="lista-completa">
        {pontos.map(({ id, nome, dias_sem_vistoria }) => (
          <li key={id} className="pe-vencido">
            <b className="pe pe--vencido" />
            <strong>{nome}</strong>
            <span>
              {dias_sem_vistoria === null
                ? 'nunca vistoriado'
                : `${dias_sem_vistoria} dias sem vistoria`}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

type CabecalhoListaProps = Pick<ListaCompletaProps, 'titulo' | 'subtitulo' | 'fechar'>

function CabecalhoLista({ titulo, subtitulo, fechar }: CabecalhoListaProps) {
  return (
    <header className="lista-completa__cabecalho">
      <div>
        <h2>{titulo}</h2>
        <p className="lateral__subtitulo">{subtitulo}</p>
      </div>
      <BotaoFechar rotulo="Fechar (Esc)" aoFechar={() => fechar()} />
    </header>
  )
}
