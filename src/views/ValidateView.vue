<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import MonacoEditor from '@/components/MonacoEditor.vue'
import { useJsonStore } from '@/stores/json'
import { validateJson, formatJson } from '@/utils/json'

const store = useJsonStore()

const input = ref(store.currentInput || '{\n  "name": "JSON工具箱",\n  "version": 1,\n  "active": true,\n  "data": {\n    "count": 42\n  }\n}')
const validationResult = ref<{ valid: boolean; error?: string; line?: number; column?: number }>({ valid: true })
const errors = ref<Array<{ line: number; column: number; message: string }>>([])

const isValid = computed(() => validationResult.value.valid)

// 实时校验
function handleInput(val: string) {
  input.value = val
  store.setInput(val)
  validate()
}

function validate() {
  if (!input.value.trim()) {
    validationResult.value = { valid: true }
    errors.value = []
    return
  }
  const result = validateJson(input.value)
  validationResult.value = result
  if (result.valid) {
    errors.value = []
  } else if (result.line) {
    errors.value = [{
      line: result.line,
      column: result.column || 1,
      message: result.error || '语法错误',
    }]
  }
}

function handleFormat() {
  if (!input.value.trim()) {
    ElMessage.warning('请输入 JSON 内容')
    return
  }
  const result = formatJson(input.value)
  if (result.success) {
    input.value = result.data!
    ElMessage.success('格式化成功')
  } else {
    ElMessage.error(`格式化失败: ${result.error}`)
  }
}

function handleCopy() {
  if (!input.value.trim()) return
  navigator.clipboard.writeText(input.value).then(() => {
    ElMessage.success('已复制到剪贴板')
  })
}
</script>

<template>
  <div class="validate-view">
    <div class="view-toolbar">
      <el-button @click="handleFormat">
        <el-icon><MagicStick /></el-icon>
        格式化
      </el-button>
      <el-button @click="handleCopy">
        <el-icon><CopyDocument /></el-icon>
        复制
      </el-button>
    </div>

    <div class="content-layout">
      <div class="editor-section">
        <div class="panel-header">
          <span>JSON 编辑 & 校验</span>
          <span class="status-badge">
            <el-tag v-if="isValid" type="success" size="small">
              <el-icon style="margin-right: 4px"><Check /></el-icon>
              JSON 语法正确
            </el-tag>
            <el-tag v-else type="danger" size="small">
              <el-icon style="margin-right: 4px"><Close /></el-icon>
              语法错误
            </el-tag>
          </span>
        </div>
        <MonacoEditor
          v-model="input"
          language="json"
          :theme="store.theme"
          :errors="errors"
          :height="400"
          @update:model-value="handleInput"
        />
      </div>

      <div class="info-section">
        <!-- 错误详情 -->
        <div v-if="!isValid && errors.length" class="error-panel">
          <div class="panel-header">
            <span>错误详情</span>
          </div>
          <div class="error-list">
            <div v-for="(err, idx) in errors" :key="idx" class="error-item">
              <el-icon color="#f56c6c"><WarningFilled /></el-icon>
              <span class="error-pos">第 {{ err.line }} 行，第 {{ err.column }} 列</span>
              <span class="error-msg">{{ err.message }}</span>
            </div>
          </div>
        </div>

        <!-- 校验通过时显示统计信息 -->
        <div v-if="isValid && input.trim()" class="stats-panel">
          <div class="panel-header">
            <span>JSON 信息</span>
          </div>
          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-label">字符数</span>
              <span class="stat-value">{{ input.length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">行数</span>
              <span class="stat-value">{{ input.split('\n').length }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">解析状态</span>
              <span class="stat-value valid">通过 ✓</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.validate-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.view-toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.content-layout {
  display: flex;
  gap: 12px;
}
.editor-section, .info-section {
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
.status-badge {
  display: flex;
  align-items: center;
  gap: 4px;
}
.error-panel {
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  padding: 0 12px 12px;
}
.error-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.error-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--el-color-danger-light-9);
  border-radius: 4px;
  font-size: 13px;
}
.error-pos {
  color: var(--el-color-danger);
  font-weight: 500;
  white-space: nowrap;
}
.error-msg {
  color: var(--el-text-color-regular);
  word-break: break-all;
}
.stats-panel {
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  padding: 0 12px 12px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  text-align: center;
}
.stat-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.stat-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.stat-value.valid {
  color: var(--el-color-success);
}

@media (max-width: 768px) {
  .content-layout {
    flex-direction: column;
  }
}
</style>
