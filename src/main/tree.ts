import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { AGENT_IDS, EFFORTS, MODELS, type AgentId, type Brain } from '../shared/types.ts'
import { forAgent } from '../shared/i18n.ts'

export interface TreeActions {
  assign: (agent: AgentId, task: string, brain: Brain, goesOn: boolean) => string
  setBrain: (agent: AgentId, brain: Brain) => string
  setSkill: (agent: AgentId, skill: string, on: boolean) => string
  note: (text: string) => string
  describe: () => string
}

/** Narzędzia Jesiona. Działają wewnątrz aplikacji i nie dotykają plików ani komend. */
export function treeTools(actions: TreeActions): McpSdkServerConfigWithInstance {
  const reply = (text: string) => ({ content: [{ type: 'text' as const, text }] })
  const agent = z.enum(AGENT_IDS).describe('Która gruszka')
  const model = z.enum(MODELS).describe('Model dobrany do trudności')
  const effort = z.enum(EFFORTS).describe('Jak długo gruszka ma myśleć')
  return createSdkMcpServer({
    name: 'ogrodnik',
    version: '1.0.0',
    alwaysLoad: true,
    tools: [
      tool(
        'przydziel_zadanie',
        'Daje gruszce polecenie. Gruszka zaczyna od razu albo po skończeniu obecnego zadania.',
        { gruszka: agent, polecenie: z.string().min(3).max(6000).describe(forAgent('Pełne, samodzielne polecenie po polsku')), model, effort, ciag_dalszy: z.boolean().describe('true tylko wtedy, gdy to poprawka albo dalszy ciąg ostatniej pracy tej samej gruszki. false: gruszka zaczyna nową rozmowę z notatką o projekcie, co zużywa mniej limitu') },
        async ({ gruszka, polecenie, model, effort, ciag_dalszy }) => reply(actions.assign(gruszka, polecenie, { model, effort }, ciag_dalszy))
      ),
      tool(
        'ustaw_model',
        'Zmienia model i effort gruszki bez dawania zadania. Działa od jej następnego zadania.',
        { gruszka: agent, model, effort },
        async ({ gruszka, model, effort }) => reply(actions.setBrain(gruszka, { model, effort }))
      ),
      tool(
        'ustaw_skill',
        'Włącza albo wyłącza gruszce skill z szopy. Działa od jej następnego zadania.',
        { gruszka: agent, skill: z.string().describe('Identyfikator skilla ze stan_ogrodu'), wlacz: z.boolean() },
        async ({ gruszka, skill, wlacz }) => reply(actions.setSkill(gruszka, skill, wlacz))
      ),
      tool(
        'zapisz_notatke',
        'Zapisuje stałe ustalenia o projekcie. Zastępuje poprzednie, a gruszki dostają je na początku nowego zadania.',
        { tresc: z.string().max(1500).describe(forAgent('Czym jest projekt, w czym jest zrobiony i co postanowił użytkownik. Krótko, po polsku')) },
        async ({ tresc }) => reply(actions.note(tresc))
      ),
      tool('stan_ogrodu', 'Pokazuje notatkę o projekcie, co robią gruszki, jakie mają skille i co jest w szopie.', {}, async () => reply(actions.describe()))
    ]
  })
}
