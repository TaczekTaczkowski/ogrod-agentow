import { t } from '../../shared/i18n'
/** Pytanie przed włączeniem Auto-zgody: mówi, co się zmieni. */
export function AutoAllowAsk({ onDone }: { onDone: () => void }) {
  return (
    <section className="pb accounts-panel auto-panel" role="dialog" aria-label={t`Włączyć automatyczne zezwalanie?`}>
      <h2>{t`Włączyć automatyczne zezwalanie?`}</h2>
      <p>{t`Postacie i Gruszko BÓG będą uruchamiać komendy i zmieniać pliki bez pytania. Komenda może też skasować coś poza projektem.`}</p>
      <p>{t`Nadal zapytam o maile, kalendarz i wysyłanie na GitHuba.`}</p>
      <div className="ask-actions">
        <button
          className="pb allow"
          onClick={() => {
            onDone()
            void window.garden.setAutoAllow(true)
          }}
        >
          {t`Włącz`}
        </button>
        <button className="pb light" autoFocus onClick={onDone}>
          {t`Anuluj`}
        </button>
      </div>
    </section>
  )
}
