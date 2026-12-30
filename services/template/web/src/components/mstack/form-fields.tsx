import { useId, type ComponentProps } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import {
  Combobox,
  ComboboxChips,
  ComboboxChip,
  ComboboxValue,
  ComboboxChipsInput,
  useComboboxAnchor,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxEmpty,
  ComboboxItem,
} from "@/components/ui/combobox"

type TextFieldProps = Omit<ComponentProps<typeof Input>, "type"> & {
  label: string
  type?: "text" | "number" | "email" | "tel" | "url" | "search" | "password" | "time"
}

export function TextField({ label, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={props.id ?? id}>{label}</FieldLabel>
      <Input id={id} {...props} />
    </Field>
  )
}

type Options = { label: string; name: string; options: string[]; defaultValue?: string }
export function SelectField({ label, name, options, defaultValue }: Options) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select name={name} defaultValue={defaultValue}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function SearchField({ label, name, options, defaultValue }: Options) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox name={name} defaultValue={defaultValue} items={options}>
        <ComboboxInput id={id} placeholder="Search…" />
        <ComboboxContent>
          <ComboboxEmpty>No matches</ComboboxEmpty>
          <ComboboxList>
            {(option: string) => (
              <ComboboxItem key={option} value={option}>
                {option}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}

export function MultiSelectField({
  label,
  name,
  options,
  defaultValue = [],
}: Omit<Options, "defaultValue"> & { defaultValue?: string[] }) {
  const id = useId()
  const anchor = useComboboxAnchor()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox multiple name={name} defaultValue={defaultValue} items={options}>
        <ComboboxChips ref={anchor}>
          <ComboboxValue>
            {(values: string[]) =>
              values.map((value) => (
                <ComboboxChip key={value} value={value}>
                  {value}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput id={id} />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>No matches</ComboboxEmpty>
          <ComboboxList>
            {(option: string) => (
              <ComboboxItem key={option} value={option}>
                {option}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}
