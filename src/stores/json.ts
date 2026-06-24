import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { TabName, FormatOptions, HistoryRecord } from '@/types'

export const useJsonStore = defineStore('json', () => {
  // --- 状态 ---
  const theme = ref<'light' | 'dark'>('light')
  const activeTab = ref<TabName>('format')
  const currentInput = ref('')
  const formatOptions = ref<FormatOptions>({ indentSize: 2, useTabs: false })
  const history = ref<HistoryRecord[]>([])

  // --- 获取器 ---
  const isDark = computed(() => theme.value === 'dark')

  // --- 操作 ---
  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  function setActiveTab(tab: TabName) {
    activeTab.value = tab
  }

  function setInput(input: string) {
    currentInput.value = input
  }

  function setFormatOptions(options: Partial<FormatOptions>) {
    Object.assign(formatOptions.value, options)
  }

  function setHistory(list: HistoryRecord[]) {
    history.value = list
  }

  return {
    theme,
    activeTab,
    currentInput,
    formatOptions,
    history,
    isDark,
    toggleTheme,
    setActiveTab,
    setInput,
    setFormatOptions,
    setHistory,
  }
})
