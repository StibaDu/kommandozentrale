import { db, stateGet, stateSet } from "../db"
import { ROOT } from "./paths"

const BULK_URL = "https://api.scryfall.com/bulk-data"
const HEADERS = { "User-Agent": "Kommandozentrale/0.1 (private Commander deck workshop)", Accept: "application/json" }
const LOCK_MINUTES = 30

async function remoteBulkUpdatedAt(): Promise<string | null> {
  const response = await fetch(BULK_URL, {
    headers: HEADERS,
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error(`bulk-data HTTP ${response.status}`)
  const body = (await response.json()) as {
    data?: Array<{ type: string; updated_at: string }>
  }
  return body.data?.find((entry) => entry.type === "oracle_cards")?.updated_at ?? null
}

async function runIngest(): Promise<void> {
  console.log("Scryfall-Kartenstand ist veraltet; starte Import ...")
  const proc = Bun.spawn([process.execPath, "src/ingest.ts"], {
    cwd: ROOT,
    env: { ...process.env, KZ_SKIP_UPDATE: "1" },
    stdout: "inherit",
    stderr: "inherit",
  })
  const code = await proc.exited
  if (code !== 0) throw new Error(`Scryfall-Import fehlgeschlagen (Exit ${code})`)
}

export async function ensureCardDataFresh(): Promise<void> {
  if (process.env.KZ_SKIP_UPDATE === "1") return
  const local = stateGet("cards_bulk_updated_at")
  const lock = stateGet("card_update_started_at")
  if (lock) {
    const ageMinutes = (Date.now() - new Date(lock).getTime()) / 60000
    if (ageMinutes >= 0 && ageMinutes < LOCK_MINUTES) {
      console.log("Scryfall-Update läuft bereits; überspringe Prüfung.")
      return
    }
  }
  try {
    const remote = await remoteBulkUpdatedAt()
    if (!remote) {
      console.log("Scryfall bulk-data enthält keinen oracle_cards-Stand; überspringe Update.")
      return
    }
    if (local === remote) {
      console.log("Scryfall-Kartenstand ist aktuell.")
      return
    }
    stateSet("card_update_started_at", new Date().toISOString())
    await runIngest()
    console.log("Scryfall-Kartenstand aktualisiert.")
  } catch (error) {
    console.error("Scryfall-Auto-Update fehlgeschlagen; App startet mit dem vorhandenen Stand:", error)
  } finally {
    db.query("DELETE FROM app_state WHERE key = 'card_update_started_at'").run()
  }
}
