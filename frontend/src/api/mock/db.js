// ฐานข้อมูลจำลองในเบราว์เซอร์ · เก็บใน localStorage ถ้าใช้ได้ ถ้าไม่ได้ทำงานในหน่วยความจำต่อ
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))

export function safeStorage() {
  try {
    const s = window.localStorage
    const probe = '__bncc_probe__'
    s.setItem(probe, '1')
    s.removeItem(probe)
    return s
  } catch {
    return null
  }
}

export function createMockDb({ seed, storage = safeStorage(), key = 'bncc-pa-mock-v2' }) {
  let persistent = Boolean(storage)
  let data = null
  const listeners = new Set()

  function load() {
    if (!storage) return null
    try {
      const raw = storage.getItem(key)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : null
    } catch {
      persistent = false
      return null
    }
  }

  function save() {
    if (!storage) return
    try {
      storage.setItem(key, JSON.stringify(data))
      persistent = true
    } catch {
      persistent = false
    }
  }

  function changed() {
    save()
    for (const fn of listeners) fn()
  }

  data = load() || clone(seed())

  const table = (name) => {
    if (!Array.isArray(data[name])) data[name] = []
    return data[name]
  }

  return {
    get persistent() { return persistent },
    all: (name) => clone(table(name)),
    get: (name, id) => clone(table(name).find((r) => r.id === id)),
    find: (name, predicate) => clone(table(name).filter(predicate)),
    insert(name, rec) {
      table(name).push(clone(rec))
      changed()
      return clone(rec)
    },
    update(name, id, patch) {
      const rows = table(name)
      const i = rows.findIndex((r) => r.id === id)
      if (i < 0) return undefined
      rows[i] = { ...rows[i], ...clone(patch) }
      changed()
      return clone(rows[i])
    },
    replace(name, id, rec) {
      const rows = table(name)
      const i = rows.findIndex((r) => r.id === id)
      if (i < 0) rows.push(clone(rec))
      else rows[i] = clone(rec)
      changed()
      return clone(rec)
    },
    remove(name, id) {
      data[name] = table(name).filter((r) => r.id !== id)
      changed()
    },
    reset() {
      data = clone(seed())
      changed()
    },
    onChange(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
