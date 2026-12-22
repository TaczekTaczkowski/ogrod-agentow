import { spawn, type ChildProcess } from 'node:child_process'
import { join } from 'node:path'

/**
 * Pyta Windows, czy jakiś program coś odtwarza. Niczego nie nagrywa i nie czyta tytułów.
 * Wypisuje 1 albo 0 tylko przy zmianie, a gdy zniknie aplikacja, sam się kończy.
 */
const watcher = (parent: number) => `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$kind = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | Select-Object -First 1
$asTask = $asTask.MakeGenericMethod($kind)
$before = ''
while (Get-Process -Id ${parent} -ErrorAction SilentlyContinue) {
  $now = '0'
  try {
    # Za każdym razem pytamy od nowa, żeby nie polegać na starym połączeniu
    $task = $asTask.Invoke($null, @($kind::RequestAsync()))
    if (-not $task.Wait(10000)) { exit 1 }
    foreach ($session in $task.Result.GetSessions()) {
      $info = $session.GetPlaybackInfo()
      if ([string]$info.PlaybackStatus -eq 'Playing' -and [string]$info.PlaybackType -notin 'Video', 'Image') { $now = '1' }
    }
  } catch { }
  if ($now -ne $before) { [Console]::Out.WriteLine($now); [Console]::Out.Flush(); $before = $now }
  Start-Sleep -Milliseconds 1500
}`

/** Nasłuchuje, czy gra muzyka. Bez tego bożek po prostu nie tańczy, więc błędy nikomu nie przeszkadzają. */
export class Music {
  private child: ChildProcess | null = null

  constructor(private readonly env: NodeJS.ProcessEnv, private readonly onChange: (on: boolean) => void) {}

  start(): void {
    if (this.child || process.platform !== 'win32') return
    const shell = join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    const child = spawn(shell, ['-NoProfile', '-NonInteractive', '-Command', watcher(process.pid)], { env: this.env, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    this.child = child
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (text: string) => {
      const last = text.trim().split(/\s+/).at(-1)
      if (this.child === child && last) this.onChange(last === '1')
    })
    const end = () => {
      if (this.child !== child) return
      this.child = null
      this.onChange(false)
    }
    child.on('error', (error) => {
      console.error('Muzyka:', error)
      end()
    })
    child.on('exit', end)
  }

  stop(): void {
    const child = this.child
    this.child = null
    child?.kill()
    this.onChange(false)
  }
}
