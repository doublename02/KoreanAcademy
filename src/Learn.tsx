import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  ChevronRight,
  Star,
  Search,
  CheckCircle2,
  Headphones,
  PenLine,
} from 'lucide-react'
import { Title, Speak, Quiz, type Props } from './shared'
import {
  lessons,
  questions,
  atLevel,
  words,
  quiz,
  pad,
  label,
  stages,
  goals,
  shuffle,
  type Lesson,
} from './course'

function Words({ list, save, stats }: { list: string[][] } & Props) {
  return (
    <div>
      {list.map(([ko, zh]) => (
        <div className="word" key={ko}>
          <span lang="ko">{ko}</span>
          <Speak ko={ko} />
          <span className="grow">{zh}</span>
          <button
            className={'chip ' + (stats.known.has(ko) ? 'selected' : '')}
            onClick={() => save('word', ko, stats.known.has(ko) ? 'no' : 'yes')}
          >
            <Check />
            {stats.known.has(ko) ? '已掌握' : '掌握'}
          </button>
        </div>
      ))}
    </div>
  )
}
export function Course({ stats }: { stats: Props['stats'] }) {
  const n = Number(useParams().level) || 0
  const level = stages[n] ? n : 0
  return (
    <>
      <Title
        name="课程路线"
        sub="从第一句话到六级表达，按顺序学习或自由选课。"
      />
      <div className="tabs">
        {stages.map((_, i) => (
          <Link
            key={i}
            className={i === level ? 'selected' : ''}
            to={'/courses/' + i}
          >
            {label(i)}
          </Link>
        ))}
      </div>
      <section className="panel">
        <h2>{stages[level]}</h2>
        <p>{goals[level]}</p>
        {atLevel(level).map((l) => (
          <Link className="courseLine" key={l.id} to={'/lesson/' + l.id}>
            {stats.done.has(l.id) ? (
              <CheckCircle2 className="text-green-600" />
            ) : (
              <Circle />
            )}
            <span>第 {pad(l.num)} 课</span>
            <b>{l.title}</b>
            <small>{l.pattern}</small>
            <ChevronRight />
          </Link>
        ))}
      </section>
    </>
  )
}
export function LessonView({ l, ...props }: Props & { l: Lesson }) {
  const next = lessons[lessons.indexOf(l) + 1]
  const { save, stats } = props
  const star = stats.stars.has(l.id)
  return (
    <article className="reading">
      <div className="row mb-5">
        <Link className="link" to={'/courses/' + l.level}>
          <ArrowLeft />
          {label(l.level)} · 第 {pad(l.num)} 课
        </Link>
        <button
          className="chip"
          onClick={() => save('star', l.id, star ? 'no' : 'yes')}
        >
          <Star fill={star ? '#ffbe39' : 'none'} />
          {star ? '已收藏' : '收藏课程'}
        </button>
      </div>
      <Title
        name={l.title}
        sub={
          stats.done.has(l.id)
            ? '已完成 · 可以随时重练'
            : '完成讲解与练习，答对所有题目后结课。'
        }
      />
      <section className="panel article">
        <h2>{l.pattern}</h2>
        <p>{l.rule}</p>
        {l.examples.map(([ko, zh]) => (
          <div className="example" key={ko}>
            <div>
              <strong lang="ko">{ko}</strong>
              <p>{zh}</p>
            </div>
            <Speak ko={ko} />
          </div>
        ))}
        <h3>对比理解</h3>
        <p>{l.compare}</p>
        <h3>易错提醒</h3>
        <p>{l.tip}</p>
      </section>
      <section className="panel">
        <h2>本课词汇</h2>
        <Words {...props} list={l.words} />
      </section>
      <Quiz
        items={quiz(l)}
        save={save}
        finish={() => save('pass', l.id)}
        ends={
          <Link className="primary" to={next ? '/lesson/' + next.id : '/topik'}>
            {next ? '下一课 · ' + next.title : '进入 TOPIK 训练'}
            <ArrowRight />
          </Link>
        }
      />
    </article>
  )
}
export function Library({ vocab, ...props }: Props & { vocab: boolean }) {
  const [q, setQ] = useState(''),
    [filter, setFilter] = useState(-1),
    [only, setOnly] = useState(false)
  const matches = (l: Lesson, val: string) =>
    (filter === -1 || filter === l.level) && val.includes(q.trim())
  const terms = words.filter(
    (w) =>
      matches(w.lesson, w.ko + w.zh) && (!only || !props.stats.known.has(w.ko)),
  )
  const grammar = lessons.filter(
    (l) =>
      matches(l, l.title + l.pattern + l.rule) &&
      (!only || props.stats.stars.has(l.id)),
  )
  return (
    <>
      <Title
        name={vocab ? '词汇库' : '语法库'}
        sub={
          vocab
            ? '已掌握 ' + props.stats.known.size + ' 个词汇'
            : '按用法查找语法点，展开查看例句。'
        }
      />
      <div className="filters">
        <label className="search">
          <Search />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="输入中文或韩语"
            aria-label="搜索"
          />
        </label>
        <select
          aria-label="筛选阶段"
          value={filter}
          onChange={(e) => setFilter(+e.target.value)}
        >
          <option value={-1}>全部阶段</option>
          {stages.map((_, i) => (
            <option value={i} key={i}>
              {label(i)}
            </option>
          ))}
        </select>
        <button
          className={'chip ' + (only ? 'selected' : '')}
          onClick={() => setOnly(!only)}
        >
          {vocab ? '未掌握' : '已收藏'}
        </button>
      </div>
      <section className="panel">
        {vocab ? (
          <Words {...props} list={terms.map((t) => [t.ko, t.zh])} />
        ) : (
          grammar.map((l) => (
            <details key={l.id} className="entry">
              <summary>
                {l.pattern}　<small>{l.title}</small>
              </summary>
              <p>{l.rule}</p>
              <p>{l.examples[0].join('　')}</p>
              <Link className="link" to={'/lesson/' + l.id}>
                查看课程
                <ArrowRight />
              </Link>
            </details>
          ))
        )}
        {!(vocab ? terms : grammar).length && <p>没有符合条件的内容。</p>}
      </section>
    </>
  )
}
const writing = [
  [
    '온라인 수업의 장점과 단점을 쓰고, 단점을 보완할 방법을 제시하시오.',
    '分析在线课堂的优点与不足，并提出改善办法。',
    '온라인 수업은 장소의 제약이 적은 반면에 소통이 어렵다. 따라서 소규모 토론을 도입할 필요가 있다.',
    '在线课堂受地点限制较少，但沟通困难。因此，有必要引入小组讨论。',
    '先解释灵活性，再举例说明沟通困难。结尾写出谁来组织讨论以及预期效果。',
  ],
  [
    '독서 시간이 줄어드는 원인과 그 해결 방안을 쓰시오.',
    '分析阅读时间减少的原因，提出解决方案。',
    '독서 시간을 늘리기 위해서는 책을 쉽게 접할 수 있는 환경을 조성해야 한다.',
    '为了增加阅读时间，应营造方便接触书籍的环境。',
    '区分原因与现象。每项措施应回应一个原因，例如针对借书不便，延长图书馆开放时间。',
  ],
]
function Writing({ stats, save }: Props) {
  const [i, change] = useState(0)
  const id = 'essay-' + i
  const [draft, setDraft] = useState(stats.drafts.get(id) || '')
  const [ko, zh, ex, trans, hint] = writing[i]
  return (
    <section className="panel article">
      <div className="row">
        <h2>议论文写作</h2>
        <button
          className="link"
          disabled={draft !== (stats.drafts.get(id) || '')}
          onClick={() => {
            change(1 - i)
            setDraft(stats.drafts.get('essay-' + (1 - i)) || '')
          }}
        >
          换一题
        </button>
      </div>
      <h3 lang="ko">{ko}</h3>
      <p>{zh}</p>
      <textarea
        maxLength={5000}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="用韩语写下你的观点…"
        aria-label="韩语作文"
      />
      <div className="row">
        <small>
          {draft.length} 字 ·{' '}
          {draft === (stats.drafts.get(id) || '')
            ? '无未保存的修改'
            : '修改后请先保存'}
        </small>
        <button className="primary" onClick={() => save('writing', id, draft)}>
          保存草稿
        </button>
      </div>
      <details className="entry">
        <summary>查看参考片段与自评提示</summary>
        <p>{ex}</p>
        <p>{trans}</p>
        <p>{hint}</p>
      </details>
    </section>
  )
}
export function Practice({
  mode,
  ...props
}: Props & { mode: 'practice' | 'review' | 'topik' }) {
  const { stats, save } = props
  const review = mode === 'review',
    topik = mode === 'topik'
  const [lvl, setLevel] = useState(topik ? 1 : 0),
    [kind, setKind] = useState(topik ? '阅读' : '综合')
  const [batch, start] = useState<typeof questions>([])
  const [session, reset] = useState(0)
  const errors = questions.filter((q) => stats.errors.has(q.id))
  const range = questions.filter((q) =>
    topik ? q.exam === lvl : !q.exam && q.lesson.level === lvl,
  )
  const pool = review
    ? errors
    : range.filter(
        (q) =>
          kind === '综合' ||
          (kind === '听力'
            ? q.audio
            : kind === '阅读'
              ? q.passage
              : kind === '词汇'
                ? q.id.includes('-w')
                : q.id === q.lesson.id),
      )
  const kinds = topik
    ? ['阅读', '听力', ...(lvl === 2 ? ['写作'] : [])]
    : ['综合', '语法', '词汇', '听力']
  return (
    <div className="reading">
      <Title
        name={review ? '错题复习' : topik ? 'TOPIK 训练' : '专项练习'}
        sub={
          review
            ? '待复习 ' + errors.length + ' 题 · 再次答对后自动移出'
            : topik
              ? '自编分级训练，非官方真题，不模拟 PBT 或 IBT 计分。'
              : '累计作答 ' +
                stats.attempts +
                ' 次 · 答对 ' +
                stats.correct +
                ' 次'
        }
      />
      {!review && (
        <div className="filters">
          <select
            value={lvl}
            aria-label="选择难度"
            onChange={(e) => {
              setLevel(+e.target.value)
              setKind(topik ? '阅读' : '综合')
              start([])
            }}
          >
            {topik ? (
              <>
                <option value={1}>TOPIK I</option>
                <option value={2}>TOPIK II</option>
              </>
            ) : (
              stages.map((_, i) => (
                <option key={i} value={i}>
                  {label(i)}
                </option>
              ))
            )}
          </select>
          <div className="tabs">
            {kinds.map((k) => (
              <button
                key={k}
                className={k === kind ? 'selected' : ''}
                onClick={() => {
                  setKind(k)
                  start([])
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}
      {kind === '写作' ? (
        <Writing {...props} />
      ) : batch.length ? (
        <>
          <Quiz
            key={session}
            items={batch}
            save={save}
            ends={
              <button className="primary" onClick={() => start([])}>
                返回选题
              </button>
            }
          />
          <button className="link" onClick={() => start([])}>
            结束本轮
          </button>
        </>
      ) : (
        <div className="panel center">
          {kind === '听力' ? (
            <Headphones />
          ) : review ? (
            <BookOpen />
          ) : (
            <PenLine />
          )}
          <h2>
            {!pool.length
              ? '暂时没有错题'
              : review
                ? '回顾易错知识点'
                : kind + '训练'}
          </h2>
          <p>
            {pool.length
              ? '本轮 ' +
                Math.min(10, pool.length) +
                ' 题，逐题查看答案与解析。'
              : '完成课程练习后，答错的题目会出现在这里。'}
          </p>
          {pool.length ? (
            <button
              className="primary"
              onClick={() => {
                start(shuffle(pool).slice(0, 10))
                reset(session + 1)
              }}
            >
              开始{review ? '复习' : '练习'}
              <ArrowRight />
            </button>
          ) : (
            <Link className="primary" to="/practice">
              去练习
              <ArrowRight />
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
