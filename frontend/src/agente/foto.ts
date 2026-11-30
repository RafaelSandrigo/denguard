const LADO_MAXIMO = 1280
const QUALIDADE_JPEG = 0.8

/**
 * Tamanho da foto reduzida mantendo a proporção, com o maior lado em `maximo` pixels.
 *
 * Exemplo: `dimensoesReduzidas(4000, 3000)` devolve `{ largura: 1280, altura: 960 }`
 */
export function dimensoesReduzidas(
  largura: number,
  altura: number,
  maximo = LADO_MAXIMO,
): { largura: number; altura: number } {
  const escala = Math.min(1, maximo / Math.max(largura, altura))
  return { largura: Math.round(largura * escala), altura: Math.round(altura * escala) }
}

/**
 * Reduz a foto da câmera para JPEG de até 1280 px antes do envio. Redesenhar no canvas também
 * descarta o EXIF (com a localização do celular); a API remove de novo, por garantia.
 *
 * Exemplo: `const blob = await comprimirFoto(input.files[0])`
 */
export async function comprimirFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo)
  const { largura, altura } = dimensoesReduzidas(imagem.width, imagem.height)
  const canvas = document.createElement('canvas')
  canvas.width = largura
  canvas.height = altura
  canvas.getContext('2d')?.drawImage(imagem, 0, 0, largura, altura)
  imagem.close()
  return new Promise((resolver, rejeitar) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolver(blob) : rejeitar(new Error(`não foi possível comprimir "${arquivo.name}"`)),
      'image/jpeg',
      QUALIDADE_JPEG,
    ),
  )
}
