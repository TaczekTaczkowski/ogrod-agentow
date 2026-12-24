/** Pytanie przed włączeniem Auto-zgody: mówi, co się zmieni. */
export function AutoAllowAsk({ onDone }: { onDone: () => void }) {
  return (
    <section className="pb accounts-panel auto-panel" role="dialog" aria-label="Włączyć automatyczne zezwalanie?">
      <h2>Włączyć automatyczne zezwalanie?</h2>
      <p>Postacie i Gruszko BÓG będą uruchamiać komendy i zmieniać pliki bez pytania. Komenda może też skasować coś poza projektem.</p>
      <p>Nadal zapytam o maile, kalendarz i wysyłanie na GitHuba.</p>
      <div className="ask-actions">
        <button
          className="pb allow"
          onClick={() => {
            onDone()
            void window.garden.setAutoAllow(true)
          }}
        >
          Włącz
        </button>
        <button className="pb light" autoFocus onClick={onDone}>
          Anuluj
        </button>
      </div>
    </section>
  )
}
