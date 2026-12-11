import { createPortal } from 'react-dom'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

type DatePickerProps = {
  value: string
  onChange: (value: string) => void
  label: string
  min?: string
  max?: string
  invalid?: boolean
  required?: boolean
  id?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

type PopupPosition = CSSProperties & {
  left: number
  width: number
}

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function toIsoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function sameMonth(first: Date, second: Date) {
  return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth()
}

export default function DatePicker({
  value,
  onChange,
  label,
  min,
  max,
  invalid = false,
  required = false,
  id,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(parseDate(value) ?? new Date()))
  const [activeDate, setActiveDate] = useState(value || toIsoDate(new Date()))
  const [position, setPosition] = useState<PopupPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const popupId = useId()

  useEffect(() => {
    if (!isOpen) return

    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return

      const popupHeight = Math.min(340, window.innerHeight - 16)
      const spaceBelow = window.innerHeight - rect.bottom
      const openAbove = spaceBelow < popupHeight && rect.top > spaceBelow
      const width = 280

      setPosition({
        position: 'fixed',
        left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
        width,
        top: openAbove ? 'auto' : rect.bottom + 4,
        bottom: openAbove ? window.innerHeight - rect.top + 4 : 'auto',
        maxHeight: popupHeight,
      })
    }

    function closeOnOutsidePointer(event: PointerEvent) {
      const target = event.target
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !popupRef.current?.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setIsOpen(false)
      triggerRef.current?.focus()
    }

    function closeOnOutsideFocus(event: FocusEvent) {
      const target = event.target
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !popupRef.current?.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    updatePosition()
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('focusin', closeOnOutsideFocus)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      document.removeEventListener('keydown', closeOnEscape)
      document.removeEventListener('focusin', closeOnOutsideFocus)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !activeDate) return

    const frame = window.requestAnimationFrame(() => {
      popupRef.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${activeDate}"]`)
        ?.focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeDate, isOpen, visibleMonth])

  function openCalendar() {
    const initialDate = parseDate(value) ?? new Date()
    setActiveDate(toIsoDate(initialDate))
    setVisibleMonth(startOfMonth(initialDate))
    setIsOpen(true)
  }

  function selectDate(date: Date) {
    const selected = toIsoDate(date)
    onChange(selected)
    setActiveDate(selected)
    setVisibleMonth(startOfMonth(date))
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  function isDateDisabled(date: Date) {
    const dateValue = toIsoDate(date)
    return Boolean((min && dateValue < min) || (max && dateValue > max))
  }

  function moveMonth(amount: number) {
    const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + amount, 1)
    const active = parseDate(activeDate) ?? nextMonth
    const day = Math.min(active.getDate(), new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth() + 1,
      0,
    ).getDate())
    const nextActive = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day)

    setVisibleMonth(nextMonth)
    setActiveDate(toIsoDate(nextActive))
  }

  function canNavigateToMonth(amount: number) {
    const nextMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + amount, 1)
    const nextMonthEnd = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0)
    return !(
      (min && toIsoDate(nextMonthEnd) < min) ||
      (max && toIsoDate(nextMonth) > max)
    )
  }

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    let nextDate: Date

    switch (event.key) {
      case 'ArrowLeft':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1)
        break
      case 'ArrowRight':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
        break
      case 'ArrowUp':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7)
        break
      case 'ArrowDown':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7)
        break
      case 'Home':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay())
        break
      case 'End':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 6 - date.getDay())
        break
      case 'PageUp':
        nextDate = new Date(date.getFullYear(), date.getMonth() - 1, date.getDate())
        break
      case 'PageDown':
        nextDate = new Date(date.getFullYear(), date.getMonth() + 1, date.getDate())
        break
      default:
        return
    }

    event.preventDefault()
    if (isDateDisabled(nextDate)) return

    setActiveDate(toIsoDate(nextDate))
    if (!sameMonth(nextDate, visibleMonth)) setVisibleMonth(startOfMonth(nextDate))
  }

  const monthLabel = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(visibleMonth)
  const firstWeekday = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth(),
    1,
  ).getDay()
  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0,
  ).getDate()
  const today = toIsoDate(new Date())
  const selectedDate = parseDate(value)
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - firstWeekday + 1
    return day > 0 && day <= daysInMonth ? day : null
  })

  return (
    <div className="date-picker">
      <button
        aria-controls={popupId}
        aria-describedby={ariaDescribedBy}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-invalid={invalid || undefined}
        aria-labelledby={ariaLabelledBy}
        aria-label={ariaLabelledBy ? undefined : value
          ? `${label}: ${new Intl.DateTimeFormat('pt-BR').format(
            parseDate(value) ?? new Date(),
          )}`
          : `Selecionar ${label.toLocaleLowerCase('pt-BR')}`}
        aria-required={required || undefined}
        className="date-picker-trigger"
        id={id}
        onClick={() => {
          if (isOpen) {
            setIsOpen(false)
          } else {
            openCalendar()
          }
        }}
        ref={triggerRef}
        type="button"
      >
        <span className={value ? '' : 'date-picker-placeholder'}>
          {selectedDate ? new Intl.DateTimeFormat('pt-BR').format(selectedDate) : 'dd/mm/aaaa'}
        </span>
        <svg aria-hidden="true" className="date-picker-icon" viewBox="0 0 16 16" fill="none">
          <rect x="2.25" y="3.5" width="11.5" height="10.25" rx="1.5" stroke="currentColor" />
          <path d="M5 2v3M11 2v3M2.5 6.5h11" stroke="currentColor" strokeLinecap="round" />
        </svg>
      </button>
      {isOpen && position && createPortal(
        <div
          aria-label={`Calendário: ${label}`}
          className="date-picker-popover"
          id={popupId}
          ref={popupRef}
          role="dialog"
          style={position}
        >
          <div className="date-picker-header">
            <button
              aria-label="Mês anterior"
              className="date-picker-nav"
              disabled={!canNavigateToMonth(-1)}
              onClick={() => moveMonth(-1)}
              type="button"
            >
              ‹
            </button>
            <h2>{monthLabel}</h2>
            <button
              aria-label="Próximo mês"
              className="date-picker-nav"
              disabled={!canNavigateToMonth(1)}
              onClick={() => moveMonth(1)}
              type="button"
            >
              ›
            </button>
          </div>
          <div
            aria-label={monthLabel}
            className="date-picker-grid"
            role="grid"
          >
            <div className="date-picker-week" role="row">
              {weekDays.map((day, index) => (
                <span aria-label={day} key={`${day}-${index}`} role="columnheader">{day}</span>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, weekIndex) => (
              <div className="date-picker-week" key={weekIndex} role="row">
                {cells.slice(weekIndex * 7, weekIndex * 7 + 7).map((day, dayIndex) => {
                  if (day === null) {
                    return <span aria-hidden="true" className="date-picker-blank" key={dayIndex} />
                  }

                  const date = new Date(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth(),
                    day,
                  )
                  const dateValue = toIsoDate(date)
                  const isSelected = dateValue === value
                  const isActive = dateValue === activeDate

                  return (
                    <div
                      aria-selected={isSelected}
                      className="date-picker-cell"
                      key={dateValue}
                      role="gridcell"
                    >
                      <button
                        aria-current={dateValue === today ? 'date' : undefined}
                        aria-label={new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(date)}
                        aria-pressed={isSelected}
                        className={[
                          'date-picker-day',
                          isSelected ? 'date-picker-day-selected' : '',
                          dateValue === today ? 'date-picker-day-today' : '',
                        ].filter(Boolean).join(' ')}
                        data-date={dateValue}
                        disabled={isDateDisabled(date)}
                        onClick={() => selectDate(date)}
                        onKeyDown={(event) => handleDayKeyDown(event, date)}
                        tabIndex={isActive ? 0 : -1}
                        type="button"
                      >
                        {day}
                      </button>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
