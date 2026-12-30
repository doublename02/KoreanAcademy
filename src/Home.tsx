import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  BookOpen,
  Moon,
  Sun,
  PenLine,
  RefreshCcw,
  Headphones,
  Bookmark,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import {
  atLevel,
  dayQuotes,
  label,
  lessons,
  minutes,
  pad,
  stages,
} from './course'
import { day, type Stats } from './progress'
import { Speak, type Props } from './shared'

function Week({ stats }: { stats: Stats }) {
  const [shift, setShift] = useState(0)
  const now = new Date()
  const date = (delta: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta)
  const days = Array.from({ length: 7 }, (_, i) =>
    date(i - ((now.getDay() + 6) % 7) + shift * 7),
  )
  let streak = 0
  const offset = stats.days.has(day()) ? 0 : 1
  while (stats.days.has(day(date(-streak - offset)))) streak++
  return (
    <section className="card week">
      <div className="row">
        <h2>
          {shift
            ? days[0].getMonth() + 1 + ' 月 ' + days[0].getDate() + ' 日起'
            : '本周学习'}
        </h2>
        <div className="line arrows">
          <button
            className="icon"
            aria-label="上一周"
            onClick={() => setShift(shift - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="下一周"
            disabled={shift === 0}
            onClick={() => setShift(shift + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="days">
        {days.map((d, i) => (
          <div key={i} className={day(d) === day() ? 'today' : ''}>
            <span>{'一二三四五六日'[i]}</span>
            <b
              title={day(d)}
              className={stats.days.has(day(d)) ? 'studied' : ''}
            >
              {stats.days.has(day(d)) ? <Check /> : d.getDate()}
            </b>
          </div>
        ))}
      </div>
      <div className="weekstats">
        <div>
          <strong>
            <Flame fill="#ff934c" color="#ff934c" />
            {streak} <small>天</small>
          </strong>
          连续学习
        </div>
        <div>
          <strong>
            <BookOpen color="#5583f6" />
            {stats.done.size} <small>课</small>
          </strong>
          累计完成
        </div>
      </div>
    </section>
  )
}
const artwork = ['🌱', '📘', '✏️', '🎧', '📚', '💡', '🏆']
export function Home({
  stats,
  save,
  dark,
  toggle,
}: Props & { dark: boolean; toggle: () => void }) {
  const current =
    lessons.find((l) => l.id === stats.latest && !stats.done.has(l.id)) ||
    lessons.find((l) => !stats.done.has(l.id)) ||
    lessons[0]
  const now = new Date()
  const [ko, zh] = dayQuotes[now.getDay()]
  const saved = stats.stars.has(ko)
  return (
    <>
      <header className="welcome">
        <div>
          <div className="line">
            <h1 lang="ko">안녕하세요!</h1>
            <span className="wave">👋</span>
          </div>
          <p>今天也一起学韩语吧！</p>
        </div>
        <div className="line utilities">
          <span className="date">
            <CalendarDays />
            {now.toLocaleDateString('zh-CN', {
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </span>
          <button
            className="icon"
            aria-label={dark ? '切换浅色' : '切换深色'}
            onClick={toggle}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <Link to="/settings" aria-label="个人设置">
            <img src="tiger.svg" width="42" alt="" />
          </Link>
        </div>
      </header>
      <div className="dashboard">
        <section className="hero">
          <div className="hero-label">
            <BookOpen />
            今日课程
          </div>
          <h2>{current.title}</h2>
          <div className="line meta">
            <span>
              {label(current.level)} · 第 {pad(current.num)} 课
            </span>
            <i />
            <Clock3 />
            {minutes(current)} 分钟
          </div>
          <Link className="primary" to={'/lesson/' + current.id}>
            {stats.done.size === lessons.length
              ? '重新学习'
              : stats.latest || stats.done.size
                ? '继续学习'
                : '开始学习'}
            <ArrowRight />
          </Link>
        </section>
        <Week stats={stats} />
        <section className="card path">
          <div className="row">
            <h2>学习路线</h2>
            <Link className="link" to={'/courses/' + current.level}>
              全部课程
              <ChevronRight />
            </Link>
          </div>
          {stages.map((title, i) => {
            const course = atLevel(i),
              done = course.filter((l) => stats.done.has(l.id)).length
            return (
              <Link className="stage" to={'/courses/' + i} key={i}>
                <span className={'art a' + i}>{artwork[i]}</span>
                <div className="grow">
                  <div className="row">
                    <div className="line">
                      <b>{i ? label(i) : title}</b>
                      {i > 0 && <small>{title}</small>}
                      {i === current.level && done < course.length && (
                        <span className="tag">当前阶段</span>
                      )}
                    </div>
                    <small>
                      {done} / {course.length} 课
                    </small>
                  </div>
                  <progress
                    aria-label={title}
                    max={course.length}
                    value={done}
                  />
                </div>
                <ChevronRight />
              </Link>
            )
          })}
        </section>
        <aside className="extras">
          <section className="daily">
            <div className="row">
              <h2>每日一句</h2>
              <button
                className="icon"
                aria-label={saved ? '取消收藏' : '收藏句子'}
                onClick={() => save('star', ko, saved ? 'no' : 'yes')}
              >
                <Bookmark fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div className="line">
              <strong lang="ko">{ko}</strong>
              <Speak ko={ko} />
            </div>
            <p>{zh}</p>
          </section>
          <section className="card quick">
            <h2>快捷练习</h2>
            <Link to="/practice">
              <PenLine />
              专项练习
              <ChevronRight />
            </Link>
            <Link to="/review">
              <RefreshCcw />
              错题复习<small>{stats.errors.size} 题</small>
              <ChevronRight />
            </Link>
            <Link to="/topik">
              <Headphones />
              TOPIK 训练
              <ChevronRight />
            </Link>
          </section>
        </aside>
      </div>
    </>
  )
}
export function Goal({ stats }: { stats: Stats }) {
  return (
    <Link to="/courses" className="goal">
      <span className="line">
        <Target />
        学习目标
      </span>
      <b>TOPIK 6 级</b>
      <div className="row">
        <progress value={stats.done.size} max={lessons.length} />
        <small>{Math.floor((100 * stats.done.size) / lessons.length)}%</small>
      </div>
    </Link>
  )
}
export function Saved({ stats, save }: Props) {
  return (
    <>
      <header className="pageTitle">
        <h1>我的收藏</h1>
      </header>
      <section className="panel">
        {!stats.stars.size && <p>在课程或每日一句中点击收藏，方便以后回顾。</p>}
        {[...stats.stars].map((key) => {
          const l = lessons.find((l) => l.id === key)
          const quote = dayQuotes.find((d) => d[0] === key)
          return (
            <div className="word" key={key}>
              {l ? (
                <Link className="grow" to={'/lesson/' + key}>
                  {l.title} · {l.pattern}
                </Link>
              ) : (
                <>
                  <div className="grow">{quote?.join('　')}</div>
                  <Speak ko={key} />
                </>
              )}
              <button className="chip" onClick={() => save('star', key, 'no')}>
                取消收藏
              </button>
            </div>
          )
        })}
      </section>
    </>
  )
}
export function Logo() {
  return (
    <Link className="brand" to="/">
      <img width="40" alt="" src="mark.svg" />
      <span>
        Korean
        <br />
        Academy
      </span>
    </Link>
  )
}
