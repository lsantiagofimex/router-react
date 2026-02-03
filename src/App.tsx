import { type FormEvent, useEffect, useMemo, useState } from 'react'
import './App.css'

type Match = {
  id: string
  date: string
  time: string
  home: string
  away: string
  location: string
  notes: string
}

const STORAGE_KEY = 'futbol-calendar-matches-v1'

const sampleMatches: Match[] = [
  {
    id: 'm1',
    date: '2026-02-05',
    time: '18:30',
    home: 'Atlético Norte',
    away: 'Racing Centro',
    location: 'Estadio Central',
    notes: 'Jornada 4',
  },
  {
    id: 'm2',
    date: '2026-02-10',
    time: '20:00',
    home: 'Villa Unión',
    away: 'Sporting Bahía',
    location: 'Cancha Norte',
    notes: 'Copa regional',
  },
  {
    id: 'm3',
    date: '2026-02-10',
    time: '22:15',
    home: 'CD Horizonte',
    away: 'Estrella Azul',
    location: 'Arena Sur',
    notes: 'Amistoso nocturno',
  },
]

const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const toDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)

const addMonths = (date: Date, delta: number) =>
  new Date(date.getFullYear(), date.getMonth() + delta, 1)

const createId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `m-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function App() {
  const [viewDate, setViewDate] = useState(() => startOfMonth(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()))
  const [matches, setMatches] = useState<Match[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        return JSON.parse(stored) as Match[]
      } catch {
        return sampleMatches
      }
    }
    return sampleMatches
  })
  const [formDate, setFormDate] = useState(() => formatDate(new Date()))
  const [form, setForm] = useState({
    home: '',
    away: '',
    time: '',
    location: '',
    notes: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matches))
  }, [matches])

  useEffect(() => {
    if (!editingId) {
      setFormDate(selectedDate)
    }
  }, [selectedDate, editingId])

  const matchesForSelectedDate = useMemo(() => {
    return matches
      .filter((match) => match.date === selectedDate)
      .sort((a, b) => a.time.localeCompare(b.time))
  }, [matches, selectedDate])

  const calendarCells = useMemo(() => {
    const year = viewDate.getFullYear()
    const month = viewDate.getMonth()
    const firstDay = startOfMonth(viewDate).getDay()
    const leadingDays = (firstDay + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const daysInPrevMonth = new Date(year, month, 0).getDate()
    const cells = [] as {
      date: string
      dayNumber: number
      inMonth: boolean
      matchCount: number
    }[]

    for (let i = 0; i < 42; i += 1) {
      let dayNumber = i - leadingDays + 1
      let cellDate = new Date(year, month, dayNumber)
      let inMonth = true

      if (i < leadingDays) {
        dayNumber = daysInPrevMonth - leadingDays + i + 1
        cellDate = new Date(year, month - 1, dayNumber)
        inMonth = false
      } else if (i >= leadingDays + daysInMonth) {
        dayNumber = i - (leadingDays + daysInMonth) + 1
        cellDate = new Date(year, month + 1, dayNumber)
        inMonth = false
      }

      const dateKey = formatDate(cellDate)
      const matchCount = matches.reduce(
        (count, match) => (match.date === dateKey ? count + 1 : count),
        0
      )

      cells.push({
        date: dateKey,
        dayNumber,
        inMonth,
        matchCount,
      })
    }

    return cells
  }, [viewDate, matches])

  const handleSelectDate = (date: string) => {
    setSelectedDate(date)
    const picked = toDate(date)
    if (picked.getMonth() !== viewDate.getMonth() || picked.getFullYear() !== viewDate.getFullYear()) {
      setViewDate(startOfMonth(picked))
    }
  }

  const handleEdit = (match: Match) => {
    setEditingId(match.id)
    setFormDate(match.date)
    setSelectedDate(match.date)
    setForm({
      home: match.home,
      away: match.away,
      time: match.time,
      location: match.location,
      notes: match.notes,
    })
  }

  const resetForm = () => {
    setEditingId(null)
    setForm({ home: '', away: '', time: '', location: '', notes: '' })
    setFormDate(selectedDate)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.home.trim() || !form.away.trim() || !form.time.trim()) {
      return
    }

    if (editingId) {
      setMatches((prev) =>
        prev.map((match) =>
          match.id === editingId
            ? { ...match, ...form, date: formDate }
            : match
        )
      )
    } else {
      const newMatch: Match = {
        id: createId(),
        date: formDate,
        ...form,
      }
      setMatches((prev) => [newMatch, ...prev])
    }

    resetForm()
  }

  const handleDelete = (id: string) => {
    setMatches((prev) => prev.filter((match) => match.id !== id))
    if (editingId === id) {
      resetForm()
    }
  }

  const todayKey = formatDate(new Date())
  const monthLabel = viewDate.toLocaleString('es-ES', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <p className="app-kicker">Calendario de partidos</p>
          <h1>Agenda de fútbol</h1>
          <p className="app-subtitle">
            Organiza partidos, horarios y sedes en un solo lugar.
          </p>
        </div>
        <div className="month-controls">
          <button
            className="ghost"
            type="button"
            onClick={() => setViewDate((prev) => addMonths(prev, -1))}
          >
            ◀
          </button>
          <div className="month-label">{monthLabel}</div>
          <button
            className="ghost"
            type="button"
            onClick={() => setViewDate((prev) => addMonths(prev, 1))}
          >
            ▶
          </button>
          <button
            className="primary"
            type="button"
            onClick={() => {
              const now = new Date()
              setViewDate(startOfMonth(now))
              setSelectedDate(formatDate(now))
            }}
          >
            Hoy
          </button>
        </div>
      </header>

      <main className="app-body">
        <section className="calendar-card">
          <div className="calendar-header">
            {weekDays.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {calendarCells.map((cell) => {
              const isSelected = cell.date === selectedDate
              const isToday = cell.date === todayKey
              return (
                <button
                  key={cell.date}
                  type="button"
                  className={`calendar-cell ${cell.inMonth ? 'in-month' : 'out-month'} ${
                    isSelected ? 'selected' : ''
                  } ${isToday ? 'today' : ''}`}
                  onClick={() => handleSelectDate(cell.date)}
                >
                  <span>{cell.dayNumber}</span>
                  {cell.matchCount > 0 && (
                    <span className="match-pill">
                      {cell.matchCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <section className="side-panel">
          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h2>Partidos del día</h2>
                <p>{selectedDate}</p>
              </div>
              <span className="badge">{matchesForSelectedDate.length}</span>
            </div>
            <div className="match-list">
              {matchesForSelectedDate.length === 0 ? (
                <p className="empty">No hay partidos programados.</p>
              ) : (
                matchesForSelectedDate.map((match) => (
                  <div className="match-item" key={match.id}>
                    <div>
                      <h3>
                        {match.home} vs {match.away}
                      </h3>
                      <p>
                        {match.time} · {match.location || 'Sin sede'}
                      </p>
                      {match.notes && <small>{match.notes}</small>}
                    </div>
                    <div className="match-actions">
                      <button type="button" onClick={() => handleEdit(match)}>
                        Editar
                      </button>
                      <button
                        className="ghost"
                        type="button"
                        onClick={() => handleDelete(match.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-header">
              <div>
                <h2>{editingId ? 'Editar partido' : 'Nuevo partido'}</h2>
                <p>Completa los datos del encuentro.</p>
              </div>
            </div>
            <form className="match-form" onSubmit={handleSubmit}>
              <label>
                Fecha
                <input
                  type="date"
                  value={formDate}
                  onChange={(event) => {
                    setFormDate(event.target.value)
                    setSelectedDate(event.target.value)
                  }}
                  required
                />
              </label>
              <div className="two-columns">
                <label>
                  Equipo local
                  <input
                    type="text"
                    value={form.home}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, home: event.target.value }))
                    }
                    placeholder="Ej: Atlético Norte"
                    required
                  />
                </label>
                <label>
                  Equipo visitante
                  <input
                    type="text"
                    value={form.away}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, away: event.target.value }))
                    }
                    placeholder="Ej: Racing Centro"
                    required
                  />
                </label>
              </div>
              <div className="two-columns">
                <label>
                  Hora
                  <input
                    type="time"
                    value={form.time}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, time: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Sede
                  <input
                    type="text"
                    value={form.location}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, location: event.target.value }))
                    }
                    placeholder="Ej: Estadio Central"
                  />
                </label>
              </div>
              <label>
                Notas
                <textarea
                  value={form.notes}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, notes: event.target.value }))
                  }
                  placeholder="Detalles del partido"
                  rows={3}
                />
              </label>
              <div className="form-actions">
                {editingId ? (
                  <button type="button" className="ghost" onClick={resetForm}>
                    Cancelar
                  </button>
                ) : null}
                <button className="primary" type="submit">
                  {editingId ? 'Guardar cambios' : 'Agregar partido'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
