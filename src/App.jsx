import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'reminder-todos'

const seedTasks = [
  {
    id: crypto.randomUUID(),
    title: '整理本周待办清单',
    note: '把重要事项拆成今天能推进的小步骤',
    dueAt: new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString().slice(0, 16),
    priority: 'high',
    category: '工作',
    done: false,
    createdAt: Date.now(),
  },
  {
    id: crypto.randomUUID(),
    title: '给健身课设置提醒',
    note: '提前 30 分钟出门',
    dueAt: new Date(Date.now() + 1000 * 60 * 60 * 26).toISOString().slice(0, 16),
    priority: 'medium',
    category: '生活',
    done: false,
    createdAt: Date.now() - 1000,
  },
]

const priorityLabels = {
  high: '重要',
  medium: '普通',
  low: '轻量',
}

const filters = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '未完成' },
  { value: 'today', label: '今天' },
  { value: 'overdue', label: '已逾期' },
  { value: 'done', label: '已完成' },
]

function readTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : seedTasks
  } catch {
    return seedTasks
  }
}

function formatTime(value) {
  if (!value) return '未设置时间'
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function isToday(value) {
  if (!value) return false
  const date = new Date(value)
  const now = new Date()
  return date.toDateString() === now.toDateString()
}

function getTaskState(task) {
  if (task.done) return 'done'
  if (task.dueAt && new Date(task.dueAt).getTime() < Date.now()) return 'overdue'
  if (isToday(task.dueAt)) return 'today'
  return 'active'
}

function App() {
  const [tasks, setTasks] = useState(readTasks)
  const [form, setForm] = useState({
    title: '',
    note: '',
    dueAt: '',
    priority: 'medium',
    category: '个人',
  })
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const stats = useMemo(() => {
    const active = tasks.filter((task) => !task.done)
    return {
      total: tasks.length,
      active: active.length,
      today: active.filter((task) => isToday(task.dueAt)).length,
      overdue: active.filter((task) => getTaskState(task) === 'overdue').length,
    }
  }, [tasks])

  const visibleTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        const state = getTaskState(task)
        const matchesFilter = filter === 'all' || state === filter || (filter === 'active' && !task.done)
        const text = `${task.title} ${task.note} ${task.category}`.toLowerCase()
        return matchesFilter && text.includes(query.trim().toLowerCase())
      })
      .sort((a, b) => {
        if (a.done !== b.done) return Number(a.done) - Number(b.done)
        if (!a.dueAt) return 1
        if (!b.dueAt) return -1
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
      })
  }, [filter, query, tasks])

  function updateForm(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function addTask(event) {
    event.preventDefault()
    const title = form.title.trim()
    if (!title) return

    setTasks((current) => [
      {
        ...form,
        id: crypto.randomUUID(),
        title,
        note: form.note.trim(),
        category: form.category.trim() || '个人',
        done: false,
        createdAt: Date.now(),
      },
      ...current,
    ])
    setForm({ title: '', note: '', dueAt: '', priority: 'medium', category: '个人' })
  }

  function toggleTask(id) {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)))
  }

  function removeTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  function clearDone() {
    setTasks((current) => current.filter((task) => !task.done))
  }

  return (
    <main className="app-shell">
      <section className="command-bar" aria-label="待办概览">
        <div>
          <p className="eyebrow">Reminder Console</p>
          <h1>待办提醒</h1>
        </div>
        <div className="stats-grid">
          <Stat label="总事项" value={stats.total} />
          <Stat label="进行中" value={stats.active} />
          <Stat label="今天" value={stats.today} />
          <Stat label="逾期" value={stats.overdue} tone="alert" />
        </div>
      </section>

      <section className="workspace">
        <form className="task-form" onSubmit={addTask}>
          <div className="form-header">
            <h2>新提醒</h2>
            <button type="submit">添加</button>
          </div>
          <label>
            <span>事项</span>
            <input name="title" value={form.title} onChange={updateForm} placeholder="例如：16:00 回电话" />
          </label>
          <label>
            <span>备注</span>
            <textarea name="note" value={form.note} onChange={updateForm} placeholder="补充地点、材料或上下文" />
          </label>
          <div className="form-grid">
            <label>
              <span>提醒时间</span>
              <input type="datetime-local" name="dueAt" value={form.dueAt} onChange={updateForm} />
            </label>
            <label>
              <span>优先级</span>
              <select name="priority" value={form.priority} onChange={updateForm}>
                <option value="high">重要</option>
                <option value="medium">普通</option>
                <option value="low">轻量</option>
              </select>
            </label>
          </div>
          <label>
            <span>分类</span>
            <input name="category" value={form.category} onChange={updateForm} placeholder="工作 / 生活 / 学习" />
          </label>
        </form>

        <section className="task-panel" aria-label="待办列表">
          <div className="toolbar">
            <div className="tabs" role="tablist" aria-label="筛选待办">
              {filters.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={filter === item.value ? 'active' : ''}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              className="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索事项"
              aria-label="搜索事项"
            />
          </div>

          <div className="task-list">
            {visibleTasks.length ? (
              visibleTasks.map((task) => (
                <article className={`task-item ${getTaskState(task)} ${task.priority}`} key={task.id}>
                  <button
                    type="button"
                    className="check"
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.done ? '标记为未完成' : '标记为完成'}
                  >
                    {task.done ? '✓' : ''}
                  </button>
                  <div className="task-copy">
                    <div className="task-title-row">
                      <h3>{task.title}</h3>
                      <span className="priority">{priorityLabels[task.priority]}</span>
                    </div>
                    {task.note && <p>{task.note}</p>}
                    <div className="meta-row">
                      <span>{formatTime(task.dueAt)}</span>
                      <span>{task.category}</span>
                    </div>
                  </div>
                  <button type="button" className="ghost" onClick={() => removeTask(task.id)} aria-label="删除待办">
                    删除
                  </button>
                </article>
              ))
            ) : (
              <div className="empty-state">
                <h3>这里暂时很安静</h3>
                <p>换个筛选条件，或者添加一个新的提醒。</p>
              </div>
            )}
          </div>

          <div className="panel-footer">
            <span>{visibleTasks.length} 条当前可见</span>
            <button type="button" className="text-button" onClick={clearDone}>
              清除已完成
            </button>
          </div>
        </section>
      </section>
    </main>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div className={`stat ${tone || ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export default App
