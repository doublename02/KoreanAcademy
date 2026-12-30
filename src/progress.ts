import { z } from 'zod'
import Dexie, { type Table } from 'dexie'

export function day(d = new Date()) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}
const action = z.strictObject({
  id: z.string().uuid(),
  at: z.number().int().nonnegative(),
  date: z.iso.date(),
  type: z.enum(['pass', 'answer', 'word', 'star', 'writing', 'start']),
  key: z.string().min(1).max(120),
  value: z.string().max(5000),
})
export const backup = z.strictObject({
  version: z.literal(1),
  events: z.array(action),
})
export type Activity = z.infer<typeof action>
export type Save = (type: Activity['type'], key: string, value?: string) => void

const db = new Dexie('KoreanAcademy-v1')
db.version(1).stores({ events: 'id' })
const table: Table<Activity, string> = db.table('events')
export const load = () => table.toArray()
export const saveAll = (events: Activity[]) => table.bulkPut(events)
export function merge(...groups: Activity[][]) {
  const records = new Map<string, Activity>()
  for (const item of groups.flat()) {
    const previous = records.get(item.id)
    if (previous && JSON.stringify(previous) !== JSON.stringify(item))
      throw Error('同一记录有不同版本，已停止合并。')
    records.set(item.id, item)
  }
  return [...records.values()].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  )
}
export function stats(events: Activity[]) {
  const done = new Set<string>(),
    errors = new Set<string>(),
    known = new Set<string>(),
    stars = new Set<string>(),
    days = new Set<string>()
  let attempts = 0,
    correct = 0,
    latest = ''
  const drafts = new Map<string, string>()
  for (const a of events) {
    if (a.type !== 'star') days.add(a.date)
    switch (a.type) {
      case 'start':
        latest = a.key
        break
      case 'pass':
        done.add(a.key)
        break
      case 'word':
        if (a.value === 'yes') known.add(a.key)
        else known.delete(a.key)
        break
      case 'star':
        if (a.value === 'yes') stars.add(a.key)
        else stars.delete(a.key)
        break
      case 'answer':
        attempts++
        if (a.value === 'yes') {
          correct++
          errors.delete(a.key)
        } else errors.add(a.key)
        break
      case 'writing':
        drafts.set(a.key, a.value)
        break
    }
  }
  return { done, errors, known, stars, days, attempts, correct, latest, drafts }
}
export type Stats = ReturnType<typeof stats>
export function encode(events: Activity[]) {
  return JSON.stringify(backup.parse({ version: 1, events }))
}
export type Connection = { repo: string; token: string }
export async function sync(
  { repo, token }: Connection,
  local: Activity[],
  retry = true,
): Promise<Activity[]> {
  if (
    !/^[a-zA-Z0-9-]+\/[\w.-]+$/.test(repo) ||
    ['.', '..'].includes(repo.split('/')[1]) ||
    !token.trim()
  )
    throw Error('检查仓库名和访问令牌。')
  const base = 'https://api.github.com/repos/' + repo
  const request = (path = '', method = 'GET', body?: string) =>
    fetch(base + path, {
      method,
      body,
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
      },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
  const meta = await request()
  if (!meta.ok) throw Error('无法访问仓库，请检查仓库名和令牌权限。')
  const info = await meta.json()
  if (
    info.private !== true ||
    info.full_name?.toLowerCase() !== repo.toLowerCase()
  )
    throw Error('仅允许同步到指定的私有仓库。')
  const file = '/contents/korean-academy-progress.json'
  const result = await request(file)
  if (!result.ok && result.status !== 404)
    throw Error('读取进度失败，请确认私有仓库已用 README 初始化。')
  let sha: string | undefined
  let remote: Activity[] = []
  if (result.ok) {
    const data = await result.json()
    if (!data.sha || data.encoding !== 'base64' || !data.content)
      throw Error('文件过大或内容异常，已暂停同步。')
    sha = data.sha
    try {
      const bytes = Uint8Array.from(atob(data.content), (c) => c.charCodeAt(0))
      remote = backup.parse(JSON.parse(new TextDecoder().decode(bytes))).events
    } catch {
      throw Error('云端文件校验失败，未覆盖原文件。')
    }
  }
  const merged = merge(remote, local)
  if (merged.length === remote.length && sha) return merged
  const bytes = new TextEncoder().encode(encode(merged))
  if (bytes.length > 1000000) throw Error('记录超过 1 MB，请导出本地备份。')
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  const put = await request(
    file,
    'PUT',
    JSON.stringify({
      message: 'Sync Korean Academy progress',
      sha,
      content: btoa(binary),
    }),
  )
  if (retry && [409, 422].includes(put.status))
    return sync({ repo, token }, local, false)
  if (!put.ok) throw Error('未能写入，检查 Contents 读写权限及仓库状态。')
  return merged
}
