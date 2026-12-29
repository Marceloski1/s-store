"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon } from "lucide-react"

function Select({
  modal = false,
  ...props
}: SelectPrimitive.Root.Props<string>) {
  return <SelectPrimitive.Root data-slot="select" modal={modal} {...props} />
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("min-w-0 flex-1 truncate text-start", className)}
      {...props}
    />
  )
}

const triggerStyle =
  "flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-control border border-input bg-card px-3 text-sm font-medium text-foreground outline-none select-none hover:border-muted-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-expanded:border-ring aria-expanded:ring-2 aria-expanded:ring-ring/20 aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50"

function SelectTrigger({
  className,
  children,
  ...props
}: SelectPrimitive.Trigger.Props) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(triggerStyle, className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon className="shrink-0 text-muted-foreground data-popup-open:rotate-180 motion-safe:transition-transform">
        <ChevronDownIcon className="size-4" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  ...props
}: SelectPrimitive.Popup.Props) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        className="z-50 max-w-(--available-width) outline-none"
        side="bottom"
        align="start"
        sideOffset={6}
        collisionPadding={10}
        alignItemWithTrigger={false}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          className={cn(
            "w-max max-w-(--available-width) min-w-(--anchor-width) origin-(--transform-origin) overflow-hidden rounded-[10px] border border-input bg-popover text-popover-foreground shadow-lg shadow-black/10 outline-none data-ending-style:scale-[.98] data-ending-style:opacity-0 data-starting-style:scale-[.98] data-starting-style:opacity-0 motion-safe:transition-[transform,opacity] motion-safe:duration-150 dark:shadow-black/30",
            className
          )}
          {...props}
        >
          <SelectPrimitive.List className="max-h-[min(19rem,var(--available-height))] overflow-y-auto overscroll-contain p-1">
            {children}
          </SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "grid min-h-10 cursor-pointer grid-cols-[minmax(0,1fr)_1rem] items-center gap-3 rounded-[6px] px-2.5 py-2 text-sm leading-5 font-medium outline-none select-none aria-selected:bg-accent aria-selected:font-semibold aria-selected:text-primary data-highlighted:not-aria-selected:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemIndicator className="col-start-2 row-start-1">
        <CheckIcon className="size-4" />
      </SelectPrimitive.ItemIndicator>
      <SelectPrimitive.ItemText className="col-start-1 row-start-1 wrap-anywhere">
        {children}
      </SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

type SelectFieldProps = React.AriaAttributes & {
  options: readonly { value: string; label: string }[]
  id?: string
  name?: string
  className?: string
  value?: string
  defaultValue?: string
  disabled?: boolean
  ref?: React.Ref<HTMLButtonElement>
  onBlur?: () => void
  onChange?: (value: string) => void
  submitOnChange?: boolean
}

const subscribe = () => () => {}

function SelectField({
  options,
  name,
  value,
  defaultValue = options[0]?.value,
  disabled,
  onChange,
  submitOnChange,
  className,
  ref,
  onBlur,
  ...attributes
}: SelectFieldProps) {
  const input = React.useRef<HTMLInputElement>(null)
  // Keep Astro GET forms usable before hydration and without JavaScript.
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  if (!hydrated) {
    return (
      <select
        {...attributes}
        name={name}
        disabled={disabled}
        defaultValue={value ?? defaultValue}
        className={cn(triggerStyle, className)}
      >
        {options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    )
  }

  return (
    <Select
      name={name}
      inputRef={input}
      items={options}
      disabled={disabled}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onValueChange={(next) => {
        if (next === null) return
        onChange?.(next)
        if (submitOnChange) {
          // Wait for Base UI to update the form input before serializing it.
          requestAnimationFrame(() => input.current?.form?.requestSubmit())
        }
      }}
    >
      <SelectTrigger
        {...attributes}
        ref={ref}
        onBlur={onBlur}
        className={className}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export {
  SelectField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
}
