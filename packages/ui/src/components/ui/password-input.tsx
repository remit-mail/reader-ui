"use client"

import { EyeIcon, EyeOffIcon } from "#fabric-icons"
import { useState } from "react"

import { Input } from "#components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "#components/ui/input-group"

export type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type">

// A password field with a show and hide button inside it. Only the input's type
// changes, so password managers fill and save it as they do a plain field.
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return (
    <InputGroup>
      <InputGroupInput {...props} type={visible ? "text" : "password"} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label="Show password"
          aria-pressed={visible}
          disabled={props.disabled}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
