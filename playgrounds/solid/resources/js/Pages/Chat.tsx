import { Head, InfiniteScroll, router } from '@inertiajs/solid'
import { createMemo, createSignal, onSettled, For, Show } from 'solid-js'
import MessageComponent, { type Message } from '../Components/Message'
import PaperAirplaneIcon from '../Components/PaperAirplaneIcon'
import Spinner from '../Components/Spinner'
import StreamingIndicator from '../Components/StreamingIndicator'
import Textarea from '../Components/Textarea'

export default function Chat(props: {
  messages?: {
    data: Message[]
  }
}) {
  const [newPrompt, setNewPrompt] = createSignal('')
  const [pendingResponse, setPendingResponse] = createSignal('')
  const [requestCount, setRequestCount] = createSignal(0)
  const [isFetching, setIsFetching] = createSignal(false)
  const [isStreaming, setIsStreaming] = createSignal(false)
  let scrollContainer: HTMLDivElement | undefined
  let activeController: AbortController | null = null

  onSettled(() => {
    return () => {
      activeController?.abort()
      activeController = null
    }
  })

  const getCsrfToken = () =>
    typeof document !== 'undefined'
      ? (document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '')
      : ''

  const streamMessage = async (prompt: string) => {
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller

    setIsFetching(true)
    setIsStreaming(false)
    setPendingResponse('')
    let accumulated = ''

    try {
      const csrfToken = getCsrfToken()
      const response = await fetch('/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, text/plain, */*',
          ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
        },
        body: JSON.stringify({ message: prompt }),
      })

      if (!response.ok || !response.body) {
        return
      }

      setIsFetching(false)
      setIsStreaming(true)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done || controller.signal.aborted) {
          break
        }
        const chunk = decoder.decode(value, { stream: true })
        accumulated += chunk
        setPendingResponse(accumulated)
      }

      if (controller.signal.aborted) {
        return
      }

      const trailing = decoder.decode()
      if (trailing) {
        accumulated += trailing
        setPendingResponse(accumulated)
      }

      if (accumulated) {
        router.prependToProp('messages.data', {
          id: Date.now(),
          content: accumulated,
          type: 'response',
        })
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        console.error('Failed to stream chat message:', error)
      }
    } finally {
      if (activeController === controller) {
        activeController = null
        setPendingResponse('')
        setIsFetching(false)
        setIsStreaming(false)
      }
    }
  }

  const canSendPrompt = () => !!newPrompt().trim() && !isFetching() && !isStreaming()

  const sendMessage = (e: Event) => {
    e.preventDefault()

    if (!canSendPrompt()) {
      return
    }

    const prompt = newPrompt()
    setRequestCount((prev) => prev + 1)

    router.prependToProp(
      'messages.data',
      {
        id: Date.now(),
        content: prompt,
        type: 'prompt',
      },
      {
        onSuccess: () => {
          setTimeout(() => {
            scrollContainer?.scrollTo({
              top: scrollContainer.scrollHeight,
              behavior: 'smooth',
            })
          })

          void streamMessage(prompt)

          setNewPrompt('')
        },
      },
    )
  }

  const reversedMessages = createMemo(() => {
    const msgs = [...(props.messages?.data ?? [])].reverse()

    if (pendingResponse()) {
      msgs.push({
        id: 'pending',
        content: pendingResponse(),
        type: 'response',
      })
    }

    return msgs
  })

  const isLastMessage = (message: Message) => {
    const list = reversedMessages()
    return list[list.length - 1]?.id === message.id
  }

  return (
    <>
      <Head title="Chat" />

      <div class="relative flex h-[calc(100vh-80px)] flex-col bg-gray-50">
        <div ref={(el) => (scrollContainer = el)} class="h-full flex-1 overflow-y-auto">
          <InfiniteScroll
            reverse
            data="messages"
            class="mx-auto grid max-w-3xl gap-6 px-8 py-16"
            loading={(slot) => (
              <div class={`flex justify-center ${slot.loadingNext ? 'pt-16' : 'pb-16'}`}>
                <Spinner class="size-6 text-gray-400" />
              </div>
            )}
          >
            <For each={reversedMessages()} keyed={(message) => message.id}>
              {(message) => (
                <div
                  class={isLastMessage(message()) && requestCount() > 0 ? 'min-h-[calc(100vh-80px-131px-64px)]' : ''}
                >
                  <MessageComponent message={message()} />
                  <Show when={isLastMessage(message()) && isFetching()}>
                    <StreamingIndicator class="mt-6" />
                  </Show>
                </div>
              )}
            </For>
          </InfiniteScroll>
        </div>

        <div class="sticky bottom-0 border-t border-gray-200 bg-white px-8 py-6">
          <form
            onSubmit={sendMessage}
            class="relative mx-auto flex max-w-3xl items-end rounded-xl border border-gray-300 bg-white px-4 py-3 shadow-sm transition-colors focus-within:border-gray-400"
          >
            <Textarea
              value={newPrompt()}
              onInput={setNewPrompt}
              placeholder="Type your message..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(e)
                } else if (e.key === 'Enter' && e.shiftKey) {
                  e.preventDefault()
                  setNewPrompt((prev) => prev + '\n')
                }
              }}
            />

            <button
              type="submit"
              disabled={!canSendPrompt()}
              class="ml-3 flex size-8 items-center justify-center rounded-lg bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Show
                when={isFetching() || isStreaming()}
                fallback={<PaperAirplaneIcon class="size-4 rotate-270 text-white" />}
              >
                <Spinner class="size-4 text-white" />
              </Show>
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

Chat.layout = { padding: false }
