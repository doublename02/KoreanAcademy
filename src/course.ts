import { z } from 'zod'
import passages from '../content/passages.json'
import level0 from '../content/level-0.json'
import level1 from '../content/level-1.json'
import level2 from '../content/level-2.json'
import level3 from '../content/level-3.json'
import level4 from '../content/level-4.json'
import level5 from '../content/level-5.json'
import level6 from '../content/level-6.json'

const s = z.string().trim().min(1)
const pair = z.tuple([s.regex(/[가-힣]/), s.regex(/[一-鿿]/)])
const schema = z.object({
  id: s,
  title: s,
  pattern: s,
  rule: s,
  tip: s,
  compare: s,
  examples: z.array(pair).length(2),
  words: z.array(pair).length(5),
  q: s,
  options: z
    .array(s)
    .length(3)
    .refine((a) => new Set(a).size === 3),
  why: s,
})
export const stages = [
  '基础入门',
  '初级上',
  '初级下',
  '中级上',
  '中级下',
  '高级上',
  '高级进阶',
]
export const goals = [
  '语序、收音与基础句型',
  '时态、日常会话与请求',
  '复句、敬语与经历',
  '转述、推测与通知阅读',
  '复杂句与数据描述',
  '书面表达与观点论证',
  '长句分析与议论文写作',
]
export const lessons = [
  level0,
  level1,
  level2,
  level3,
  level4,
  level5,
  level6,
].flatMap((items, level) =>
  z
    .array(schema)
    .parse(items)
    .map((item, i) => ({ ...item, level, num: i + 1 })),
)
export type Lesson = (typeof lessons)[number]
export const atLevel = (level: number) =>
  lessons.filter((l) => l.level === level)
export const pad = (n: number) => String(n).padStart(2, '0')
export const label = (n: number) => (n ? 'TOPIK ' + n + ' 级' : '基础入门')
export const minutes = (l: Lesson) => 10 + 5 * Math.floor(l.level / 2)
export const words = [
  ...new Map(
    lessons.flatMap((l) =>
      l.words.map(([ko, zh]) => [ko, { ko, zh, lesson: l }] as const),
    ),
  ).values(),
]
export function shuffle<T>(a: T[]) {
  const result = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export type Question = {
  id: string
  lesson: Lesson
  title: string
  options: string[]
  why: string
  audio?: string
  passage?: string
  translation?: string
  exam?: number
}
export function quiz(l: Lesson): Question[] {
  const base = {
    lesson: l,
    id: l.id,
    title: l.q,
    options: l.options,
    why: l.why,
  }
  const [ko, zh] = l.examples[1]
  return [
    base,
    {
      ...base,
      id: l.id + '-listen',
      title: '听句子，选择对应的中文意思。',
      audio: ko,
      options: [
        zh,
        l.examples[0][1],
        atLevel(l.level)[l.num % 6].examples[0][1],
      ],
      why: ko + ' ' + zh,
    },
    ...l.words.map(([word, meaning], i) => ({
      ...base,
      id: l.id + '-w' + i,
      title: '「' + word + '」是什么意思？',
      options: [meaning, l.words[(i + 1) % 5][1], l.words[(i + 3) % 5][1]],
      why: l.words.map(([k, v]) => k + '（' + v + '）').join('、'),
    })),
  ]
}
export const training: Question[] = z
  .array(
    z.object({
      id: s,
      exam: z.union([z.literal(1), z.literal(2)]),
      kind: z.enum(['阅读', '听力']),
      lesson: s,
      ko: s.regex(/[가-힣]/),
      zh: s.regex(/[一-鿿]/),
      q: s,
      options: z.array(s).length(3),
      why: s,
    }),
  )
  .parse(passages)
  .map((p) => {
    const lesson = lessons.find((l) => l.id === p.lesson)
    if (!lesson) throw Error('Unknown lesson ' + p.lesson)
    return {
      id: p.id,
      lesson,
      exam: p.exam,
      title: p.q,
      why: p.why,
      translation: p.zh,
      options: p.options,
      ...(p.kind === '听力' ? { audio: p.ko } : { passage: p.ko }),
    }
  })
export const questions = [...lessons.flatMap(quiz), ...training]
export const dayQuotes = [
  ['천천히 해도 괜찮아요.', '慢慢来也没关系。'],
  ['시작이 반이에요.', '开始就是成功的一半。'],
  ['오늘도 힘내세요!', '今天也加油！'],
  ['매일 조금씩 배워요.', '每天学一点。'],
  ['실수해도 괜찮아요.', '犯错也没关系。'],
  ['우리 같이 공부해요.', '我们一起学习吧。'],
  ['꾸준히 하면 늘어요.', '坚持下去就会进步。'],
]
