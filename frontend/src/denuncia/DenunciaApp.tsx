import { type FormEvent, useState } from 'react'
import { enviarDenuncia } from '../api/denunciaApi'
import type { HttpClient } from '../api/httpClient'
import { CampoFoto } from '../agente/CampoFoto'
import type { Localizador, Posicao } from '../agente/localizador'
import { mensagemParaUsuario } from '../agente/mensagemErro'
import { SeloOk } from '../agente/SeloOk'
import { useLocalizacao } from '../agente/useLocalizacao'
import { Logo } from '../marca/Logo'
import { CampoArmadilha } from './CampoArmadilha'
// Mesmo visual da tela do agente (cartões, botões grandes, foto); aqui só o que é da denúncia.
import '../agente/agente.css'
import './denuncia.css'
import {
  type Denuncia,
  DENUNCIA_VAZIA,
  MAX_DESCRICAO,
  montarFormDenuncia,
  textoAgradecimento,
  validarDenuncia,
} from './denuncia'
import { MiniMapa } from './MiniMapa'

type DenunciaAppProps = { http: HttpClient; localizador: Localizador }
// protocolo: o id que a API devolve; preenchido quer dizer que a denúncia foi enviada.
// duplicada: a API já tinha uma denúncia pendente perto do ponto e devolveu o protocolo dela.
type Envio = {
  protocolo: number | null
  duplicada: boolean
  erro: string | null
  enviando: boolean
}

const SEM_ENVIO: Envio = { protocolo: null, duplicada: false, erro: null, enviando: false }

/**
 * Tela do morador (/denuncia): avisa a vigilância de um possível criadouro com a localização do
 * celular, uma descrição curta e uma foto opcional. Não pede nenhum dado pessoal.
 *
 * Exemplo: `<DenunciaApp http={new FetchHttpClient()} localizador={new LocalizadorNavegador()} />`
 */
export function DenunciaApp({ http, localizador }: DenunciaAppProps) {
  const local = useLocalizacao(localizador)
  const [envio, setEnvio] = useState<Envio>(SEM_ENVIO)

  const registrar = (denuncia: Denuncia) => {
    if (!local.posicao) return
    setEnvio({ ...SEM_ENVIO, enviando: true })
    enviarDenuncia(http, montarFormDenuncia(denuncia, local.posicao))
      .then(({ id, duplicada }) => setEnvio({ ...SEM_ENVIO, protocolo: id, duplicada }))
      .catch((motivo: unknown) => setEnvio({ ...SEM_ENVIO, erro: mensagemParaUsuario(motivo) }))
  }

  return (
    <main className="campo">
      <header className="campo__topo">
        <div className="campo__marca">
          <Logo tamanho={32} />
          <strong>Denguard</strong>
          <span>· Birigui (SP)</span>
        </div>
      </header>
      <div className="campo__corpo">
        {envio.protocolo !== null ? (
          <Agradecimento
            protocolo={envio.protocolo}
            duplicada={envio.duplicada}
            aoNova={() => setEnvio(SEM_ENVIO)}
          />
        ) : (
          <>
            <Apresentacao />
            <CartaoLocal {...local} />
            {envio.erro && (
              <p className="aviso aviso--erro" role="alert">
                {envio.erro}
              </p>
            )}
            {local.posicao && <FormDenuncia enviando={envio.enviando} aoEnviar={registrar} />}
          </>
        )}
      </div>
    </main>
  )
}

function Apresentacao() {
  return (
    <section className="apresentacao">
      <h1>Viu água parada?</h1>
      <p>
        Pneu, vaso, piscina sem cuidado, terreno com lixo: conte para a vigilância de Birigui. A
        equipe inclui o local nas próximas visitas.
      </p>
      <p className="campo-descricao__contador">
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
        <>
          <MiniMapa posicao={posicao} />
          <p className="local-encontrado">
            <strong>Local encontrado</strong>
            <span>precisão de {Math.round(posicao.precisao_m)} m</span>
          </p>
        </>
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
      <CampoArmadilha
        valor={denuncia.site}
        aoMudar={(site) => setDenuncia((atual) => ({ ...atual, site }))}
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

function Agradecimento({
  protocolo,
  duplicada,
  aoNova,
}: {
  protocolo: number
  duplicada: boolean
  aoNova: () => void
}) {
  return (
    <>
      <section className="cartao cartao--sucesso" role="status">
        <SeloOk />
        <h2>Denúncia enviada ✓</h2>
        <p>{textoAgradecimento(duplicada)}</p>
        <p className="protocolo">Protocolo {protocolo}</p>
      </section>
      <button type="button" className="botao-contorno" onClick={aoNova}>
        Enviar outra denúncia
      </button>
    </>
  )
}
