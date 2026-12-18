import { marked } from 'marked'
import { createMemo } from 'solid-js'

export interface Message {
  id: number | string
  type: 'prompt' | 'response'
  content: string
}

export default function MessageComponent(props: { message: Message }) {
  const htmlContent = createMemo(() => marked.parse(props.message.content, { async: false }))

  return (
    <div class={`flex w-full ${props.message.type === 'prompt' ? 'ml-auto justify-end' : 'mr-auto justify-start'}`}>
      <div class="flex max-w-[80%] items-start">
        <div
          innerHTML={htmlContent()}
          class={`prose min-w-0 flex-1 text-[15px] leading-relaxed ${
            props.message.type === 'prompt' ? 'rounded-xl bg-gray-800 px-4 py-2 text-white' : 'text-gray-800'
          }`}
        />
      </div>
    </div>
  )
}
