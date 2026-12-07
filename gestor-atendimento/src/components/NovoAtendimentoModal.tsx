import { forwardRef, useCallback, useEffect, useImperativeHandle, useState, type FormEvent } from 'react'
import { localDateTime } from '../lib/format'
import type { Atendimento } from '../types'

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

export type NovoAtendimentoModalRef = {
  open: () => void
}

type NovoAtendimentoModalProps = {
  onAddAtendimento: (atendimento: Atendimento) => void
}

const motivos = [
  'Dúvida',
  'Venda',
  'Troca ou devolução',
  'Cancelamento',
  'Reclamação',
  'Outro',
  'teste',
]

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

const NovoAtendimentoModal = forwardRef<NovoAtendimentoModalRef, NovoAtendimentoModalProps>(
  function NovoAtendimentoModal({ onAddAtendimento }, ref) {
  const [isOpen, setIsOpen] = useState(false)
  const [form, setForm] = useState<FormularioAtendimento>(novoFormulario)
  const [erro, setErro] = useState('')

  const open = useCallback(() => {
    setErro('')
    setForm((atual) => ({ ...atual, ...localDateTime() }))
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
  }

  function salvarAtendimento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const valor = form.venda === 'sim' ? Number(form.valor.replace(',', '.')) : 0

    if (form.venda === 'sim' && (!Number.isFinite(valor) || valor < 0)) {
      setErro('Informe um valor de venda válido.')
      return
    }

    onAddAtendimento({
      id: Date.now(),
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
    close()
    setForm(novoFormulario())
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
            <p className="eyebrow">NOVO REGISTRO</p>
            <h2 id="modal-title">Novo atendimento</h2>
            <p>Preencha os dados do contato realizado.</p>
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
                onChange={(event) => atualizarCampo('telefone', event.target.value)}
                placeholder="(00) 00000-0000"
                type="tel"
                value={form.telefone}
              />
            </label>
            <label className="form-field">
              <span>Número da filial</span>
              <input
                inputMode="numeric"
                onChange={(event) => atualizarCampo('filial', event.target.value)}
                placeholder="Ex.: 01"
                value={form.filial}
              />
            </label>
          </div>

          <div className="form-section-title">Detalhes do atendimento</div>
          <div className="form-grid form-grid-three">
            <label className="form-field">
              <span>Data <b>*</b></span>
              <input
                onChange={(event) => atualizarCampo('data', event.target.value)}
                required
                type="date"
                value={form.data}
              />
            </label>
            <label className="form-field">
              <span>Horário <b>*</b></span>
              <input
                onChange={(event) => atualizarCampo('horario', event.target.value)}
                required
                type="time"
                value={form.horario}
              />
            </label>
            <label className="form-field">
              <span>Motivo do contato <b>*</b></span>
              <select
                onChange={(event) => atualizarCampo('motivo', event.target.value)}
                required
                value={form.motivo}
              >
                <option disabled value="">Selecione</option>
                {motivos.map((motivo) => <option key={motivo}>{motivo}</option>)}
              </select>
            </label>
            <label className="form-field">
              <span>Quem atendeu <b>*</b></span>
              <input
                onChange={(event) => atualizarCampo('atendente', event.target.value)}
                placeholder="Nome do atendente"
                required
                value={form.atendente}
              />
            </label>
            <label className="form-field">
              <span>Houve venda? <b>*</b></span>
              <select
                onChange={(event) => atualizarCampo('venda', event.target.value)}
                value={form.venda}
              >
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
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
            <button className="primary-button" type="submit">
              Salvar atendimento
            </button>
          </div>
        </form>
      </section>
    </div>
  )
  },
)

export default NovoAtendimentoModal
