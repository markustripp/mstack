import { useId, useState } from "react"
import { DatePicker, DatePickerInput, type DatePickerValue } from "@ui-sdk/react/date-picker"
import { CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

type Props<T> = {
  label: string
  locale?: string
  required?: boolean
  disabled?: boolean
  min?: string
  max?: string
  value?: T | null
  defaultValue?: T | null
  onValueChange?: (value: T | null) => void
}

type Single = Props<string> & { name: string }
type Range = Props<[string, string]> & { startName: string; endName: string; endLabel?: string }

export function DateField(props: Single) {
  return <Picker {...props} />
}

export function DateRangeField(props: Range) {
  return <Picker {...props} />
}

// UI SDK handles typed input, validation and ISO form values. Nova renders the calendar.
function Picker(props: Single | Range) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [local, setLocal] = useState(props.defaultValue ?? null)
  const value = props.value === undefined ? local : props.value
  const { label, required, disabled, min, max, locale = navigator.language } = props
  const range = "startName" in props
  const mode = range ? "range" : "single"
  const names = range ? { startName: props.startName, endName: props.endName } : { name: props.name }

  function change(next: DatePickerValue) {
    if (props.value === undefined) setLocal(next)
    if (range) props.onValueChange?.(typeof next === "string" ? null : next)
    else props.onValueChange?.(typeof next === "string" ? next : null)
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <DatePicker
        {...names}
        mode={mode}
        value={value}
        onValueChange={change}
        required={required}
        disabled={disabled}
        min={min}
        max={max}
        locale={locale}
      >
        <InputGroup className="pr-0.5">
          <DatePickerInput id={id} render={<InputGroupInput />} />
          {range && (
            <>
              <span aria-hidden="true">–</span>
              <DatePickerInput end aria-label={props.endLabel ?? label + " (2)"} render={<InputGroupInput />} />
            </>
          )}
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              render={<Button type="button" size="icon-sm" variant="ghost" disabled={disabled} aria-label={label} />}
            >
              <CalendarIcon />
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end" initialFocus='[role="gridcell"][tabindex="0"]'>
              <Calendar
                className="[--cell-size:--spacing(9)]"
                mode={mode}
                value={value}
                min={min}
                max={max}
                locale={locale}
                onValueChange={(next) => {
                  change(Array.isArray(next) ? [next[0], next[1]] : next)
                  setOpen(false)
                }}
              />
            </PopoverContent>
          </Popover>
        </InputGroup>
      </DatePicker>
    </Field>
  )
}
