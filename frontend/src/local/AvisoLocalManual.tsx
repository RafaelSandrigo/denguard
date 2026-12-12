/**
 * Lembra que o ponto foi marcado à mão e deixa trocá-lo.
 *
 * Exemplo: `<AvisoLocalManual aoAlterar={corrigir} />`
 */
export function AvisoLocalManual({ aoAlterar }: { aoAlterar: () => void }) {
  return (
    <p className="local-manual">
      Local marcado manualmente ·{' '}
      <button type="button" onClick={aoAlterar}>
        Alterar
      </button>
    </p>
  )
}
