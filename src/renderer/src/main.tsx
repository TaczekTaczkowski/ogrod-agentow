import './font/font.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LookWindow } from './Look'
import { OfficeWindow } from './Office'
import { Pal } from './Pal'
import { TalkWindow } from './Talk'
import { currentLanguage, t } from '../../shared/i18n'
import { wear } from './world/skin'

document.documentElement.lang = currentLanguage()
document.title = t`Ogród agentów`
window.garden.onPack((pack) => void wear(pack))
try {
  // Paczka jest gotowa przed pierwszym rysunkiem, więc nic nie miga.
  await wear(await window.garden.currentPack())
} catch (error) {
  console.error('Paczka grafik:', error)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.hash === '#bozek' ? <Pal /> : location.hash === '#biuro' ? <OfficeWindow /> : location.hash === '#spojrzenie' ? <LookWindow /> : location.hash === '#rozmowa' ? <TalkWindow /> : <App />}
  </StrictMode>
)
