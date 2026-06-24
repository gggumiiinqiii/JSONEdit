<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import MonacoEditor from '@/components/MonacoEditor.vue'
import JsonTree from '@/components/JsonTree.vue'
import { useJsonStore } from '@/stores/json'
import { safeParse } from '@/utils/json'

const store = useJsonStore()

const input = ref(store.currentInput || '{\n  "name": "JSON工具箱",\n  "version": 1.0,\n  "features": ["格式化", "压缩", "对比", "树形"],\n  "config": {\n    "theme": "light",\n    "locale": "zh-CN",\n    "plugins": null\n  },\n  "active": true\n}')
const filterText = ref('')
const parsedData = ref<unknown>(null)
const parseError = ref('')
const treeRef = ref<InstanceType<typeof JsonTree>>()

const hasData = computed(() => parsedData.value !== null)

// 自动解析
watch(input, (val) => {
  if (!val.trim()) {
    parsedData.value = null
    parseError.value = ''
    return
  }
  const result = safeParse(val)
  if (result.success) {
    parsedData.value = result.data
    parseError.value = ''
  } else {
    parsedData.value = null
    parseError.value = result.error || '解析失败'
  }
}, { immediate: true })

function handleExpandAll() {
  treeRef.value?.expandAll()
}

function handleCollapseAll() {
  treeRef.value?.collapseAll()
}

function handleCopyPath(path: string) {
  ElMessage.success(`已复制路径: ${path}`)
}

function handleCopyValue(value: string) {
  ElMessage.success('已复制值')
}
</script>

<template>
  <div class="tree-view">
    <div class="view-toolbar">
      <div class="toolbar-left">
        <el-button @click="handleExpandAll">
          <el-icon><Expand /></el-icon>
          全部展开
        </el-button>
        <el-button @click="handleCollapseAll">
          <el-icon><Fold /></el-icon>
          全部折叠
        </el-button>
        <el-input
          v-model="filterText"
          placeholder="搜索 key..."
          clearable
          size="small"
          style="width: 200px"
          prefix-icon="Search"
        />
      </div>
    </div>

    <div class="content-panels">
      <div class="editor-panel">
        <div class="panel-header">
          <span>JSON 输入</span>
          <el-tag v-if="parseError" type="danger" size="small">解析错误</el-tag>
          <el-tag v-else-if="hasData" type="success" size="small">解析成功</el-tag>
        </div>
        <MonacoEditor
          v-model="input"
          :theme="store.theme"
          :height="300"
        />
      </div>

      <div class="tree-panel">
        <div class="panel-header">
          <span>树形预览</span>
        </div>
        <div class="tree-container">
          <JsonTree
            v-if="hasData"
            ref="treeRef"
            :data="parsedData"
            :filter-text="filterText"
            @copy-path="handleCopyPath"
            @copy-value="handleCopyValue"
          />
          <div v-else-if="parseError" class="error-hint">
            <el-alert :title="parseError" type="error" show-icon />
          </div>
          <el-empty v-else description="请输入 JSON 数据" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tree-view {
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
.content-panels {
  display: flex;
  gap: 12px;
}
.editor-panel, .tree-panel {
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
.tree-container {
  border: 1px solid var(--el-border-color-light);
  border-radius: 4px;
  padding: 8px;
  max-height: 500px;
  overflow-y: auto;
  background: var(--el-bg-color);
}
.error-hint {
  padding: 20px;
}

@media (max-width: 768px) {
  .content-panels {
    flex-direction: column;
  }
}
</style>
