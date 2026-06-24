<script setup lang="ts">
import { ref, computed, type PropType } from 'vue'
import type { TreeNode } from '@/types'

/** 带展示状态的树节点 */
interface DisplayTreeNode extends TreeNode {
  displayValue: string
  isExpanded: boolean
  children: DisplayTreeNode[]
}

interface Props {
  data: unknown
  filterText?: string
  initialExpandedDepth?: number
}

const props = withDefaults(defineProps<Props>(), {
  filterText: '',
  initialExpandedDepth: 0,
})

const emit = defineEmits<{
  copyPath: [path: string]
  copyValue: [value: string]
}>()

/** 是否全部展开 */
const allExpanded = ref(true)

/** 从原始数据构建树 */
const treeNodes = computed(() => buildDisplayTree(props.data, '$', '', props.filterText, props.initialExpandedDepth))

function buildDisplayTree(
  data: unknown,
  path: string,
  key: string,
  filter: string,
  depth: number,
): DisplayTreeNode[] {
  if (data === null || typeof data !== 'object') return []

  const entries = Array.isArray(data)
    ? data.map((val, idx) => [`[${idx}]`, val, `${path}[${idx}]`] as [string, unknown, string])
    : Object.entries(data as Record<string, unknown>).map(([k, v]) => [k, v, `${path}.${k}`] as [string, unknown, string])

  return entries
    .filter(([k]) => !filter || k.toLowerCase().includes(filter.toLowerCase()))
    .map(([k, v, p]) => {
      const type: TreeNode['type'] = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v as TreeNode['type']
      const isExpandable = type === 'object' || type === 'array'
      const children = isExpandable ? buildDisplayTree(v, p, k, filter, depth + 1) : []
      const size = isExpandable ? (type === 'array' ? (v as unknown[]).length : Object.keys(v as object).length) : undefined

      const displayValue = !isExpandable
        ? v === null ? 'null'
          : typeof v === 'string' ? '"' + v + '"'
            : String(v)
        : type === 'array'
          ? '[' + size + ']'
          : '{' + size + '}'

      return {
        key: k,
        value: v,
        type,
        path: p,
        size,
        children,
        displayValue,
        isExpanded: allExpanded.value || children.length === 0,
      }
    })
}

function toggleExpand(node: DisplayTreeNode) {
  if (node.type === 'object' || node.type === 'array') {
    node.isExpanded = !node.isExpanded
    allExpanded.value = false
  }
}

function expandAll() {
  allExpanded.value = true
}

function collapseAll() {
  allExpanded.value = false
}

function handleCopyPath(path: string) {
  navigator.clipboard.writeText(path).then(() => emit('copyPath', path))
}

function handleCopyValue(value: unknown) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  navigator.clipboard.writeText(text).then(() => emit('copyValue', text))
}

defineExpose({ expandAll, collapseAll })
</script>

