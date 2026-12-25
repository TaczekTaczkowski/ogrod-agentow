import type { Skill } from './types'
import { m } from './i18n.ts'

/** Skille, które są w aplikacji od początku (folder skillbox). */
export const BUILT_IN: Skill[] = [
  { id: 'incremental-implementation', agent: 'klapsa', name: m`Małe kroki`, about: m`Buduje po kawałku i sprawdza każdy kawałek`, source: 'addyosmani/agent-skills', added: false },
  { id: 'test-driven-development', agent: 'klapsa', name: m`Najpierw test`, about: m`Pisze test, a potem kod`, source: 'obra/superpowers', added: false },
  { id: 'vercel-react-best-practices', agent: 'klapsa', name: m`Dobry React`, about: m`Zasady szybkich aplikacji w React`, source: 'vercel-labs/agent-skills', added: false },
  { id: 'systematic-debugging', agent: 'lukasowka', name: m`Tropienie błędów`, about: m`Szuka przyczyny, zanim zacznie naprawiać`, source: 'obra/superpowers', added: false },
  { id: 'code-review-and-quality', agent: 'lukasowka', name: m`Przegląd kodu`, about: m`Ocenia kod z wielu stron`, source: 'addyosmani/agent-skills', added: false },
  { id: 'verification-before-completion', agent: 'lukasowka', name: m`Sprawdź, nim oddasz`, about: m`Nie mówi "gotowe" bez dowodu`, source: 'obra/superpowers', added: false },
  { id: 'security-and-hardening', agent: 'lukasowka', name: m`Bezpieczeństwo`, about: m`Szuka dziur w zabezpieczeniach`, source: 'addyosmani/agent-skills', added: false },
  { id: 'frontend-design', agent: 'faworytka', name: m`Wygląd z charakterem`, about: m`Kolory, fonty i układ, które nie są nudne`, source: 'anthropics/skills', added: false },
  { id: 'frontend-ui-engineering', agent: 'faworytka', name: m`Ładne ekrany`, about: m`Buduje dopracowane, dostępne ekrany`, source: 'addyosmani/agent-skills', added: false },
  { id: 'web-design-guidelines', agent: 'faworytka', name: m`Zasady stron`, about: m`Sprawdza wygląd i wygodę strony`, source: 'vercel-labs/agent-skills', added: false },
  { id: 'copywriting', agent: 'konferencja', name: m`Pisanie tekstów`, about: m`Nagłówki i teksty na strony`, source: 'coreyhaines31/marketingskills', added: false },
  { id: 'copy-editing', agent: 'konferencja', name: m`Redakcja`, about: m`Poprawia i skraca gotowy tekst`, source: 'coreyhaines31/marketingskills', added: false },
  { id: 'documentation-and-adrs', agent: 'konferencja', name: m`Dokumentacja`, about: m`Opisuje projekt i ważne decyzje`, source: 'addyosmani/agent-skills', added: false },
  { id: 'planning-and-task-breakdown', agent: 'pestka', name: m`Planowanie`, about: m`Dzieli duże zadanie na małe`, source: 'addyosmani/agent-skills', added: false },
  { id: 'idea-refine', agent: 'pestka', name: m`Szlifowanie pomysłu`, about: m`Z luźnej myśli robi konkret`, source: 'addyosmani/agent-skills', added: false }
]
