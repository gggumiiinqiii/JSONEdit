<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import MonacoEditor from '@/components/MonacoEditor.vue'
import HistoryPanel from '@/components/HistoryPanel.vue'
import { useJsonStore } from '@/stores/json'
import { generateInterface, safeParse } from '@/utils/json'
import { useIndexedDB } from '@/hooks/useIndexedDB'

const store = useJsonStore()
const { addRecord } = useIndexedDB()

const input = ref(store.currentInput || '{\n  "name": "User",\n  "age": 25,\n  "email": "user@example.com",\n  "address": {\n    "city": "北京",\n    "zip": "100000"\n  },\n  "tags": ["admin", "editor"]\n}')
const output = ref('')
const loading = ref(false)
const inputErrors = ref<Array<{ line: number; column: number; message: string }>>([])

// 实时校验输入
function validateInput() {
  if (!input.value.trim()) {
    inputErrors.value = []
    return
  }
  const result = safeParse(input.value)
  if (!result.success && result.errorPosition) {
    inputErrors.value = [{
      line: result.errorPosition.line,
      column: result.errorPosition.column,
      message: result.error || '',
    }]
  } else {
    inputErrors.value = []
  }
}

function handleConvert() {
  if (!input.value.trim()) {
    ElMessage.warning('请输入 JSON 内容')
    return
  }
  loading.value = true
  try {
    const result = generateInterface(input.value)
    if (result.success) {
      output.value = result.data!
      addRecord(input.value, 'to-ts', 'input')
      addRecord(output.value, 'to-ts', 'output')
      ElMessage.success('类型生成成功')
    } else {
      ElMessage.error(`生成失败: ${result.error}`)
    }
  } finally {
    loading.value = false
  }
}

function handleCopy() {
  if (!output.value) {
    ElMessage.warning('没有内容可复制')
    return
  }
  navigator.clipboard.writeText(output.value).then(() => {
    ElMessage.success('已复制到剪贴板')
  })
}

function handleClearOutput() {
  output.value = ''
}

function handleHistorySelect(content: string) {
  input.value = content
}
</script>

<template>
  <div class="to-ts-view">
    <div class="view-toolbar">
      <el-button type="primary" :loading="loading" @click="handleConvert">
        <el-icon><Refresh /></el-icon>
        生成 Interface
      </el-button>
      <el-button v-if="output" @click="handleCopy">
        <el-icon><CopyDocument /></el-icon>
        复制代码
      </el-button>
      <el-button v-if="output" text @click="handleClearOutput">
        <el-icon><Delete /></el-icon>
        清空
      </el-button>
    </div>

    <div class="editor-panels">
      <div class="editor-panel">
        <div class="panel-header">
          <span>JSON 输入</span>
          <el-tag v-if="inputErrors.length" type="danger" size="small">
            {{ inputErrors.length }} 个错误
          </el-tag>
        </div>
        <MonacoEditor
          v-model="input"
          language="json"
          :theme="store.theme"
          :height="400"
          :errors="inputErrors"
          @update:model-value="validateInput"
        />
      </div>

      <div class="editor-panel">
        <div class="panel-header">
          <span>TypeScript Interface</span>
        </div>
        <MonacoEditor
          v-model="output"
          language="typescript"
          :theme="store.theme"
          read-only
          :height="400"
        />
      </div>
    </div>

    <HistoryPanel tab="to-ts" @select="handleHistorySelect" class="history-section" />
  </div>
</template>

<style scoped>
.to-ts-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.view-toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.editor-panels {
  display: flex;
  gap: 12px;
}
.editor-panel {
  flex: 1;
  min-width: 0;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.history-section {
  margin-top: 8px;
}

@media (max-width: 768px) {
  .editor-panels {
    flex-direction: column;
  }
}
</style>
