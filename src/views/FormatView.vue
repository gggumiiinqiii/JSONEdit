<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import MonacoEditor from '@/components/MonacoEditor.vue'
import HistoryPanel from '@/components/HistoryPanel.vue'
import { useJsonStore } from '@/stores/json'
import { formatJson, compressJson, safeParse } from '@/utils/json'
import { readFileContent, downloadFile, selectJsonFile } from '@/utils/file'
import { useIndexedDB } from '@/hooks/useIndexedDB'

const store = useJsonStore()
const { addRecord } = useIndexedDB()

const input = ref(store.currentInput || '{\n  "name": "JSON工具箱",\n  "version": 1\n}')
const output = ref('')
const indentSize = ref(store.formatOptions.indentSize)
const inputErrors = ref<Array<{ line: number; column: number; message: string }>>([])

// 自动解析校验输入（防抖由编辑器内部实现）
watch(input, (val) => {
  store.setInput(val)
  const result = safeParse(val)
  if (!result.success && result.errorPosition) {
    inputErrors.value = [{
      line: result.errorPosition.line,
      column: result.errorPosition.column,
      message: result.error || 'JSON 语法错误',
    }]
  } else {
    inputErrors.value = []
  }
})

function handleFormat() {
  if (!input.value.trim()) {
    ElMessage.warning('请输入 JSON 内容')
    return
  }
  const result = formatJson(input.value, indentSize.value, store.formatOptions.useTabs)
  if (result.success) {
    output.value = result.data!
    addRecord(input.value, 'format', 'input')
    addRecord(output.value, 'format', 'output')
    ElMessage.success('格式化成功')
  } else {
    ElMessage.error(`格式化失败: ${result.error}`)
  }
}

function handleCompress() {
  if (!input.value.trim()) {
    ElMessage.warning('请输入 JSON 内容')
    return
  }
  const result = compressJson(input.value)
  if (result.success) {
    output.value = result.data!
    ElMessage.success('压缩成功')
  } else {
    ElMessage.error(`压缩失败: ${result.error}`)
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

async function handleImport() {
  try {
    const file = await selectJsonFile()
    const content = await readFileContent(file)
    input.value = content
    ElMessage.success(`已导入: ${file.name}`)
  } catch (e) {
    if ((e as Error).message !== '未选择文件') {
      ElMessage.error('导入失败')
    }
  }
}

function handleExport() {
  if (!output.value) {
    ElMessage.warning('没有内容可导出')
    return
  }
  downloadFile(output.value, 'formatted.json')
  ElMessage.success('导出成功')
}

function handleHistorySelect(content: string) {
  input.value = content
}

function handleClearOutput() {
  output.value = ''
}
</script>

<template>
  <div class="format-view">
    <div class="view-toolbar">
      <div class="toolbar-left">
        <el-button type="primary" @click="handleFormat">
          <el-icon><MagicStick /></el-icon>
          格式化
        </el-button>
        <el-button @click="handleCompress">
          <el-icon><Compress /></el-icon>
          压缩
        </el-button>
        <el-button @click="handleImport">
          <el-icon><Upload /></el-icon>
          导入
        </el-button>
        <el-button @click="handleExport" :disabled="!output">
          <el-icon><Download /></el-icon>
          导出
        </el-button>
        <!-- 缩进选项 -->
        <span class="indent-label">缩进：</span>
        <el-select v-model="indentSize" size="small" style="width: 80px">
          <el-option :value="2" label="2空格" />
          <el-option :value="4" label="4空格" />
          <el-option :value="6" label="6空格" />
          <el-option :value="8" label="8空格" />
        </el-select>
      </div>
    </div>

    <div class="editor-panels">
      <div class="editor-panel">
        <div class="panel-header">
          <span>输入</span>
          <span class="panel-actions">
            <el-tag v-if="inputErrors.length" type="danger" size="small">
              {{ inputErrors.length }} 个错误
            </el-tag>
          </span>
        </div>
        <MonacoEditor
          v-model="input"
          :errors="inputErrors"
          :theme="store.theme"
          :height="350"
        />
      </div>

      <div class="editor-panel">
        <div class="panel-header">
          <span>输出</span>
          <span class="panel-actions">
            <el-tooltip content="复制输出" placement="top" v-if="output">
              <el-button size="small" text @click="handleCopy">
                <el-icon><CopyDocument /></el-icon>
              </el-button>
            </el-tooltip>
            <el-tooltip content="清空" placement="top" v-if="output">
              <el-button size="small" text @click="handleClearOutput">
                <el-icon><Delete /></el-icon>
              </el-button>
            </el-tooltip>
          </span>
        </div>
        <MonacoEditor
          v-model="output"
          :theme="store.theme"
          read-only
          :height="350"
        />
      </div>
    </div>

    <HistoryPanel tab="format" @select="handleHistorySelect" class="history-section" />
  </div>
</template>

<style scoped>
.format-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.view-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.indent-label {
  font-size: 13px;
  color: var(--el-text-color-secondary);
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
.panel-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.history-section {
  margin-top: 8px;
}

/* 移动端上下布局 */
@media (max-width: 768px) {
  .editor-panels {
    flex-direction: column;
  }
}
</style>
