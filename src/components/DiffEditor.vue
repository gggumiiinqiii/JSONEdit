<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'

// 配置 Monaco 的 Worker 加载（仅首次加载时设置）
if (!self.MonacoEnvironment) {
  self.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      if (label === 'json') return new JsonWorker()
      return new EditorWorker()
    },
  }
}

interface Props {
  original: string
  modified: string
  language?: string
  theme?: 'light' | 'dark'
  height?: string | number
}

const props = withDefaults(defineProps<Props>(), {
  language: 'json',
  theme: 'light',
  height: 400,
})

const containerRef = ref<HTMLDivElement>()
const diffEditor = shallowRef<monaco.editor.IStandaloneDiffEditor>()

onMounted(() => {
  if (!containerRef.value) return

  const editor = monaco.editor.createDiffEditor(containerRef.value, {
    theme: props.theme === 'dark' ? 'vs-dark' : 'vs',
    fontSize: 14,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    renderSideBySide: true,
    wordWrap: 'on',
    originalEditable: true,
    bracketPairColorization: { enabled: true },
    padding: { top: 8 },
  })

  const originalModel = monaco.editor.createModel(props.original, props.language)
  const modifiedModel = monaco.editor.createModel(props.modified, props.language)

  editor.setModel({ original: originalModel, modified: modifiedModel })
  diffEditor.value = editor
})

watch(() => props.original, (val) => {
  diffEditor.value?.getModel()?.original?.setValue(val)
})

watch(() => props.modified, (val) => {
  diffEditor.value?.getModel()?.modified?.setValue(val)
})

watch(() => props.theme, (val) => {
  monaco.editor.setTheme(val === 'dark' ? 'vs-dark' : 'vs')
})

onBeforeUnmount(() => {
  diffEditor.value?.getModel()?.original?.dispose()
  diffEditor.value?.getModel()?.modified?.dispose()
  diffEditor.value?.dispose()
})
</script>

<template>
  <div
    ref="containerRef"
    class="diff-editor-container"
    :style="{ height: typeof height === 'number' ? height + 'px' : height }"
  />
</template>

<style scoped>
.diff-editor-container {
  width: 100%;
  border: 1px solid var(--border-color, #dcdfe6);
  border-radius: 4px;
  overflow: hidden;
}
</style>
