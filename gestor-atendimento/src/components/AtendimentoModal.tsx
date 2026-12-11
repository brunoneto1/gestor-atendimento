import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { localDateTime } from '../lib/format'
import type { Atendimento } from '../types'
import { useAtendimentos } from '../context/AtendimentosContext'
import Combobox from './Combobox'
import DatePicker from './DatePicker'
import Select from './Select'

type FormularioAtendimento = {
  cliente: string
  telefone: string
  filial: string
  data: string
  horario: string
  motivo: string
  atendente: string
  venda: string
  valor: string
  pedido: string
  observacoes: string
}

type CamposInvalidos = Partial<Record<'filial' | 'data' | 'horario' | 'motivo', string>>

export type AtendimentoModalRef = {
  open: (atendimento?: Atendimento) => void
}

type AtendimentoModalProps = {
  onSave: (atendimento: Atendimento) => Promise<string | null>
}

const motivos = [
  'Dúvida',
  'Venda',
  'Troca ou devolução',
  'Cancelamento',
  'Reclamação',
  'Outro',
  'teste',
  'Orçamento',
  'Vaga de emprego',
  

]
const filiais = [
    'FILIAL - 01 (CENTRO CG I)',
    'FILIAL - 02 (HIPER)',
    'FILIAL - 03 (CATOLÉ)',
    'FILIAL - 04 (CENTRO CG II)',
    'FILIAL - 05 (CENTRO CG III)',
    'FILIAL - 06 (MANAIRA I)',
    'FILIAL - 08 (SAPÉ)',
    'FILIAL - 09 (GUARABIRA I)',
    'FILIAL - 10 (CRUZEIRO)',
    'FILIAL - 11 (CENTRO CG IIII)',
    'FILIAL - 12 (TORRE)',
    'FILIAL - 14 (SHOP MANGABEIRA)',
    'FILIAL - 15 (MALVINAS)',
    'FILIAL - 16 (CABO BRANCO)',
    'FILIAL - 17 (MANÁIRA III)',
    'FILIAL - 18 (SHOP CATOLÉ)',
    'FILIAL - 19 (MANAIRA III)',
    'FILIAL - 20 (TAMBAU)',
    'FILIAL - 21 (GUARABIRA II)',
    'FILIAL - 22 (MANGABEIRA I)',
    'FILIAL - 23 (BANCARIOS)',
    'FILIAL - 24 (MONTEIRO)',
    'FILIAL - 25 (SOLANEA)',
    'FILIAL - 26 (POSTO I)',
    'FILIAL - 27 (MAMANGUAPE I)',
    'FILIAL - 28 (LIBERADADE)',
    'FILIAL - 30 (EXPEDICIONARIOS)',
    'FILIAL - 31 (INTERMARES I)',
    'FILIAL - 32 (LAGOA CENTRO)',
    'FILIAL - 33 (VALENTINA)',
    'FILIAL - 34 (MANAIRA II)',
    'FILIAL - 36 (GEISEL I)',
    'FILIAL - 37 (CENTRO JP II)',
    'FILIAL - 39 (CENTRO JP I)',
    'FILIAL - 40 (TAMBIA)',
    'FILIAL - 41 (ESTADOS)',
    'FILIAL - 42 (INTERMARES II)',
    'FILIAL - 43 (SANTA RITA I)',
    'FILIAL - 44 (BESSA)',
    'FILIAL - 45 (GEISEL II)',
    'FILIAL - 46 (ITABAIANA)',
    'FILIAL - 47 (QUEIMADAS)',
    'FILIAL - 48 (CENTRO JP III)',
    'FILIAL - 49 (GUARABIRA III)',
    'FILIAL - 51 (CARUARU I)',
    'FILIAL - 52 (CARUARU II)',
    'FILIAL - 54 (NATAL)',
    'FILIAL - 55 (SANTA CRUZ)',
    'FILIAL - 56 (SANTA RITA II)',
    'FILIAL - 57 (JOSÉ PINHEIRO)',
    'FILIAL - 58 (CENTRO CG IIIII)',
    'FILIAL - 59 (POCINHOS)',
    'FILIAL - 60 (MAMANGUAPE II)',
    'FILIAL - 61 (JARDIN OCEANIA)',
    'FILIAL - 62 (MANGABEIRA II)',
    'FILIAL - 63 (ÁGUA FRIA)',
    'FILIAL - 64 (SHOP MANAIRA)',
    'FILIAL - 65 (MANAIRA IIII)',
    'FILIAL - 66 (AEROCLUBE)',
    'FILIAL - 67 (POSTO 2)',
    'FILIAL - 68 (SURUBIM)',
    'FILIAL - 69 (ESTADOS)',
    'FILIAL - 71 (TAMBAU II)',
    'FILIAL - 72 (ALTIPLANO)',
    'FILIAL - 73 (BANCARIOS II)',
    'FILIAL - 75 (GAMELEIRA)',
    'FILIAL - 76 (MIRAMAR)',
    'FILIAL - 77 (SANTO ANTAO)',
    'FILIAL - 78 (NATAL II)',
    'FILIAL - 79 (CARUARU III)',
    'FILIAL - 80 (NATAL III)',
    'FILIAL - 81 (MANAIRA IIIII)',
    'FILIAL - 83 (TORITAMA)',
    'FILIAL - 84 (SANTA CRUZ II)',
    'FILIAL - 997 (CENTRO)',
    'Pedpharma (app)',
    'Pedepharma (site)',
];


