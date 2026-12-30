import { describe, it, expect, vi, afterEach } from 'vitest'
import { lessons, questions, atLevel, words } from '../src/course'
import {
  encode,
  merge,
  backup,
  stats,
  sync,
  day,
  type Activity,
} from '../src/progress'

const event = (type: Activity['type'], value = 'yes', at = 1): Activity => ({
  id: crypto.randomUUID(),
  date: day(),
  key: 'l0-1',
  type,
  at,
  value,
})
describe('curriculum', () => {
  it('has seven stages starting after Hangul', () => {
    expect(lessons[0].title).toContain('语序')
    for (let i = 0; i < 7; i++)
      expect(atLevel(i).length).toBeGreaterThanOrEqual(6)
    expect(words.length).toBeGreaterThan(180)
  })
  it('has unique lesson and question ids', () => {
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length)
  })
  it('has distinct choices, a correct answer, and explanations', () => {
    for (const q of questions) {
      expect(new Set(q.options).size, q.title).toBe(3)
      expect(q.options[0]).toBeTruthy()
      expect(q.why).toBeTruthy()
    }
  })
})
describe('progress', () => {
  it('combines devices without counting duplicates', () => {
    const a = event('pass'),
      b = event('answer', 'no', 2),
      c = event('answer', 'yes', 3)
    const both = merge([b, a], [a, c])
    expect(both).toEqual([a, b, c])
    expect(stats([a, b]).errors.size).toBe(1)
    expect(stats(both)).toMatchObject({
      correct: 1,
      attempts: 2,
      errors: new Set(),
      done: new Set(['l0-1']),
    })
  })
  it('rejects conflicts and unsupported imports', () => {
    const a = event('word')
    expect(() => merge([a], [{ ...a, value: 'no' }])).toThrow()
    expect(() => backup.parse({ version: 2, events: [] })).toThrow()
    expect(() =>
      backup.parse({ version: 1, events: [{ ...a, token: 'oops' }] }),
    ).toThrow()
    expect(backup.parse(JSON.parse(encode([a]))).events).toEqual([a])
  })
})
describe('sync', () => {
  const c = { repo: 'test/study', token: 'mock' }
  const meta = (privateRepo = true) =>
    Response.json({ private: privateRepo, full_name: c.repo })
  const data = (a: Activity[]) =>
    Response.json({ encoding: 'base64', content: btoa(encode(a)), sha: 'test' })
  afterEach(() => {
    vi.unstubAllGlobals()
  })
  it('refuses public repositories', async () => {
    const request = vi.fn().mockResolvedValueOnce(meta(false))
    vi.stubGlobal('fetch', request)
    await expect(sync(c, [event('pass')])).rejects.toThrow('私有')
    expect(request).toHaveBeenCalledTimes(1)
  })
  it('does not replace unrecognized remote files', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(meta())
      .mockResolvedValueOnce(
        Response.json({ encoding: 'base64', sha: 'a', content: btoa('{}') }),
      )
    vi.stubGlobal('fetch', request)
    await expect(sync(c, [])).rejects.toThrow('校验')
    expect(request).toHaveBeenCalledTimes(2)
  })
  it('re-reads conflicts and writes merged Chinese and Korean text', async () => {
    const local = event('writing', '你好 안녕', 2),
      remote = event('pass')
    const request = vi
      .fn()
      .mockResolvedValueOnce(meta())
      .mockResolvedValueOnce(data([]))
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(meta())
      .mockResolvedValueOnce(data([remote]))
      .mockResolvedValueOnce(Response.json({}))
    vi.stubGlobal('fetch', request)
    expect(await sync(c, [local])).toEqual([remote, local])
    const put = JSON.parse(request.mock.calls[5][1].body)
    expect(put.sha).toBe('test')
    expect(
      new TextDecoder().decode(
        Uint8Array.from(atob(put.content), (c) => c.charCodeAt(0)),
      ),
    ).toBe(encode([remote, local]))
  })
  it('avoids unnecessary writes', async () => {
    const a = event('pass')
    const request = vi
      .fn()
      .mockResolvedValueOnce(meta())
      .mockResolvedValueOnce(data([a]))
    vi.stubGlobal('fetch', request)
    expect(await sync(c, [])).toEqual([a])
    expect(request).toHaveBeenCalledTimes(2)
  })
})
