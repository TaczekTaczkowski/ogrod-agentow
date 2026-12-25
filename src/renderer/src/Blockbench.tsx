import { useEffect, useState } from 'react'
import { Fold } from './Studio'
import { BLOCKBENCH_PLUGIN, type BlockbenchStatus } from '../../shared/types'
import { t } from '../../shared/i18n'


const TEXT: Record<BlockbenchStatus['state'], string> = {
  ready: t`Blockbench podłączony`,
  closed: t`Nie widzę Blockbencha. Otwórz go i sprawdź, czy ma wtyczkę MCP.`,
  taken: t`Port 3000 zajmuje inny program. Zamknij go, a potem otwórz Blockbencha jeszcze raz.`,
  missing: t`Nie znalazłem Blockbencha na tym komputerze. Pobierzesz go ze strony blockbench.net.`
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
        <i className="dot" data-status={ready ? 'working' : 'idle'} aria-hidden="true" /> {checking || !status ? t`Sprawdzam Blockbencha…` : TEXT[status.state]}
        {!checking && ready && status.model ? `: ${status.model}` : ''}
      </p>
      {missing && help && (
        <ol className="steps">
          <li>{t`W Blockbenchu wejdź w File > Plugins.`}</li>
          <li>{t`Kliknij „Load Plugin from URL”.`}</li>
          <li>{t`Wklej adres wtyczki i zatwierdź.`}</li>
        </ol>
      )}
      <div className="studio-jobs">
        <button className="pb light" disabled={checking} onClick={() => void check()}>
          {t`Sprawdź`}
        </button>
        {missing && (
          <button className="pb light" aria-expanded={help} onClick={() => setHelp(!help)}>
            {t`Jak podłączyć`}
          </button>
        )}
        {missing && help && (
          <button className="pb light" title={BLOCKBENCH_PLUGIN} onClick={() => void window.garden.copyBlockbenchPlugin().then(() => setCopied(true))}>
            {copied ? t`Skopiowano` : t`Kopiuj adres wtyczki`}
          </button>
        )}
      </div>
    </div>
  )
  return fold ? (
    <Fold ready={ready} text={checking || !status ? t`Sprawdzam Blockbencha…` : ready ? t`Blockbench podłączony` : t`Blockbench niepodłączony`}>
      {panel}
    </Fold>
  ) : (
    panel
  )
}