<template>
  <div class="json-tree">
    <ul class="tree-list">
      <li v-for="node in treeNodes" :key="node.path" class="tree-node">
        <div class="node-row" @click="toggleExpand(node)">
          <!-- 展开/折叠箭头 -->
          <span v-if="node.type === 'object' || node.type === 'array'" class="node-arrow" :class="{ expanded: node.isExpanded }">
            ▶
          </span>
          <span v-else class="node-arrow-placeholder" />

          <!-- key -->
          <span class="node-key">{{ node.key }}</span>

          <!-- separator -->
          <span v-if="node.children.length || node.type !== 'object' && node.type !== 'array'" class="node-sep">:</span>

          <!-- value / type summary -->
          <span v-if="(node.type === 'object' || node.type === 'array') && !node.isExpanded" class="node-summary">
            {{ node.type === 'array' ? '[' + node.size + ']' : '{' + node.size + '}' }}
          </span>
          <span v-else-if="node.type !== 'object' && node.type !== 'array'" class="node-value" :class="node.type">
            {{ node.displayValue }}
          </span>

          <!-- size badge -->
          <span v-if="(node.type === 'object' || node.type === 'array') && node.isExpanded" class="node-size">
            {{ node.size }}
          </span>

          <!-- copy buttons -->
          <span class="node-actions" @click.stop>
            <el-tooltip content="复制路径" placement="top">
              <el-icon class="action-btn" @click="handleCopyPath(node.path)" :size="14">
                <DocumentCopy />
              </el-icon>
            </el-tooltip>
            <el-tooltip content="复制值" placement="top">
              <el-icon class="action-btn" @click="handleCopyValue(node.value)">
                <CopyDocument />
              </el-icon>
            </el-tooltip>
          </span>
        </div>

        <!-- children (递归) -->
        <div v-if="node.isExpanded && node.children.length" class="node-children">
          <div v-for="child in node.children" :key="child.path" class="child-node">
            <div class="node-row" @click="toggleExpand(child)">
              <span v-if="child.type === 'object' || child.type === 'array'" class="node-arrow" :class="{ expanded: child.isExpanded }">▶</span>
              <span v-else class="node-arrow-placeholder" />

              <span class="node-key">{{ child.key }}</span>
              <span v-if="child.children.length || child.type !== 'object' && child.type !== 'array'" class="node-sep">:</span>

              <span v-if="(child.type === 'object' || child.type === 'array') && !child.isExpanded" class="node-summary">
                {{ child.type === 'array' ? '[' + child.size + ']' : '{' + child.size + '}' }}
              </span>
              <span v-else-if="child.type !== 'object' && child.type !== 'array'" class="node-value" :class="child.type">
                {{ child.displayValue }}
              </span>

              <span v-if="(child.type === 'object' || child.type === 'array') && child.isExpanded" class="node-size">
                {{ child.size }}
              </span>

              <span class="node-actions" @click.stop>
                <el-tooltip content="复制路径" placement="top">
                  <el-icon class="action-btn" @click="handleCopyPath(child.path)" :size="14">
                    <DocumentCopy />
                  </el-icon>
                </el-tooltip>
                <el-tooltip content="复制值" placement="top">
                  <el-icon class="action-btn" @click="handleCopyValue(child.value)">
                    <CopyDocument />
                  </el-icon>
                </el-tooltip>
              </span>
            </div>
            <!-- 递归深度限制：只渲染两级直接子节点 -->
            <div v-if="child.isExpanded && child.children.length" class="node-children nested">
              <!-- 深层节点简化展示 -->
              <div v-for="gc in child.children" :key="gc.path" class="child-node">
                <div class="node-row">
                  <span class="node-arrow-placeholder" />
                  <span class="node-key">{{ gc.key }}</span>
                  <span class="node-sep">:</span>
                  <span v-if="gc.type === 'object' || gc.type === 'array'" class="node-summary">
                    {{ gc.type === 'array' ? '[' + gc.size + ']' : '{' + gc.size + '}' }}
                  </span>
                  <span v-else class="node-value" :class="gc.type">{{ gc.displayValue }}</span>
                  <span class="node-actions" @click.stop>
                    <el-tooltip content="复制路径" placement="top">
                      <el-icon class="action-btn" @click="handleCopyPath(gc.path)" :size="14">
                        <DocumentCopy />
                      </el-icon>
                    </el-tooltip>
                  </span>
                </div>
              </div>
              <div v-if="child.children.length > 10" class="more-hint">...还有更多</div>
            </div>
          </div>
        </div>
      </li>
    </ul>
    <div v-if="!treeNodes.length" class="empty-hint">
      <el-empty description="暂无数据" />
    </div>
  </div>
</template>

<style scoped>
.json-tree {
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 13px;
  line-height: 1.6;
}
.tree-list, .tree-list ul {
  list-style: none;
  padding: 0;
  margin: 0;
}
.node-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
  cursor: default;
  border-radius: 3px;
  transition: background 0.15s;
}
.node-row:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}
.node-arrow {
  display: inline-flex;
  font-size: 10px;
  width: 14px;
  transition: transform 0.2s;
  color: var(--el-text-color-secondary);
  cursor: pointer;
}
.node-arrow.expanded {
  transform: rotate(90deg);
}
.node-arrow-placeholder {
  width: 14px;
  display: inline-block;
}
.node-key {
  color: #0451a5;
  font-weight: 500;
}
:root.dark .node-key {
  color: #9cdcfe;
}
.node-sep {
  color: var(--el-text-color-regular);
  margin-right: 2px;
}
.node-value {
  word-break: break-all;
}
.node-value.string { color: #a31515; }
.node-value.number { color: #098658; }
.node-value.boolean { color: #0000ff; }
.node-value.null { color: #808080; }
:root.dark .node-value.string { color: #ce9178; }
:root.dark .node-value.number { color: #b5cea8; }
:root.dark .node-value.boolean { color: #569cd6; }
:root.dark .node-value.null { color: #808080; }
.node-summary {
  color: var(--el-text-color-secondary);
  font-style: italic;
}
.node-size {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
  background: var(--el-fill-color, #f0f2f5);
  padding: 0 6px;
  border-radius: 8px;
  margin-left: 4px;
}
.node-actions {
  display: none;
  margin-left: auto;
  gap: 2px;
}
.node-row:hover .node-actions {
  display: inline-flex;
}
.action-btn {
  cursor: pointer;
  padding: 2px;
  border-radius: 3px;
  color: var(--el-text-color-secondary);
}
.action-btn:hover {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
.node-children {
  padding-left: 20px;
}
.node-children.nested {
  max-height: 300px;
  overflow-y: auto;
}
.more-hint {
  padding: 4px 8px;
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}
.empty-hint {
  padding: 40px 0;
}
</style>
