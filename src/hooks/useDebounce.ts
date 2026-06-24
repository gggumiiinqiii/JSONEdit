import { ref, watch, type Ref } from 'vue'

/**
 * 防抖 hook —— 值变化后延迟更新，避免频繁触发高开销操作
 * @param source 源 ref
 * @param delay 延迟毫秒数
 * @returns 防抖后的 ref
 */
export function useDebounce<T = unknown>(source: Ref<T>, delay = 300): Ref<T> {
  const debounced = ref(source.value) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | null = null

  watch(source, (val) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      debounced.value = val
    }, delay)
  })

  return debounced
}

/**
 * 防抖函数 —— 用于包装函数调用
 */
export function debounceFn<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay = 300
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
