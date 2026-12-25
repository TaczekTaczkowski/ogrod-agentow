import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { forAgent } from '../shared/i18n.ts'

export const HEAVEN = 'niebiosa'

export interface GodActions {
  describe: () => Promise<string>
  order: (garden: string, task: string, hard: boolean) => string
  gitState: (garden: string) => Promise<string>
  diff: (garden: string, file?: string) => Promise<string>
  commit: (garden: string, message: string) => Promise<string>
  push: (garden: string) => Promise<string>
  judge: (id: string, allow: boolean, reason: string) => string
}

/** Narzędzia Gruszko BOGA. O tym, które pytają użytkownika, decyduje tryb, a sprawdza to aplikacja. */
export function godTools(actions: GodActions): McpSdkServerConfigWithInstance {
  const reply = async (work: () => string | Promise<string>) => {
    try {
      return { content: [{ type: 'text' as const, text: await work() }] }
    } catch (error) {
      return { content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }], isError: true }
    }
  }
  const ogrod = z.string().describe('Nazwa ogrodu ze stan_uniwersum')
  const wazne = z.boolean().describe('true, gdy sprawa jest ważna: zmienia główny wygląd, treść oferty, strukturę projektu, coś usuwa albo trudno to cofnąć')
  return createSdkMcpServer({
    name: HEAVEN,
    version: '1.0.0',
    alwaysLoad: true,
    tools: [
      tool('stan_uniwersum', 'Pokazuje wszystkie ogrody: foldery, kto pracuje, ostatnie odpowiedzi i stan gita.', {}, () => reply(actions.describe)),
      tool(
        'rozkaz_dla_drzewa',
        'Daje polecenie Jesionowi w wybranym ogrodzie. Jesion rozdzieli je gruszkom. Gdy ogród skończy, dostaniesz wiadomość.',
        { ogrod, polecenie: z.string().min(3).max(8000).describe(forAgent('Pełne, samodzielne polecenie po polsku')), wazne, trudne: z.boolean().describe('true tylko przy wyjątkowo trudnej pracy, jak zagadkowy błąd albo duża przebudowa. Jesion dostanie wtedy mocniejszy model, który szybciej zużywa limit planu') },
        ({ ogrod, polecenie, trudne }) => reply(() => actions.order(ogrod, polecenie, trudne))
      ),
      tool(
        'zapytaj_uzytkownika',
        'Zadaje użytkownikowi jedno pytanie z gotowymi odpowiedziami i czeka na wybór.',
        {
          pytanie: z.string().min(3).max(1500),
          odpowiedzi: z.array(z.string().min(1).max(80)).min(2).max(4),
          wazne,
          wybor: z.string().optional().describe('Zostaw puste. Wypełnia to aplikacja.')
        },
        ({ wybor }) => reply(() => `Odpowiedź użytkownika: ${wybor}`)
      ),
      tool(
        'rozpatrz_zgode',
        'Zezwala na akcję gruszki albo ją odrzuca. Działa tylko w trybie Rozkaz i tylko dla próśb, które dostałeś w wiadomości od aplikacji.',
        { id: z.string().describe('Identyfikator prośby, np. zgoda-12'), decyzja: z.enum(['zezwol', 'odrzuc']), powod: z.string().min(3).max(300).describe(forAgent('Jedno krótkie zdanie po polsku')) },
        ({ id, decyzja, powod }) => reply(() => actions.judge(id, decyzja === 'zezwol', powod))
      ),
      tool('git_stan', 'Stan repozytorium ogrodu: gałąź, zmiany, commity, GitHub.', { ogrod }, ({ ogrod }) => reply(() => actions.gitState(ogrod))),
      tool(
        'git_roznice',
        'Pokazuje zmiany, które nie są jeszcze w commicie.',
        { ogrod, plik: z.string().optional().describe('Ścieżka pliku w ogrodzie. Bez niej: wszystkie zmiany') },
        ({ ogrod, plik }) => reply(() => actions.diff(ogrod, plik))
      ),
      tool(
        'git_commit',
        'Zapisuje wszystkie zmiany w ogrodzie jako commit. Gdy nie ma repozytorium, zakłada je.',
        { ogrod, opis: z.string().min(3).max(2000).describe(forAgent('Krótki opis zmian po polsku')) },
        ({ ogrod, opis }) => reply(() => actions.commit(ogrod, opis))
      ),
      tool('git_wyslij', 'Wysyła commity na GitHuba. Gdy brakuje repozytorium, zakłada prywatne. Zawsze pyta użytkownika.', { ogrod }, ({ ogrod }) => reply(() => actions.push(ogrod)))
    ]
  })
}
