import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { AGENT_IDS, EFFORTS, MODELS, type AgentId, type Brain } from '../shared/types.ts'

export interface TreeActions {
  assign: (agent: AgentId, task: string, brain: Brain) => string
  setBrain: (agent: AgentId, brain: Brain) => string
  setSkill: (agent: AgentId, skill: string, on: boolean) => string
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
        { gruszka: agent, polecenie: z.string().min(3).max(6000).describe('Pełne, samodzielne polecenie po polsku'), model, effort },
        async ({ gruszka, polecenie, model, effort }) => reply(actions.assign(gruszka, polecenie, { model, effort }))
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
      tool('stan_ogrodu', 'Pokazuje, co robią gruszki, jakie mają skille i co jest w szopie.', {}, async () => reply(actions.describe()))
    ]
  })
}
