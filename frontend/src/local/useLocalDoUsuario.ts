import { useLayoutEffect, useRef, useState } from 'react'
import type { Coordenada } from '../agente/geo'
import type { Localizador } from '../agente/localizador'
import { useLocalizacao } from '../agente/useLocalizacao'
import type { SetoresCollection } from '../api/types'
import { dentroDeBirigui } from './birigui'
import { resolverLocal } from './resolverLocal'

/**
 * O local da pessoa nas telas de campo: GPS quando ele serve, ponto marcado no mapa quando não.
 *
 * Exemplo: `const { local, motivo, confirmar } = useLocalDoUsuario(localizador, setores.dados)`
 */
export function useLocalDoUsuario(localizador: Localizador, setores: SetoresCollection | null) {
  const gps = useLocalizacao(localizador)
  const [manual, setManual] = useState<Coordenada | null>(null)
  const [aberta, setAberta] = useState(false)
  // A resposta do GPS chega depois do toque: a conferência usa os setores desse momento.
  const setoresAtuais = useRef(setores)
  useLayoutEffect(() => {
    setoresAtuais.current = setores
  }, [setores])
  const { local, motivo } = resolverLocal({
    gps: gps.posicao,
    buscando: gps.buscando,
    manual,
    aberta,
    setores,
  })

  const fechar = () => {
    gps.cancelar()
    setAberta(false)
  }
  const confirmar = (ponto: Coordenada) => {
    setManual(ponto)
    fechar()
  }
  // A escolha fica aberta enquanto o GPS tenta, para quem já preencheu o formulário não perdê-lo.
  const tentarGps = () => {
    setAberta(true)
    void gps.atualizar().then((nova) => {
      if (!nova || !dentroDeBirigui(setoresAtuais.current, nova)) return
      setManual(null)
      setAberta(false)
    })
  }

  return {
    local,
    motivo,
    erro: gps.erro,
    buscando: gps.buscando,
    atualizar: gps.atualizar,
    tentarGps,
    confirmar,
    corrigir: () => setAberta(true),
    voltar: fechar,
  }
}
