import { useEffect, useState } from 'react'
import { Fold } from './Studio'
import { BLOCKBENCH_PLUGIN, type BlockbenchStatus } from '../../shared/types'

const TEXT: Record<BlockbenchStatus['state'], string> = {
  ready: 'Blockbench podłączony',
  closed: 'Nie widzę Blockbencha. Otwórz go i sprawdź, czy ma wtyczkę MCP.',
  taken: 'Port 3000 zajmuje inny program. Zamknij go, a potem otwórz Blockbencha jeszcze raz.',
  missing: 'Nie znalazłem Blockbencha na tym komputerze. Pobierzesz go ze strony blockbench.net.'
}

/** Czy Pablo ma z czym pracować, a jeśli nie, to jak dodać wtyczkę. */
export function BlockbenchCheck({ fold = false }: { fold?: boolean }) {
  const [status, setStatus] = useState<BlockbenchStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const [help, setHelp] = useState(false)
  const [copied, setCopied] = useState(false)
  const check = async () => {
    setChecking(true)
    setStatus(await window.garden.blockbenchStatus().finally(() => setChecking(false)))
  }
  useEffect(() => void check(), [])
  const ready = status?.state === 'ready'
  const missing = !checking && status?.state === 'closed'
  const panel = (
    <div className="pb studio">
      <p role="status">
        <i className="dot" data-status={ready ? 'working' : 'idle'} aria-hidden="true" /> {checking || !status ? 'Sprawdzam Blockbencha…' : TEXT[status.state]}
        {!checking && ready && status.model ? `: ${status.model}` : ''}
      </p>
      {missing && help && (
        <ol className="steps">
          <li>W Blockbenchu wejdź w File &gt; Plugins.</li>
          <li>Kliknij „Load Plugin from URL”.</li>
          <li>Wklej adres wtyczki i zatwierdź.</li>
        </ol>
      )}
      <div className="studio-jobs">
        <button className="pb light" disabled={checking} onClick={() => void check()}>
          Sprawdź
        </button>
        {missing && (
          <button className="pb light" aria-expanded={help} onClick={() => setHelp(!help)}>
            Jak podłączyć
          </button>
        )}
        {missing && help && (
          <button className="pb light" title={BLOCKBENCH_PLUGIN} onClick={() => void window.garden.copyBlockbenchPlugin().then(() => setCopied(true))}>
            {copied ? 'Skopiowano' : 'Kopiuj adres wtyczki'}
          </button>
        )}
      </div>
    </div>
  )
  return fold ? (
    <Fold ready={ready} text={checking || !status ? 'Sprawdzam Blockbencha…' : ready ? 'Blockbench podłączony' : 'Blockbench niepodłączony'}>
      {panel}
    </Fold>
  ) : (
    panel
  )
}
