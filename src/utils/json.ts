import type { ParseResult, TreeNode, TsField } from '@/types'

/**
 * 安全解析 JSON 字符串，返回结构化结果
 */
export function safeParse(input: string): ParseResult {
  try {
    const data = JSON.parse(input)
    return { success: true, data }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    // 提取错误位置
    const posMatch = msg.match(/position\s+(\d+)/i)
    let errorPosition: { line: number; column: number } | undefined
    if (posMatch) {
      const pos = parseInt(posMatch[1], 10)
      const lines = input.slice(0, pos).split('\n')
      errorPosition = { line: lines.length, column: lines[lines.length - 1].length + 1 }
    }
    return { success: false, error: msg, errorPosition }
  }
}

/**
 * 格式化 JSON
 */
export function formatJson(input: string, indentSize = 2, useTabs = false): ParseResult<string> {
  const parsed = safeParse(input)
  if (!parsed.success) {
    return parsed as ParseResult<string>
  }
  const indent = useTabs ? '\t' : ' '.repeat(indentSize)
  try {
    const formatted = JSON.stringify(parsed.data, null, indent)
    return { success: true, data: formatted }
  } catch (e) {
    return { success: false, error: `格式化失败: ${e instanceof Error ? e.message : String(e)}` }
  }
}

/**
 * 压缩 JSON 为单行
 */
export function compressJson(input: string): ParseResult<string> {
  const parsed = safeParse(input)
  if (!parsed.success) {
    return parsed as ParseResult<string>
  }
  try {
    const compressed = JSON.stringify(parsed.data)
    return { success: true, data: compressed }
  } catch (e) {
    return { success: false, error: `压缩失败: ${e instanceof Error ? e.message : String(e)}` }
  }
}

/**
 * 验证 JSON 语法
 */
export function validateJson(input: string): { valid: boolean; error?: string; line?: number; column?: number } {
  const result = safeParse(input)
  if (result.success) {
    return { valid: true }
  }
  return {
    valid: false,
    error: result.error,
    line: result.errorPosition?.line,
    column: result.errorPosition?.column,
  }
}

/**
 * 将 JSON 数据构建为树形结构
 */
export function buildTree(data: unknown, basePath = '$'): TreeNode[] {
  if (data === null) return []
  if (typeof data !== 'object') return []

  const entries = Array.isArray(data)
    ? data.map((val, idx) => [`${idx}`, val] as [string, unknown])
    : Object.entries(data as Record<string, unknown>)

  return entries.map(([key, value]) => nodeFromValue(key, value, `${basePath}.${key}`, Array.isArray(data) ? `[${key}]` : key))
}

function nodeFromValue(key: string, value: unknown, path: string, displayKey: string): TreeNode {
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value as TreeNode['type']

  const node: TreeNode = {
    key: displayKey,
    value,
    type,
    path,
    children: [],
    isExpanded: false,
  }

  if (type === 'object' || type === 'array') {
    const entries = type === 'array'
      ? (value as unknown[]).map((v, i) => [`${i}`, v] as [string, unknown])
      : Object.entries(value as Record<string, unknown>)
    node.children = entries.map(([k, v]) => nodeFromValue(k, v, `${path}.${k}`, k))
    node.size = node.children.length
  }

  return node
}

/**
 * 类型映射：JSON 值 → TS 类型名
 */
function jsonTypeToTs(value: unknown, depth = 0): string {
  if (value === null) return 'any'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'any[]'
    const itemTypes = new Set(value.map(v => jsonTypeToTs(v, depth + 1)))
    const merged = itemTypes.size === 1 ? [...itemTypes][0] : `(${[...itemTypes].join(' | ')})`
    return `${merged}[]`
  }
  switch (typeof value) {
    case 'string': return 'string'
    case 'number': return 'number'
    case 'boolean': return 'boolean'
    case 'object': {
      if (depth > 10) return 'Record<string, any>'
      return generateInterfaceFromObject(value as Record<string, unknown>, '', depth).map(f => `${f.name}: ${f.type}`).join('; ')
        .replace(/; /g, ';\n  ')
    }
    default: return 'any'
  }
}

/**
 * 从对象生成 TS interface 定义
 */
export function generateInterface(input: string): ParseResult<string> {
  const parsed = safeParse(input)
  if (!parsed.success) return parsed as ParseResult<string>

  try {
    const data = parsed.data
    if (data === null || typeof data !== 'object') {
      return { success: false, error: '根值必须是对象或数组才能生成 interface' }
    }

    const rootName = 'RootObject'
    const fields = Array.isArray(data)
      ? [{ name: 'items', type: jsonTypeToTs(data), required: true }]
      : generateInterfaceFromObject(data as Record<string, unknown>, rootName, 0)

    const interfaces = extractInterfaces(fields, rootName)
    return { success: true, data: interfaces }
  } catch (e) {
    return { success: false, error: `生成类型失败: ${e instanceof Error ? e.message : String(e)}` }
  }
}

function generateInterfaceFromObject(
  obj: Record<string, unknown>,
  _parentName: string,
  _depth: number
): TsField[] {
  return Object.entries(obj).map(([name, value]) => {
    const field: TsField = { name, type: '', required: true }
    if (value === null) {
      field.type = 'any'
    } else if (Array.isArray(value)) {
      if (value.length === 0) {
        field.type = 'any[]'
      } else {
        const types = value.map(v => jsonTypeToTs(v, _depth + 1))
        const unique = [...new Set(types)]
        const itemType = unique.length === 1 ? unique[0] : `(${unique.join(' | ')})`
        field.type = `${itemType}[]`
      }
    } else if (typeof value === 'object') {
      const childFields = generateInterfaceFromObject(value as Record<string, unknown>, name, _depth + 1)
      field.children = childFields
      field.type = name.charAt(0).toUpperCase() + name.slice(1) + 'Type'
    } else {
      field.type = jsonTypeToTs(value)
    }
    return field
  })
}

function extractInterfaces(fields: TsField[], parentName: string): string {
  const defs: string[] = []
  const seenNames = new Set<string>()

  function collect(fs: TsField[], prefix: string) {
    const hasChildren = fs.some(f => f.children)
    if (!hasChildren) return

    const lines = [`export interface ${prefix} {`]
    for (const f of fs) {
      const opt = f.required ? '' : '?'
      const desc = f.description ? `\n  /** ${f.description} */` : ''
      if (desc) lines.push(desc)
      lines.push(`  ${f.name}${opt}: ${f.type}`)
      if (f.children && !seenNames.has(f.type)) {
        seenNames.add(f.type)
        collect(f.children, f.type)
      }
    }
    lines.push('}')
    defs.push(lines.join('\n'))
  }

  collect(fields, parentName)
  return defs.join('\n\n')
}
