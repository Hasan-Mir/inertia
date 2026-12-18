import type { JSX } from '@solidjs/web'
import { createEffect } from 'solid-js'

function autosize(element: HTMLTextAreaElement) {
  element.style.height = 'auto'
  element.style.height = `${element.scrollHeight}px`
}

export default function Textarea(props: {
  value: string
  onInput: (value: string) => void
  placeholder?: string
  onKeyDown?: JSX.EventHandlerUnion<HTMLTextAreaElement, KeyboardEvent>
  class?: string
}) {
  let textareaRef: HTMLTextAreaElement | undefined

  createEffect(
    () => props.value,
    () => {
      if (textareaRef) {
        autosize(textareaRef)
      }
    },
  )

  return (
    <textarea
      ref={(el) => (textareaRef = el)}
      rows={1}
      value={props.value}
      onInput={(e) => props.onInput(e.currentTarget.value)}
      placeholder={props.placeholder}
      onKeyDown={(e) => {
        const handler = props.onKeyDown
        if (typeof handler === 'function') {
          handler(e)
        } else if (Array.isArray(handler)) {
          handler[0](handler[1], e)
        }
      }}
      class={`block w-full resize-none border-0 bg-transparent py-1 text-[16px] text-gray-900 placeholder-gray-500 outline-none ${props.class ?? ''}`}
    />
  )
}
