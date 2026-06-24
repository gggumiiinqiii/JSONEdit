<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'

// 配置 Monaco 的 Worker 加载
if (!self.MonacoEnvironment) {
  self.MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      if (label === 'json') return new JsonWorker()
      return new EditorWorker()
    },
  }
}

interface Props {
  modelValue: string
  language?: string
  theme?: 'light' | 'dark'
  readOnly?: boolean
  height?: string | number
  fontSize?: number
  lineNumbers?: 'on' | 'off' | 'relative'
  minimap?: boolean
  wordWrap?: 'on' | 'off'
  errors?: Array<{ line: number; column: number; message: string }>
}

const props = withDefaults(defineProps<Props>(), {
  language: 'json',
  theme: 'light',
  readOnly: false,
  height: 400,
  fontSize: 14,
  lineNumbers: 'on',
  minimap: false,
  wordWrap: 'on',
  errors: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'editor-mounted': [editor: monaco.editor.IStandaloneCodeEditor]
}>()

const containerRef = ref<HTMLDivElement>()
const editorRef = shallowRef<monaco.editor.IStandaloneCodeEditor>()
const isUpdating = ref(false)

// 创建编辑器
onMounted(() => {
  if (!containerRef.value) return

  const editor = monaco.editor.create(containerRef.value, {
    value: props.modelValue,
    language: props.language,
    theme: props.theme === 'dark' ? 'vs-dark' : 'vs',
    readOnly: props.readOnly,
    fontSize: props.fontSize,
    lineNumbers: props.lineNumbers,
    minimap: { enabled: props.minimap },
    wordWrap: props.wordWrap,
    automaticLayout: true,
    scrollBeyondLastLine: false,
    tabSize: 2,
    formatOnPaste: true,
    renderWhitespace: 'selection',
    bracketPairColorization: { enabled: true },
    padding: { top: 8 },
  })

  // 内容变化 -> emit
  editor.onDidChangeModelContent(() => {
    if (isUpdating.value) return
    emit('update:modelValue', editor.getValue())
  })

  editorRef.value = editor
  emit('editor-mounted', editor)

  // 设置初始错误标记
  applyMarkers(props.errors)

  // 适配暗黑模式
  watch(() => props.theme, (val) => {
    monaco.editor.setTheme(val === 'dark' ? 'vs-dark' : 'vs')
  })
})

// 更新编辑器内容（外部 v-model 变化）
watch(() => props.modelValue, (val) => {
  const editor = editorRef.value
  if (!editor) return
  if (editor.getValue() !== val) {
    isUpdating.value = true
    editor.setValue(val)
    isUpdating.value = false
  }
})

// 更新语言
watch(() => props.language, (lang) => {
  const editor = editorRef.value
  if (!editor) return
  const model = editor.getModel()
  if (model) monaco.editor.setModelLanguage(model, lang)
})

// 更新只读
watch(() => props.readOnly, (val) => {
  editorRef.value?.updateOptions({ readOnly: val })
})

// 更新字号
watch(() => props.fontSize, (val) => {
  editorRef.value?.updateOptions({ fontSize: val })
})

// 更新错误标记
watch(() => props.errors, (errs) => {
  applyMarkers(errs)
}, { deep: true })

function applyMarkers(errors: Array<{ line: number; column: number; message: string }>) {
  const editor = editorRef.value
  if (!editor) return
  const model = editor.getModel()
  if (!model) return

  if (!errors.length) {
    monaco.editor.setModelMarkers(model, 'json', [])
    return
  }

  monaco.editor.setModelMarkers(
    model,
    'json',
    errors.map(e => ({
      severity: monaco.MarkerSeverity.Error,
      startLineNumber: e.line,
      startColumn: e.column,
      endLineNumber: e.line,
      endColumn: e.column + 1,
      message: e.message,
    }))
  )
}

// XSSI 前缀标记
monaco.editor.defineTheme('json-toolbox-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [],
  colors: {
    'editor.background': '#1e1e1e',
  },
})

// 清理
onBeforeUnmount(() => {
  editorRef.value?.dispose()
})
</script>

<template>
  <div ref="containerRef" class="monaco-editor-container" :style="{ height: typeof height === 'number' ? height + 'px' : height }" />
</template>

<style scoped>
.monaco-editor-container {
  width: 100%;
  border: 1px solid var(--border-color, #dcdfe6);
  border-radius: 4px;
  overflow: hidden;
}
</style>
