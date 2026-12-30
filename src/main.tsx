import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  HashRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useParams,
  useLocation,
} from 'react-router-dom'
import {
  Bookmark,
  BookOpen,
  BookMarked,
  Cloud,
  CloudCheck,
  FileText,
  House,
  Menu,
  PenLine,
  RotateCcw,
  Settings,
  Upload,
  Download,
  X,
  GraduationCap,
} from 'lucide-react'
import { Course, LessonView, Library, Practice } from './Learn'
import { Home, Goal, Logo, Saved } from './Home'
import { Title, type Props } from './shared'
import { lessons } from './course'
import {
  backup,
  day,
  encode,
  load,
  merge,
  saveAll,
  stats,
  sync,
  type Connection,
  type Activity,
  type Save,
} from './progress'
import '@fontsource-variable/nunito/wght.css'
import '@fontsource/noto-sans-kr/korean-800.css'
import './styles.css'

function Lesson(props: Props) {
  const { id } = useParams()
  const l = lessons.find((l) => l.id === id)
  useEffect(() => {
    if (l && !props.stats.done.has(l.id)) props.save('start', l.id)
  }, [id])
  return l ? (
    <LessonView key={id} {...props} l={l} />
  ) : (
    <Navigate to="/courses" />
  )
}
const links = [
  ['/', '学习首页', House],
  ['/courses', '课程路线', BookOpen],
  ['/vocab', '词汇库', BookMarked],
  ['/grammar', '语法库', FileText],
  ['/practice', '专项练习', PenLine],
  ['/review', '错题复习', RotateCcw],
  ['/topik', 'TOPIK 训练', GraduationCap],
  ['/saved', '我的收藏', Bookmark],
] as const
function App() {
  const [events, set] = useState<Activity[]>([])
  const records = useRef<Activity[]>([])
  const [ready, init] = useState(false)
  const [problem, warn] = useState('')
  const [message, notify] = useState('')
  const [connection, connect] = useState<Connection>()
  const [syncText, status] = useState('仅保存在本机')
  const [pending, busy] = useState(false)
  const [dark, setDark] = useState(localStorage.getItem('ka-theme') === 'dark')
  const [menu, open] = useState(false)
  const { pathname } = useLocation()
  const model = stats(events)
  const [repo, setRepo] = useState('doublename02/KoreanAcademy-Progress')
  const [token, setToken] = useState('')
  const active = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const toggle = () => {
    localStorage.setItem('ka-theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }
  function add(items: Activity[]) {
    const next = merge(records.current, items)
    if (next.length === records.current.length) return
    records.current = next
    set(next)
    saveAll(items).catch(() => warn('本机写入失败，请在设置中导出进度备份。'))
  }
  const save: Save = (type, key, value = '') =>
    add([
      {
        id: crypto.randomUUID(),
        at: Date.now(),
        date: day(),
        type,
        key,
        value,
      },
    ])
  useEffect(() => {
    load()
      .then((rows) => {
        records.current = merge(rows)
        set(records.current)
      })
      .catch(() => warn('无法读取本机进度，请检查浏览器存储权限。'))
      .finally(() => init(true))
  }, [])
  useEffect(() => {
    open(false)
    window.scrollTo(0, 0)
  }, [pathname])
  const last = useRef<Activity[]>([])
  async function runSync(c: Connection) {
    if (active.current) return
    window.clearTimeout(timer.current)
    active.current = true
    busy(true)
    status('正在同步…')
    const sent = records.current
    try {
      const both = await sync(c, sent)
      add(both)
      last.current =
        both.length === records.current.length ? records.current : sent
      connect(c)
      setToken('')
      status('已同步至 GitHub')
    } catch (e) {
      status('同步失败')
      notify(e instanceof Error ? e.message : '连接失败，请重试。')
    } finally {
      active.current = false
      busy(false)
    }
  }
  useEffect(() => {
    if (
      connection &&
      !pending &&
      events !== last.current &&
      syncText !== '同步失败'
    ) {
      status('等待同步')
      timer.current = window.setTimeout(() => runSync(connection), 3500)
      return () => window.clearTimeout(timer.current)
    }
  }, [events, connection, pending])
  function download() {
    const url = URL.createObjectURL(
      new Blob([encode(events)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'korean-academy-progress-' + day() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const props = { stats: model, save }
  return (
    <div className={'shell ' + (dark ? 'dark' : '')}>
      <div className="mobileBar">
        <Logo />
        <button
          aria-label="展开菜单"
          className="icon"
          onClick={() => open(true)}
        >
          <Menu />
        </button>
      </div>
      {menu && (
        <button
          className="backdrop"
          aria-label="收起菜单"
          onClick={() => open(false)}
        />
      )}
      <aside className={'sidebar ' + (menu ? 'open' : '')}>
        <div className="row">
          <Logo />
          <button
            aria-label="关闭菜单"
            className="icon close"
            onClick={() => open(false)}
          >
            <X />
          </button>
        </div>
        <nav onClick={() => open(false)}>
          {links.map(([to, name, Icon], i) => (
            <div key={to}>
              {i === 4 && <hr />}
              <NavLink
                to={to}
                className={({ isActive }) =>
                  isActive || (i === 1 && pathname.startsWith('/lesson/'))
                    ? 'active'
                    : ''
                }
              >
                <Icon />
                {name}
                {i === 5 && model.errors.size > 0 && (
                  <small>{model.errors.size}</small>
                )}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="bottom">
          <Goal stats={model} />
          <NavLink to="/settings">
            <Settings />
            设置
          </NavLink>
          <Link className="syncLink" to="/settings">
            {connection ? <CloudCheck /> : <Cloud />}
            {syncText}
          </Link>
        </div>
      </aside>
      <main>
        {problem && <p role="alert">{problem}</p>}
        {!ready ? (
          <p>正在读取进度…</p>
        ) : (
          <Routes>
            <Route
              path="/"
              element={<Home {...props} dark={dark} toggle={toggle} />}
            />
            <Route path="/courses/:level?" element={<Course stats={model} />} />
            <Route path="/lesson/:id" element={<Lesson {...props} />} />
            <Route
              path="/vocab"
              element={<Library key="v" {...props} vocab />}
            />
            <Route
              path="/grammar"
              element={<Library key="g" {...props} vocab={false} />}
            />
            <Route path="/saved" element={<Saved {...props} />} />
            {(['practice', 'review', 'topik'] as const).map((mode) => (
              <Route
                key={mode}
                path={'/' + mode}
                element={<Practice key={mode} mode={mode} {...props} />}
              />
            ))}
            <Route
              path="/settings"
              element={
                <div className="reading">
                  <Title name="设置" sub="管理外观与个人学习记录。">
                    <button className="chip" onClick={toggle}>
                      切换{dark ? '浅色' : '深色'}模式
                    </button>
                  </Title>
                  <section className="panel article">
                    <div className="row">
                      <h2>GitHub 进度同步</h2>
                      <b>{syncText}</b>
                    </div>
                    <p>
                      课程公开，学习记录只写入你指定的私有仓库。连接后先合并记录，再自动上传变化。换设备时连接同一仓库即可。离开前请确认同步完成。
                    </p>
                    {!connection ? (
                      <>
                        <ol className="instructions">
                          <li>
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href="https://github.com/doublename02/KoreanAcademy-Progress"
                            >
                              查看已创建的私有进度仓库
                            </a>
                            。如使用其他仓库，须为已初始化的私有仓库。
                          </li>
                          <li>
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href="https://github.com/settings/personal-access-tokens/new?name=KoreanAcademy-Sync&amp;contents=write"
                            >
                              创建细粒度令牌
                            </a>
                            ，仅选择进度仓库，赋予 Contents
                            读写权限。请勿把令牌发给任何人。令牌只在当前页面内存中使用，刷新后需重新连接。
                          </li>
                        </ol>
                        <label>
                          私有仓库
                          <input
                            autoCapitalize="none"
                            className="field"
                            value={repo}
                            onChange={(e) => setRepo(e.target.value)}
                            placeholder="用户名/仓库名"
                          />
                        </label>
                        <label>
                          访问令牌
                          <input
                            type="password"
                            className="field"
                            autoComplete="off"
                            placeholder="仅在此处输入，请勿放入公开仓库"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                          />
                        </label>
                        <button
                          className="primary"
                          disabled={pending || !token.trim()}
                          onClick={() => {
                            notify('')
                            runSync({ repo: repo.trim(), token: token.trim() })
                          }}
                        >
                          连接并同步
                        </button>
                      </>
                    ) : (
                      <>
                        <p>{connection.repo}</p>
                        <div className="line">
                          <button
                            className="primary"
                            disabled={pending}
                            onClick={() => {
                              notify('')
                              runSync(connection)
                            }}
                          >
                            立即同步
                          </button>
                          <button
                            className="chip"
                            disabled={pending}
                            onClick={() => {
                              connect(undefined)
                              status('仅保存在本机')
                              notify('')
                            }}
                          >
                            断开连接
                          </button>
                        </div>
                      </>
                    )}
                    {message && <p role="status">{message}</p>}
                  </section>
                  <section className="panel article">
                    <h2>本机备份</h2>
                    <p>
                      本机记录保存在当前浏览器。导入时合并记录，保留已有数据。备份包含写作草稿，请妥善保管。
                    </p>
                    <div className="line flex-wrap">
                      <button className="chip" onClick={download}>
                        <Download />
                        导出 JSON
                      </button>
                      <label className="chip file">
                        <Upload />
                        导入备份
                        <input
                          className="sr-only"
                          type="file"
                          accept=".json"
                          onChange={async (e) => {
                            const f = e.target.files?.[0]
                            e.target.value = ''
                            if (!f) return
                            try {
                              const rows = backup.parse(
                                JSON.parse(await f.text()),
                              ).events
                              add(rows)
                              notify('本机备份已合并。')
                            } catch {
                              notify('无法合并，请检查备份文件与版本。')
                            }
                          }}
                        />
                      </label>
                    </div>
                  </section>
                </div>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <App />
  </HashRouter>,
)
