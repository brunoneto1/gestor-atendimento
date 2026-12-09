import { createPortal } from 'react-dom'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

export type SelectOption = {
  value: string
  label: string
}

type SelectProps = {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  invalid?: boolean
  disabled?: boolean
  id?: string
  'aria-describedby'?: string
  'aria-labelledby'?: string
}

type ListboxPosition = CSSProperties & {
  left: number
  width: number
  maxHeight: number
}

export default function Select({
  value,
  onChange,
  options,
  placeholder = 'Selecione',
  invalid = false,
  disabled = false,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-labelledby': ariaLabelledBy,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [position, setPosition] = useState<ListboxPosition | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listboxRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()
  const selectedIndex = options.findIndex((option) => option.value === value)

  useEffect(() => {
    if (!isOpen) return

    function updatePosition() {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (!rect) return

      const spaceBelow = window.innerHeight - rect.bottom - 8
      const spaceAbove = rect.top - 8
      const openAbove = spaceBelow < 180 && spaceAbove > spaceBelow
      const availableSpace = Math.max(80, Math.min(240, openAbove ? spaceAbove : spaceBelow))

      setPosition({
        position: 'fixed',
        left: rect.left,
        width: rect.width,
        top: openAbove ? 'auto' : rect.bottom + 4,
        bottom: openAbove ? window.innerHeight - rect.top + 4 : 'auto',
        maxHeight: availableSpace,
      })
    }

    function closeOnOutsidePointer(event: PointerEvent) {
      const target = event.target
      if (
        target instanceof Node &&
        !buttonRef.current?.contains(target) &&
        !listboxRef.current?.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    updatePosition()
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      listboxRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex, isOpen])

  function openAt(index: number) {
    setActiveIndex(index)
    setIsOpen(true)
  }

  function selectOption(index: number) {
    const option = options[index]
    if (!option) return

    onChange(option.value)
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      setIsOpen(false)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (options.length === 0) return

      if (!isOpen) {
        openAt(selectedIndex >= 0 ? selectedIndex : event.key === 'ArrowDown' ? 0 : options.length - 1)
        return
      }

      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) => Math.min(options.length - 1, Math.max(0, current + direction)))
      return
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      if (options.length === 0) return
      openAt(event.key === 'Home' ? 0 : options.length - 1)
      return
    }

    if (event.key === 'Enter' && isOpen) {
      event.preventDefault()
      selectOption(activeIndex)
    }
  }

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined

  return (
    <>
      <button
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
        }
        aria-controls={listboxId}
        aria-describedby={ariaDescribedBy}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={invalid || undefined}
        aria-labelledby={ariaLabelledBy}
        className={`custom-select${invalid ? ' custom-select-invalid' : ''}`}
        disabled={disabled}
        id={id}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false)
          } else {
            openAt(selectedIndex >= 0 ? selectedIndex : 0)
          }
        }}
        onKeyDown={handleKeyDown}
        ref={buttonRef}
        role="combobox"
        type="button"
      >
        <span className={selectedOption ? '' : 'custom-select-placeholder'}>
          {selectedOption?.label ?? placeholder}
        </span>
        <span aria-hidden="true" className="custom-select-chevron">▾</span>
      </button>
      {isOpen && position && createPortal(
        <div
          aria-labelledby={ariaLabelledBy}
          className="custom-select-listbox"
          id={listboxId}
          ref={listboxRef}
          role="listbox"
          style={position}
        >
          {options.map((option, index) => (
            <div
              aria-selected={index === selectedIndex}
              className={[
                'custom-select-option',
                index === selectedIndex ? 'custom-select-option-selected' : '',
                index === activeIndex ? 'custom-select-option-active' : '',
              ].filter(Boolean).join(' ')}
              id={`${listboxId}-option-${index}`}
              key={option.value}
              onClick={() => selectOption(index)}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActiveIndex(index)}
              role="option"
            >
              {option.label}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
