import { useState, type ReactNode } from 'react'
import {
  Volume2,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  RotateCcw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { shuffle, type Question } from './course'
import type { Stats, Save } from './progress'

export type Props = { stats: Stats; save: Save }
export function Title({
  name,
  sub,
  children,
}: {
  name: string
  sub: string
  children?: ReactNode
}) {
  return (
    <header className="pageTitle">
      <div>
        <h1>{name}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </header>
  )
}
export function Speak({ ko }: { ko: string }) {
  const [error, setError] = useState(false)
  function speak() {
    if (!window.speechSynthesis) return setError(true)
    const text = new SpeechSynthesisUtterance(ko)
    text.lang = 'ko-KR'
    text.rate = 0.85
    text.onerror = (e) => {
      if (!['interrupted', 'canceled'].includes(e.error)) setError(true)
    }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(text)
  }
  return (
    <>
      <button
        className="icon sound"
        onClick={speak}
        aria-label="朗读韩语"
        title="朗读韩语"
      >
        <Volume2 size={19} />
      </button>
      {error && <small role="alert">无法朗读，请安装韩语语音包。</small>}
    </>
  )
}
export function Quiz({
  items,
  save,
  finish,
  ends,
}: {
  items: Question[]
  save: Save
  finish?: () => void
  ends?: ReactNode
}) {
  const [list, setList] = useState(() => items)
  const [i, setI] = useState(0)
  const [wrong, setWrong] = useState<Question[]>([])
  const [choice, pick] = useState('')
  const [options, setOptions] = useState(() => shuffle(list[0]?.options || []))
  const q = list[i]
  function reset(batch: Question[]) {
    setList(batch)
    setI(0)
    setWrong([])
    pick('')
    setOptions(shuffle(batch[0].options))
  }
  if (!q)
    return (
      <section className="panel center">
        <CheckCircle2 className="mx-auto text-blue-500" size={40} />
        <h2>
          {wrong.length
            ? '本轮答对 ' +
              (list.length - wrong.length) +
              ' / ' +
              list.length +
              ' 题'
            : '本轮全部答对！'}
        </h2>
        {wrong.length ? (
          <button className="primary" onClick={() => reset(wrong)}>
            <RotateCcw />
            重练错题
          </button>
        ) : (
          ends || (
            <button className="primary" onClick={() => reset(shuffle(items))}>
              再练一次
            </button>
          )
        )}
      </section>
    )
  const right = q.options[0]
  return (
    <section className="panel quiz">
      <div className="row">
        <h2>{finish ? '随堂练习' : '专项练习'}</h2>
        <b>
          {i + 1} / {list.length}
        </b>
      </div>
      {q.passage && (
        <p className="example leading-loose text-base" lang="ko">
          {q.passage}
        </p>
      )}
      <h3>{q.title}</h3>
      {q.audio && (
        <div className="line">
          <Speak ko={q.audio} />
          <details>
            <summary>查看听力原文</summary>
            <span lang="ko">{q.audio}</span>
          </details>
        </div>
      )}
      {options.map((v, n) => (
        <button
          className={
            'option ' +
            (choice ? (v === right ? 'good' : v === choice ? 'bad' : '') : '')
          }
          key={v}
          disabled={!!choice}
          onClick={() => {
            pick(v)
            save('answer', q.id, v === right ? 'yes' : 'no')
            if (v !== right) setWrong([...wrong, q])
          }}
        >
          <b>{'ABCD'[n]}</b>
          {v}
        </button>
      ))}
      {choice && (
        <div aria-live="polite">
          {q.translation && <p className="mt-5">{q.translation}</p>}
          <p className="feedback">
            <strong>
              {choice === right
                ? '回答正确！'
                : '正确答案为「' + right + '」。'}
            </strong>{' '}
            {q.why}
          </p>
          <div className="row">
            <Link className="link" to={'/lesson/' + q.lesson.id}>
              <BookOpen />
              查看课程
            </Link>
            <button
              className="primary"
              onClick={() => {
                if (i + 1 === list.length && !wrong.length) finish?.()
                setI(i + 1)
                pick('')
                setOptions(shuffle(list[i + 1]?.options || []))
              }}
            >
              {i + 1 === list.length
                ? finish && !wrong.length
                  ? '完成课程'
                  : '查看结果'
                : '下一题'}
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
