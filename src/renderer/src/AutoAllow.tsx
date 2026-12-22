import { useEffect, useRef, useState } from 'react'

/** Przełącznik automatycznego zezwalania. Włączenie najpierw mówi, co się zmieni. */
export function AutoAllow({ on }: { on: boolean }) {
  const [asking, setAsking] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!asking) return
    const outside = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setAsking(false)
    window.addEventListener('pointerdown', outside)
    return () => window.removeEventListener('pointerdown', outside)
  }, [asking])
  return (
    <div
      className="accounts"
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !asking) return
        event.stopPropagation()
        setAsking(false)
      }}
    >
      <button
        className="pb light auto-allow"
        role="switch"
        aria-checked={on}
        aria-label="Automatyczne zezwalanie"
        title={on ? 'Włączone: postacie nie pytają o zgodę. Kliknij, żeby wyłączyć' : 'Wyłączone: każda zmiana czeka na Twoją zgodę'}
        onClick={() => (on ? void window.garden.setAutoAllow(false) : setAsking(!asking))}
      >
        <i className="switch" aria-hidden="true" />
        Auto-zgoda
      </button>
      {asking && !on && (
        <section className="pb accounts-panel auto-panel" role="dialog" aria-label="Włączyć automatyczne zezwalanie?">
          <h2>Włączyć automatyczne zezwalanie?</h2>
          <p>Postacie i Gruszko BÓG będą uruchamiać komendy i zmieniać pliki bez pytania. Komenda może też skasować coś poza projektem.</p>
          <p>Nadal zapytam o maile, kalendarz i wysyłanie na GitHuba.</p>
          <div className="ask-actions">
            <button
              className="pb allow"
              onClick={() => {
                setAsking(false)
                void window.garden.setAutoAllow(true)
              }}
            >
              Włącz
            </button>
            <button className="pb light" autoFocus onClick={() => setAsking(false)}>
              Anuluj
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
