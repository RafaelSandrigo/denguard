import { type FormEvent, useState } from 'react'
import { enviarDenuncia } from '../api/denunciaApi'
import type { HttpClient } from '../api/httpClient'
import { fetchSetores } from '../api/painelApi'
import { CampoFoto } from '../agente/CampoFoto'
import type { Localizador } from '../agente/localizador'
import { mensagemParaUsuario } from '../agente/mensagemErro'
import { SeloOk } from '../agente/SeloOk'
import { AvisoLocalManual } from '../local/AvisoLocalManual'
import { BotaoMarcarAgora } from '../local/BotaoMarcarAgora'
import { EscolhaLocal } from '../local/EscolhaLocal'
import type { Local } from '../local/resolverLocal'
import { useLocalDoUsuario } from '../local/useLocalDoUsuario'
import { Logo } from '../marca/Logo'
import { useRecurso } from '../painel/useRecurso'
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
 * celular (ou o ponto marcado no mapa), uma descrição curta e uma foto opcional. Não pede nenhum
 * dado pessoal.
 *
 * Exemplo: `<DenunciaApp http={new FetchHttpClient()} localizador={new LocalizadorNavegador()} />`
 */
export function DenunciaApp({ http, localizador }: DenunciaAppProps) {
  const setores = useRecurso(fetchSetores, http)
  const onde = useLocalDoUsuario(localizador, setores.dados)
  const { local, motivo } = onde
  const [envio, setEnvio] = useState<Envio>(SEM_ENVIO)

  const registrar = (denuncia: Denuncia) => {
    if (!local) return
    setEnvio({ ...SEM_ENVIO, enviando: true })
    enviarDenuncia(http, montarFormDenuncia(denuncia, local))
      .then(({ id, duplicada }) => setEnvio({ ...SEM_ENVIO, protocolo: id, duplicada }))
      .catch((motivo: unknown) => setEnvio({ ...SEM_ENVIO, erro: mensagemParaUsuario(motivo) }))
  }

  const tela = (
    // Escondida, não desmontada, enquanto se marca o local: o texto e a foto ficam.
    <main className="campo" hidden={motivo !== null}>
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
            <CartaoLocal
              local={local}
              erro={onde.erro}
              buscando={onde.buscando}
              aoAtualizar={onde.atualizar}
              aoAlterar={onde.corrigir}
            />
            {envio.erro && (
              <p className="aviso aviso--erro" role="alert">
                {envio.erro}
              </p>
            )}
            {local && <FormDenuncia enviando={envio.enviando} aoEnviar={registrar} />}
          </>
        )}
      </div>
    </main>
  )

  return (
    <>
      {tela}
      {motivo && (
        <EscolhaLocal
          contexto="Denúncia"
          motivo={motivo}
          erro={onde.erro}
          inicial={local}
          setores={setores.dados}
          tentandoGps={onde.buscando}
          aoConfirmar={onde.confirmar}
          aoTentarGps={onde.tentarGps}
          aoVoltar={local ? onde.voltar : undefined}
        />
      )}
    </>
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
  local: Local | null
  erro: string | null
  buscando: boolean
  aoAtualizar: () => void
  aoAlterar: () => void
}

function CartaoLocal({ local, erro, buscando, aoAtualizar, aoAlterar }: CartaoLocalProps) {
  if (local && local.precisao_m === null) {
    return (
      <section className="cartao" aria-live="polite">
        <MiniMapa posicao={local} />
        <AvisoLocalManual aoAlterar={aoAlterar} />
      </section>
    )
  }
  return (
    <section className="cartao" aria-live="polite">
      {buscando && <p>Buscando sua localização…</p>}
      {buscando && <BotaoMarcarAgora aoMarcar={aoAlterar} />}
      {erro && <p className="aviso aviso--erro">{erro}</p>}
      {local?.precisao_m != null && !buscando && (
        <>
          <MiniMapa posicao={local} />
          <p className="local-encontrado">
            <strong>Local encontrado</strong>
            <span>precisão de {Math.round(local.precisao_m)} m</span>
          </p>
        </>
      )}
      <button type="button" className="botao-secundario" onClick={aoAtualizar} disabled={buscando}>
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
