// Zmienne, które mają pierwszeństwo przed logowaniem z planu albo kierują zapytania gdzie indziej.
// Bez ich usunięcia zapytania mogłyby kosztować osobno.
const PAID_OR_REDIRECTED = /^(ANTHROPIC_|CLAUDE_CODE_USE_)/i

// Ślady po terminalu z `claude`, z którego ktoś mógł uruchomić aplikację.
const PARENT_SESSION = /^(CLAUDECODE$|CLAUDE_PID$|CLAUDE_EFFORT$|CLAUDE_CODE_)/i
const KEEP = /^(CLAUDE_CODE_OAUTH_TOKEN|CLAUDE_CODE_GIT_BASH_PATH|CLAUDE_CODE_USE_POWERSHELL_TOOL)$/i

/** Kopia środowiska bez kluczy API. Resztę (np. PATH) trzeba przekazać, bo SDK zastępuje całość. */
export function planOnlyEnv(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(source).filter(
      ([name]) => KEEP.test(name) || !(PAID_OR_REDIRECTED.test(name) || PARENT_SESSION.test(name))
    )
  )
}
