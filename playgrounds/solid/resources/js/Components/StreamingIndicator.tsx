export default function StreamingIndicator(props: { class?: string }) {
  return (
    <div class={`flex justify-start ${props.class ?? ''}`}>
      <div class="mr-auto flex max-w-[80%] items-start">
        <div class="min-w-0 flex-1">
          <div class="py-2 text-[15px] leading-relaxed text-gray-800">
            <div class="flex items-center space-x-2">
              <div class="flex space-x-1">
                <div class="h-2 w-2 animate-bounce rounded-full bg-gray-500" />
                <div class="h-2 w-2 animate-bounce rounded-full bg-gray-500" style={{ 'animation-delay': '0.1s' }} />
                <div class="h-2 w-2 animate-bounce rounded-full bg-gray-500" style={{ 'animation-delay': '0.2s' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
