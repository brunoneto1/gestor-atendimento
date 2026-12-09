import { createPortal } from 'react-dom'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'

export type ComboboxOption = {
  value: string
  label: string
}

type ComboboxProps = {
  value: string
  onChange: (value: string) => void
  options: ComboboxOption[]
  placeholder?: string
  invalid?: boolean
  disabled?: boolean
  id?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  allowCustom?: boolean
  emptyText?: string
  required?: boolean
}

type ListboxPosition = CSSProperties & {
  left: number
  width: number
  maxHeight: number
}

function normalizeText(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
}

export default function Combobox({
  value,
  onChange,
  options,
  placeholder,
  invalid = false,
  disabled = false,
  id,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  allowCustom = false,
  emptyText = 'Nenhuma opção encontrada',
  required = false,
}: ComboboxProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const [position, setPosition] = useState<ListboxPosition | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listboxRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined
  const displayedValue = isTyping ? query : selectedOption?.label ?? value
  const normalizedQuery = normalizeText(query)
  const visibleOptions = isTyping && normalizedQuery
    ? options.filter((option) => normalizeText(option.label).includes(normalizedQuery))
    : options

  useEffect(() => {
    if (!isOpen) return

    function updatePosition() {
      const rect = inputRef.current?.getBoundingClientRect()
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
        !inputRef.current?.contains(target) &&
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
    const option = visibleOptions[index]
    if (!option) return

    onChange(option.value)
    setQuery('')
    setIsTyping(false)
    setIsOpen(false)
    inputRef.current?.focus()
  }

  function handleInputChange(nextQuery: string) {
    setQuery(nextQuery)
    setIsTyping(true)
    setIsOpen(true)

    const matches = options.filter((option) =>
      normalizeText(option.label).includes(normalizeText(nextQuery)),
    )
    setActiveIndex(matches.length > 0 ? 0 : -1)

    if (allowCustom) {
      const matchingOption = options.find(
        (option) => option.label.toLocaleLowerCase() === nextQuery.toLocaleLowerCase(),
      )
      onChange(matchingOption?.value ?? nextQuery)
    }
  }

  function handleBlur() {
    setIsOpen(false)
    if (!isTyping) return

    if (allowCustom) {
      const matchingOption = options.find(
        (option) => option.label.toLocaleLowerCase() === query.toLocaleLowerCase(),
      )
      if (matchingOption) onChange(matchingOption.value)
      else onChange(query)
      setIsTyping(false)
      setQuery('')
      return
    }

    const exactMatch = options.find((option) => option.label === query)
    if (exactMatch) onChange(exactMatch.value)
    setIsTyping(false)
    setQuery('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      setIsOpen(false)
      if (!allowCustom) {
        setIsTyping(false)
        setQuery('')
      }
      return
    }

    if (event.key === 'Tab') {
      setIsOpen(false)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (visibleOptions.length === 0) {
        setIsOpen(true)
        return
      }

      if (!isOpen) {
        const visibleSelectedIndex = visibleOptions.findIndex((option) => option.value === value)
        openAt(
          visibleSelectedIndex >= 0
            ? visibleSelectedIndex
            : event.key === 'ArrowDown'
              ? 0
              : visibleOptions.length - 1,
        )
        return
      }

      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((current) =>
        Math.min(visibleOptions.length - 1, Math.max(0, current + direction)),
      )
      return
    }

    if (event.key === 'Home' || event.key === 'End') {
      if (visibleOptions.length === 0) return
      event.preventDefault()
      openAt(event.key === 'Home' ? 0 : visibleOptions.length - 1)
      return
    }

    if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
      event.preventDefault()
      selectOption(activeIndex)
    }
  }

  return (
    <div className="combobox-container">
      <input
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
        }
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-describedby={ariaDescribedBy}
        aria-expanded={isOpen}
        aria-invalid={invalid || undefined}
        aria-labelledby={ariaLabelledBy}
        autoComplete="off"
        className="combobox-input"
        disabled={disabled}
        id={id}
        onBlur={handleBlur}
        onChange={(event) => handleInputChange(event.target.value)}
        onClick={() => setIsOpen(true)}
        onFocus={(event) => {
          setIsOpen(true)
          event.currentTarget.select()
          if (!isTyping) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        ref={inputRef}
        required={required}
        role="combobox"
        value={displayedValue}
      />
      <span aria-hidden="true" className="combobox-chevron">▾</span>
      {isOpen && position && createPortal(
        <div
          aria-labelledby={ariaLabelledBy}
          className="combobox-listbox"
          id={listboxId}
          ref={listboxRef}
          role="listbox"
          style={position}
        >
          {visibleOptions.length > 0 ? visibleOptions.map((option, index) => (
            <div
              aria-selected={option.value === value}
              className={[
                'combobox-option',
                option.value === value ? 'combobox-option-selected' : '',
                index === activeIndex ? 'combobox-option-active' : '',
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
          )) : (
            <div className="combobox-empty" role="presentation">{emptyText}</div>
          )}
        </div>,
        document.body,
      )}
    </div>
  )
}
