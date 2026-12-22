import type { Skill } from './types'

/** Skille, które są w aplikacji od początku (folder skillbox). */
export const BUILT_IN: Skill[] = [
  { id: 'incremental-implementation', agent: 'klapsa', name: 'Małe kroki', about: 'Buduje po kawałku i sprawdza każdy kawałek', source: 'addyosmani/agent-skills', added: false },
  { id: 'test-driven-development', agent: 'klapsa', name: 'Najpierw test', about: 'Pisze test, a potem kod', source: 'obra/superpowers', added: false },
  { id: 'vercel-react-best-practices', agent: 'klapsa', name: 'Dobry React', about: 'Zasady szybkich aplikacji w React', source: 'vercel-labs/agent-skills', added: false },
  { id: 'systematic-debugging', agent: 'lukasowka', name: 'Tropienie błędów', about: 'Szuka przyczyny, zanim zacznie naprawiać', source: 'obra/superpowers', added: false },
  { id: 'code-review-and-quality', agent: 'lukasowka', name: 'Przegląd kodu', about: 'Ocenia kod z wielu stron', source: 'addyosmani/agent-skills', added: false },
  { id: 'verification-before-completion', agent: 'lukasowka', name: 'Sprawdź, nim oddasz', about: 'Nie mówi "gotowe" bez dowodu', source: 'obra/superpowers', added: false },
  { id: 'security-and-hardening', agent: 'lukasowka', name: 'Bezpieczeństwo', about: 'Szuka dziur w zabezpieczeniach', source: 'addyosmani/agent-skills', added: false },
  { id: 'frontend-design', agent: 'faworytka', name: 'Wygląd z charakterem', about: 'Kolory, fonty i układ, które nie są nudne', source: 'anthropics/skills', added: false },
  { id: 'frontend-ui-engineering', agent: 'faworytka', name: 'Ładne ekrany', about: 'Buduje dopracowane, dostępne ekrany', source: 'addyosmani/agent-skills', added: false },
  { id: 'web-design-guidelines', agent: 'faworytka', name: 'Zasady stron', about: 'Sprawdza wygląd i wygodę strony', source: 'vercel-labs/agent-skills', added: false },
  { id: 'copywriting', agent: 'konferencja', name: 'Pisanie tekstów', about: 'Nagłówki i teksty na strony', source: 'coreyhaines31/marketingskills', added: false },
  { id: 'copy-editing', agent: 'konferencja', name: 'Redakcja', about: 'Poprawia i skraca gotowy tekst', source: 'coreyhaines31/marketingskills', added: false },
  { id: 'documentation-and-adrs', agent: 'konferencja', name: 'Dokumentacja', about: 'Opisuje projekt i ważne decyzje', source: 'addyosmani/agent-skills', added: false },
  { id: 'planning-and-task-breakdown', agent: 'pestka', name: 'Planowanie', about: 'Dzieli duże zadanie na małe', source: 'addyosmani/agent-skills', added: false },
  { id: 'idea-refine', agent: 'pestka', name: 'Szlifowanie pomysłu', about: 'Z luźnej myśli robi konkret', source: 'addyosmani/agent-skills', added: false }
]