function novoFormulario(): FormularioAtendimento {
  return {
    cliente: '',
    telefone: '',
    filial: '',
    ...localDateTime(),
    motivo: '',
    atendente: '',
    venda: 'nao',
    valor: '',
    pedido: '',
    observacoes: '',
  }
}

function formatarHorario(valor: string) {
  const digitos = valor.replace(/\D/g, '').slice(0, 4)
  return digitos.length > 2 ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : digitos
}

function horarioValido(valor: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(valor)
}

function formatarTelefone(valor: string) {
  const digitos = valor.replace(/\D/g, '').slice(0, 10)
  if (!digitos) return ''
  if (digitos.length <= 2) return `(${digitos}`

  const ddd = digitos.slice(0, 2)
  const numero = digitos.slice(2)
  if (numero.length <= 4) return `(${ddd}) ${numero}`
  return `(${ddd}) ${numero.slice(0, 4)}-${numero.slice(4)}`
}

const AtendimentoModal = forwardRef<AtendimentoModalRef, AtendimentoModalProps>(
  function AtendimentoModal({ onSave }, ref) {
  const { atendimentos } = useAtendimentos()
  const [isOpen, setIsOpen] = useState(false)
  const [form, setForm] = useState<FormularioAtendimento>(novoFormulario)
  const [erro, setErro] = useState('')
  const [errosCampos, setErrosCampos] = useState<CamposInvalidos>({})
  const [editingId, setEditingId] = useState<number | null>(null)
  const [gravando, setGravando] = useState(false)
  const atendentes = useMemo(
    () => Array.from(
      new Map(
        atendimentos
          .map((atendimento) => atendimento.atendente.trim())
          .filter(Boolean)
          .map((atendente) => [atendente.toLocaleLowerCase('pt-BR'), atendente]),
      ).values(),
    ).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })),
    [atendimentos],
  )

  const open = useCallback((atendimento?: Atendimento) => {
    setErro('')
    setErrosCampos({})
    if (atendimento) {
      setEditingId(atendimento.id)
      setForm({
        cliente: atendimento.cliente,
        telefone: formatarTelefone(atendimento.telefone),
        filial: atendimento.filial,
        data: atendimento.data,
        horario: atendimento.horario,
        motivo: atendimento.motivo,
        atendente: atendimento.atendente,
        venda: atendimento.venda ? 'sim' : 'nao',
        valor: atendimento.venda ? String(atendimento.valor) : '',
        pedido: atendimento.pedido,
        observacoes: atendimento.observacoes,
      })
    } else {
      setEditingId(null)
      setForm((atual) => ({ ...atual, ...localDateTime() }))
    }
    setIsOpen(true)
  }, [])

  const close = useCallback(() => setIsOpen(false), [])

  useImperativeHandle(ref, () => ({ open }), [open])

  useEffect(() => {
    if (!isOpen) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, close])

  function atualizarCampo(campo: keyof FormularioAtendimento, valor: string) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    if (campo === 'filial' || campo === 'data' || campo === 'horario' || campo === 'motivo') {
      setErrosCampos((atuais) => {
        const atuaisSemErro = { ...atuais }
        delete atuaisSemErro[campo]
        return atuaisSemErro
      })
    }
  }

  async function salvarAtendimento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const novosErros: CamposInvalidos = {}
    if (!form.data) novosErros.data = 'Informe a data do atendimento.'
    if (!horarioValido(form.horario)) {
      novosErros.horario = 'Informe um horário válido entre 00:00 e 23:59.'
    }
    if (!form.motivo) novosErros.motivo = 'Selecione o motivo do contato.'
    setErrosCampos(novosErros)
    if (Object.keys(novosErros).length > 0) {
      setErro('Revise os campos destacados.')
      return
    }

    const valor = form.venda === 'sim' ? Number(form.valor.replace(',', '.')) : 0

    if (form.venda === 'sim' && (!Number.isFinite(valor) || valor < 0)) {
      setErro('Informe um valor de venda válido.')
      return
    }

    setErro('')
    setGravando(true)

    try {
      const erroAoSalvar = await onSave({
        id: editingId ?? Date.now(),
        cliente: form.cliente.trim(),
        telefone: form.telefone.trim(),
        filial: form.filial.trim(),
        data: form.data,
        horario: form.horario,
        motivo: form.motivo,
        atendente: form.atendente.trim(),
        venda: form.venda === 'sim',
        valor,
        pedido: form.pedido.trim(),
        observacoes: form.observacoes.trim(),
      })

      if (erroAoSalvar) {
        setErro(erroAoSalvar)
        return
      }

      close()
      setForm(novoFormulario())
      setEditingId(null)
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível salvar o atendimento.')
    } finally {
      setGravando(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="modal-card"
        role="dialog"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{editingId === null ? 'NOVO REGISTRO' : 'EDITAR REGISTRO'}</p>
            <h2 id="modal-title">
              {editingId === null ? 'Novo atendimento' : 'Editar atendimento'}
            </h2>
            <p>
              {editingId === null
                ? 'Preencha os dados do contato realizado.'
                : 'Atualize os dados do atendimento.'}
            </p>
          </div>
          <button
            aria-label="Fechar formulário"
            className="close-button"
            onClick={close}
            type="button"
          >
            ×
          </button>
        </div>

        <form className="attendance-form" onSubmit={salvarAtendimento}>
          <div className="form-section-title">Dados do cliente</div>
          <div className="form-grid form-grid-three">
            <label className="form-field">
              <span>Nome do cliente <b>*</b></span>
              <input
                autoFocus
                autoComplete="name"
                onChange={(event) => atualizarCampo('cliente', event.target.value)}
                placeholder="Ex.: Maria Silva"
                required
                value={form.cliente}
              />
            </label>
            <label className="form-field">
              <span>Telefone / WhatsApp</span>
              <input
                autoComplete="tel"
                inputMode="numeric"
                maxLength={14}
                onChange={(event) => atualizarCampo('telefone', formatarTelefone(event.target.value))}
                placeholder="(00) 0000-0000"
                type="tel"
                value={form.telefone}
              />
            </label>


            
            <label className="form-field">
              <span id="filial-label">Filiais <b></b></span>
              <Combobox
                aria-describedby={errosCampos.filial ? 'filial-error' : undefined}
                aria-labelledby="filial-label"
                invalid={Boolean(errosCampos.filial)}
                onChange={(valor) => atualizarCampo('filial', valor)}
                options={filiais.map((filial) => ({ value: filial, label: filial }))}
                placeholder="Selecione ou digite para buscar"
                value={form.filial}
              />
              {errosCampos.filial && (
                <p className="field-error" id="filial-error" role="alert">{errosCampos.filial}</p>
              )}
            </label>


            
          </div>

          <div className="form-section-title">Detalhes do atendimento</div>
          <div className="form-grid form-grid-three">
            <label className="form-field">
              <span id="data-label">Data <b>*</b></span>
              <DatePicker
                aria-describedby={errosCampos.data ? 'data-error' : undefined}
                aria-labelledby="data-label"
                id="data"
                invalid={Boolean(errosCampos.data)}
                label="data do atendimento"
                onChange={(valor) => atualizarCampo('data', valor)}
                required
                value={form.data}
              />
              {errosCampos.data && (
                <p className="field-error" id="data-error" role="alert">{errosCampos.data}</p>
              )}
            </label>
            <label className="form-field">
              <span>Horário <b>*</b></span>
              <input
                aria-invalid={Boolean(errosCampos.horario) || undefined}
                aria-describedby={errosCampos.horario ? 'horario-error' : undefined}
                inputMode="numeric"
                onBlur={() => {
                  if (!horarioValido(form.horario)) {
                    setErrosCampos((atuais) => ({
                      ...atuais,
                      horario: 'Informe um horário válido entre 00:00 e 23:59.',
                    }))
                  }
                }}
                onChange={(event) => {
                  const horario = formatarHorario(event.target.value)
                  atualizarCampo('horario', horario)
                  if (horario.length === 5 && !horarioValido(horario)) {
                    setErrosCampos((atuais) => ({
                      ...atuais,
                      horario: 'Informe um horário válido entre 00:00 e 23:59.',
                    }))
                  }
                }}
                placeholder="14:30"
                type="text"
                value={form.horario}
              />
              {errosCampos.horario && (
                <p className="field-error" id="horario-error" role="alert">{errosCampos.horario}</p>
              )}
            </label>


            <label className="form-field">
              <span id="motivo-label">Motivo do contato <b>*</b></span>
              <Combobox
                aria-describedby={errosCampos.motivo ? 'motivo-error' : undefined}
                aria-labelledby="motivo-label"
                invalid={Boolean(errosCampos.motivo)}
                onChange={(valor) => atualizarCampo('motivo', valor)}
                options={motivos.map((motivo) => ({ value: motivo, label: motivo }))}
                value={form.motivo}
                placeholder="Selecione ou digite para buscar"
              />
              {errosCampos.motivo && (
                <p className="field-error" id="motivo-error" role="alert">{errosCampos.motivo}</p>
              )}
            </label>
            <label className="form-field">
              <span id="atendente-label">Quem atendeu <b>*</b></span>
              <Combobox
                aria-labelledby="atendente-label"
                allowCustom
                onChange={(valor) => atualizarCampo('atendente', valor)}
                options={atendentes.map((atendente) => ({ value: atendente, label: atendente }))}
                placeholder="Nome do atendente"
                required
                value={form.atendente}
              />
            </label>
            <label className="form-field">
              <span id="venda-label">Houve venda? <b>*</b></span>
              <Select
                aria-labelledby="venda-label"
                onChange={(valor) => atualizarCampo('venda', valor)}
                options={[
                  { value: 'nao', label: 'Não' },
                  { value: 'sim', label: 'Sim' },
                ]}
                value={form.venda}
              />
            </label>
            {form.venda === 'sim' && (
              <label className="form-field">
                <span>Valor da venda (R$) <b>*</b></span>
                <input
                  inputMode="decimal"
                  min="0"
                  onChange={(event) => atualizarCampo('valor', event.target.value)}
                  placeholder="0,00"
                  required
                  type="number"
                  value={form.valor}
                  step="0.01"
                />
              </label>
            )}
            <label className="form-field">
              <span>Número do pedido</span>
              <input
                onChange={(event) => atualizarCampo('pedido', event.target.value)}
                placeholder="Ex.: #10245"
                value={form.pedido}
              />
            </label>
          </div>

          <label className="form-field">
            <span>Observações</span>
            <textarea
              onChange={(event) => atualizarCampo('observacoes', event.target.value)}
              placeholder="Adicione informações importantes sobre o atendimento..."
              rows={3}
              value={form.observacoes}
            />
          </label>

          {erro && <p className="form-error" role="alert">{erro}</p>}

          <div className="modal-actions">
            <button className="secondary-button" onClick={close} type="button">
              Cancelar
            </button>
            <button className="primary-button" type="submit" disabled={gravando}>
              {gravando
                ? 'Salvando…'
                : editingId === null
                  ? 'Salvar atendimento'
                  : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
  },
)

export default AtendimentoModal
