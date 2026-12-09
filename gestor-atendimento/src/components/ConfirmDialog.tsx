import { useEffect, useRef, useState } from 'react'

type ConfirmDialogProps = {
  cliente: string | null
  onCancel: () => void
  onConfirm: () => Promise<string | null>
}

export default function ConfirmDialog({ cliente, onCancel, onConfirm }: ConfirmDialogProps) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState('')
  const cancelarRef = useRef<HTMLButtonElement>(null)
  const excluirRef = useRef<HTMLButtonElement>(null)
  const isOpen = cliente !== null

  useEffect(() => {
    if (isOpen) cancelarRef.current?.focus()
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape' && !excluindo) {
        setErro('')
        onCancel()
        return
      }

      if (event.key === 'Tab') {
        const firstButton = cancelarRef.current
        const lastButton = excluirRef.current
        if (!firstButton || !lastButton) return

        if (event.shiftKey && document.activeElement === firstButton) {
          event.preventDefault()
          lastButton.focus()
        } else if (!event.shiftKey && document.activeElement === lastButton) {
          event.preventDefault()
          firstButton.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, excluindo, onCancel])

  function cancelar() {
    if (excluindo) return
    setErro('')
    onCancel()
  }

  async function confirmarExclusao() {
    setErro('')
    setExcluindo(true)
    try {
      const mensagem = await onConfirm()
      if (mensagem) setErro(mensagem)
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Não foi possível excluir o atendimento.')
    } finally {
      setExcluindo(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancelar()
      }}
    >
      <section
        aria-labelledby="confirm-dialog-title"
        aria-modal="true"
        className="modal-card confirm-dialog-card"
        role="dialog"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">CONFIRMAÇÃO</p>
            <h2 id="confirm-dialog-title">Excluir atendimento</h2>
            <p>Deseja excluir o atendimento de {cliente}? Esta ação não pode ser desfeita.</p>
          </div>
        </div>
        {erro && <p className="form-error" role="alert">{erro}</p>}
        <div className="modal-actions">
          <button
            className="secondary-button"
            disabled={excluindo}
            onClick={cancelar}
            ref={cancelarRef}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="primary-button confirm-delete-button"
            disabled={excluindo}
            onClick={() => void confirmarExclusao()}
            ref={excluirRef}
            type="button"
          >
            {excluindo ? 'Excluindo…' : 'Excluir'}
          </button>
        </div>
      </section>
    </div>
  )
}
