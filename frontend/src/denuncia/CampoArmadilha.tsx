type CampoArmadilhaProps = { valor: string; aoMudar: (valor: string) => void }

/**
 * Honeypot: campo que o morador não vê nem alcança, mas que um bot preenche ao varrer o formulário.
 * Fica fora da tela por CSS (não `display: none`, que alguns bots ignoram) e sem foco de teclado.
 * A API descarta em silêncio a denúncia que chega com ele preenchido.
 *
 * Exemplo: `<CampoArmadilha valor={denuncia.site} aoMudar={(site) => setDenuncia({ ...denuncia, site })} />`
 */
export function CampoArmadilha({ valor, aoMudar }: CampoArmadilhaProps) {
  return (
    <div className="campo-armadilha" aria-hidden="true">
      <label>
        Site
        <input
          type="text"
          name="site"
          tabIndex={-1}
          autoComplete="off"
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
        />
      </label>
    </div>
  )
}
