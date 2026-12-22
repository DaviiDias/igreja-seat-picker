// Se o acesso falhar, manter as próximas operações da chave em memória nesta página.
const memory = new Map<string, string | null>()

export function readLocal(key: string) {
  try {
    const raw = memory.has(key) ? memory.get(key) : localStorage.getItem(key)
    return JSON.parse(raw ?? 'null')
  } catch { return null }
}

export function writeLocal(key: string, value: unknown) {
  const raw = value === null ? null : JSON.stringify(value)
  try {
    if (raw === null) localStorage.removeItem(key)
    else localStorage.setItem(key, raw)
    memory.delete(key)
  } catch { memory.set(key, raw) }
}
