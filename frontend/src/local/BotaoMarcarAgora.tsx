/**
 * Atalho para o mapa enquanto o GPS não responde: para quem não quer ou não pode esperar.
 *
 * Exemplo: `<BotaoMarcarAgora aoMarcar={onde.corrigir} />`
 */
export function BotaoMarcarAgora({ aoMarcar }: { aoMarcar: () => void }) {
  return (
    <button type="button" className="botao-secundario" onClick={aoMarcar}>
      Marcar no mapa agora
    </button>
  )
}
