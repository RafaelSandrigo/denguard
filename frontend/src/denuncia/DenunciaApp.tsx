import { type FormEvent, useState } from 'react'
import { enviarDenuncia } from '../api/denunciaApi'
import type { HttpClient } from '../api/httpClient'
import { CampoFoto } from '../agente/CampoFoto'
import type { Localizador, Posicao } from '../agente/localizador'
import { mensagemParaUsuario } from '../agente/mensagemErro'
import { useLocalizacao } from '../agente/useLocalizacao'
import { Logo } from '../marca/Logo'
// Mesmo visual da tela do agente (cartões, botões grandes, foto); aqui só o que é da denúncia.
import '../agente/agente.css'
import './denuncia.css'
import {
  type Denuncia,
  DENUNCIA_VAZIA,
  MAX_DESCRICAO,
  montarFormDenuncia,
  validarDenuncia,
} from './denuncia'

type DenunciaAppProps = { http: HttpClient; localizador: Localizador }
type Envio = { enviada: boolean; erro: string | null; enviando: boolean }

/**
 * Tela do morador (/denuncia): avisa a vigilância de um possível criadouro com a localização do
 * celular, uma descrição curta e uma foto opcional. Não pede nenhum dado pessoal.
 *
 * Exemplo: `<DenunciaApp http={new FetchHttpClient()} localizador={new LocalizadorNavegador()} />`
 */
export function DenunciaApp({ http, localizador }: DenunciaAppProps) {
  const local = useLocalizacao(localizador)
  const [envio, setEnvio] = useState<Envio>({ enviada: false, erro: null, enviando: false })

  const registrar = (denuncia: Denuncia) => {
    if (!local.posicao) return
    setEnvio({ enviada: false, erro: null, enviando: true })
    enviarDenuncia(http, montarFormDenuncia(denuncia, local.posicao))
      .then(() => setEnvio({ enviada: true, erro: null, enviando: false }))
      .catch((motivo: unknown) =>
        setEnvio({ enviada: false, erro: mensagemParaUsuario(motivo), enviando: false }),
      )
  }

  return (
    <main className="agente">
      <header className="agente__topo">
        <strong>
          <Logo tamanho={24} />
          Denguard
        </strong>{' '}
        <span>Denúncia de foco · Birigui</span>
      </header>
      <Apresentacao />
      <CartaoLocal {...local} />
      {envio.erro && (
        <p className="aviso aviso--erro" role="alert">
          {envio.erro}
        </p>
      )}
      {envio.enviada ? (
        <Agradecimento aoNova={() => setEnvio({ enviada: false, erro: null, enviando: false })} />
      ) : (
        local.posicao && <FormDenuncia enviando={envio.enviando} aoEnviar={registrar} />
      )}
    </main>
  )
}

function Apresentacao() {
  return (
    <section className="cartao">
      <p className="cartao__destaque">Viu água parada?</p>
      <p>
        Pneu, vaso, piscina sem cuidado, terreno com lixo: conte para a vigilância de Birigui. A
        equipe inclui o local nas próximas visitas.
      </p>
      <p className="cartao__rotulo">
        A denúncia é anônima: não pedimos nome, telefone nem documento.
      </p>
    </section>
  )
}

type CartaoLocalProps = {
  posicao: Posicao | null
  erro: string | null
  buscando: boolean
  atualizar: () => void
}

function CartaoLocal({ posicao, erro, buscando, atualizar }: CartaoLocalProps) {
  return (
    <section className="cartao" aria-live="polite">
      {buscando && <p>Buscando sua localização…</p>}
      {erro && <p className="aviso aviso--erro">{erro}</p>}
      {posicao && !buscando && (
        <p>
          📍 Local encontrado{' '}
          <span className="cartao__rotulo">(precisão de {Math.round(posicao.precisao_m)} m)</span>
        </p>
      )}
      <button type="button" className="botao-secundario" onClick={atualizar} disabled={buscando}>
        Atualizar localização
      </button>
    </section>
  )
}

type FormDenunciaProps = { enviando: boolean; aoEnviar: (denuncia: Denuncia) => void }

function FormDenuncia({ enviando, aoEnviar }: FormDenunciaProps) {
  const [denuncia, setDenuncia] = useState<Denuncia>(DENUNCIA_VAZIA)
  const [faltas, setFaltas] = useState<string[]>([])
  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    const problemas = validarDenuncia(denuncia)
    setFaltas(problemas)
    if (problemas.length === 0) aoEnviar(denuncia)
  }
  return (
    <form className="form-visita" onSubmit={enviar} noValidate>
      <CampoDescricao
        valor={denuncia.descricao}
        aoMudar={(descricao) => setDenuncia((atual) => ({ ...atual, descricao }))}
      />
      <CampoFoto
        foto={denuncia.foto}
        rotulo="Tirar foto do local (opcional)"
        aoEscolher={(foto) => setDenuncia((atual) => ({ ...atual, foto }))}
      />
      {faltas.length > 0 && (
        <ul className="form-visita__faltas" role="alert">
          {faltas.map((falta) => (
            <li key={falta}>{falta}</li>
          ))}
        </ul>
      )}
      <button type="submit" className="botao-principal" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar denúncia'}
      </button>
    </form>
  )
}

function CampoDescricao({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) {
  return (
    <label className="campo-texto">
      O que você viu?
      <textarea
        className="campo-descricao"
        rows={4}
        maxLength={MAX_DESCRICAO}
        placeholder="Ex.: piscina com água verde no terreno ao lado do nº 120"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
      <small className="campo-descricao__contador">
        {valor.length}/{MAX_DESCRICAO} · não escreva nomes nem telefones
      </small>
    </label>
  )
}

function Agradecimento({ aoNova }: { aoNova: () => void }) {
  return (
    <section className="cartao cartao--sucesso" role="status">
      <p className="cartao__rotulo">Denúncia enviada ✓</p>
      <p className="cartao__destaque">Obrigado! A vigilância vai incluir este local nas visitas.</p>
      <button type="button" className="botao-principal" onClick={aoNova}>
        Enviar outra denúncia
      </button>
    </section>
  )
}
