/**
 * Círculo de confirmação das telas de campo. Decorativo: o título ao lado já diz que deu certo.
 *
 * Exemplo: `<SeloOk /><h2>Denúncia enviada ✓</h2>`
 */
export function SeloOk() {
  return (
    <svg
      className="selo-ok"
      width="56"
      height="56"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M7.5 12.5l3 3 6-6.5" />
    </svg>
  )
}
