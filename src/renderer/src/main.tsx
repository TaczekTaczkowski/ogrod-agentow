import './font/font.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LookWindow } from './Look'
import { OfficeWindow } from './Office'
import { Pal } from './Pal'
import { TalkWindow } from './Talk'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.hash === '#bozek' ? <Pal /> : location.hash === '#biuro' ? <OfficeWindow /> : location.hash === '#spojrzenie' ? <LookWindow /> : location.hash === '#rozmowa' ? <TalkWindow /> : <App />}
  </StrictMode>
)
