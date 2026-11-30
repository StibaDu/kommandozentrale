import { useRef, useState } from "react"
import { api, type Deck } from "./api"
import { Icon, Modal } from "./ui"

export function DeckListImportModal({
  deck,
  onClose,
  onImported,
  onNotice,
}: {
  deck: Deck
  onClose: () => void
  onImported: (deck: Deck) => void
  onNotice: (text: string) => void
}) {
  const [list, setList] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ added: number; unknown: string[]; skipped: Array<{ name: string; reason: string }>; notes: string[] } | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  async function submit() {
    if (!list.trim()) {
      setError("Füge eine Deckliste ein oder lade eine Textdatei.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const imported = await api.importDeckCards(deck.id, list)
      setResult(imported.report)
      onImported(imported.deck)
      onNotice(`${imported.report.added} Karten aus der Liste hinzugefügt.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return (
      <Modal title="Liste hinzugefügt" onClose={onClose} wide>
        <div className="import-result">
          <div className="import-result-head">
            <span className="import-result-number">{result.added}</span>
            <div>
              <strong>{deck.name}</strong>
              <p className="muted">{result.added} Karten aus der Liste hinzugefügt.</p>
            </div>
          </div>
          {result.unknown.length > 0 && (
            <div className="import-block">
              <h3>Nicht gefunden ({result.unknown.length})</h3>
              <ul className="import-list-report">
                {result.unknown.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
          )}
          {result.skipped.length > 0 && (
            <div className="import-block">
              <h3>Übersprungen ({result.skipped.length})</h3>
              <ul className="import-list-report">
                {result.skipped.map((item, index) => (
                  <li key={`${item.name}-${index}`}>
                    <span>{item.name}</span>
                    <span className="muted">{item.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.notes.length > 0 && (
            <div className="import-block">
              <h3>Hinweise</h3>
              <ul className="import-list-report">
                {result.notes.map((note, index) => (
                  <li key={index}>{note}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="import-footer">
            <button type="button" className="button primary" onClick={onClose}>
              <Icon name="arrow" size={16} /> Weiter bearbeiten
            </button>
            <button type="button" className="button ghost" onClick={() => { setResult(null); setList("") }}>
              Weitere Liste
            </button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Deckliste hinzufügen" onClose={onClose} wide>
      <p className="import-intro">
        Füge weitere Karten zu <strong>{deck.name}</strong> hinzu. Vorhandene Karten werden in der Menge erhöht; Commander, 1-Win- und
        nach den Hausregeln unerlaubte Karten werden übersprungen.
      </p>
      <div className="import-list-head">
        <span className="field-label">Deckliste</span>
        <button type="button" className="button ghost" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={15} /> Datei laden
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.dek,.md,text/plain"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (file) setList(await file.text())
            event.currentTarget.value = ""
          }}
        />
      </div>
      <textarea
        className="import-list"
        value={list}
        onChange={(event) => setList(event.target.value)}
        rows={14}
        spellCheck={false}
        placeholder={"1 Sol Ring\n1 Arcane Signet\n1 Cultivate\n12 Island\n..."}
      />
      <p className="field-note">Unterstützt „1 Karte“, „1x Karte“, Set-Kürzel und Abschnitte wie Deck oder Maybeboard. Maybeboard/Sideboard wird nicht automatisch übernommen.</p>
      {error && <p className="field-note is-error" role="alert">{error}</p>}
      <div className="import-footer">
        <button type="button" className="button primary" onClick={submit} disabled={busy}>
          <Icon name="upload" size={16} /> {busy ? "Importiert" : "Hinzufügen"}
        </button>
        <button type="button" className="button ghost" onClick={onClose}>
          Abbrechen
        </button>
      </div>
    </Modal>
  )
}
