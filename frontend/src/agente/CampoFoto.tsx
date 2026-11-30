import { useState } from 'react'
import { comprimirFoto } from './foto'

type CampoFotoProps = { foto: Blob | null; rotulo: string; aoEscolher: (foto: Blob) => void }

/**
 * Botão que abre a câmera do celular e devolve a foto já comprimida (sem EXIF). Usado na visita
 * do agente e na denúncia do morador.
 *
 * Exemplo: `<CampoFoto foto={foto} rotulo="Tirar foto (opcional)" aoEscolher={setFoto} />`
 */
export function CampoFoto({ foto, rotulo, aoEscolher }: CampoFotoProps) {
  const [comprimindo, setComprimindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const escolher = (arquivo: File | undefined) => {
    if (!arquivo) return
    setComprimindo(true)
    setErro(null)
    comprimirFoto(arquivo)
      .then(aoEscolher)
      .catch(() => setErro('Não deu para usar essa foto. Tire outra ou envie sem foto.'))
      .finally(() => setComprimindo(false))
  }
  return (
    <>
      <label className="campo-foto">
        {comprimindo ? 'Preparando a foto…' : foto ? 'Foto pronta ✓ (toque para trocar)' : rotulo}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => escolher(e.target.files?.[0])}
        />
      </label>
      {erro && <p className="aviso aviso--erro">{erro}</p>}
    </>
  )
}
