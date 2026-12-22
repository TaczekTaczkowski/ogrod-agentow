# Ogród agentów

Aplikacja desktopowa na Windows: pikselowy ogród, w którym agenci Claude są gruszkami z taczkami.
Rozmawiaj z użytkownikiem po polsku, prostym językiem. To jego pierwszy taki projekt.

## Pliki

- `design/ekran-glowny.dc.html`: makieta głównego ekranu. To wzór wyglądu, układu i tekstów.
  Nie jest gotową aplikacją: używa własnego formatu (`<x-dc>`, `<sc-for>`, `{{...}}`), więc przepisz ją na React.
- `design/podglad.png`: podgląd sceny z gruszkami. Pokazuje też Pestkę.
- `assets/bg.png`: tło, 640x260, wyświetlane w skali 4x, wyrównane do dołu i środka.
- `assets/<agent>.png`: arkusze postaci, 136x40, dwie klatki po 68x40, wyświetlane w skali 4x.

Adresy `/_blob/...` w makiecie zamień na pliki z `assets/` o tej samej nazwie co klasa CSS (`.scene` to `bg.png`).

## Technologia

- Electron, React, TypeScript, Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`).
- Przed użyciem SDK sprawdź aktualną dokumentację: https://code.claude.com/docs/en/agent-sdk/overview
- Font VT323 dołącz lokalnie. Grafiki zawsze z `image-rendering: pixelated`.

## Agenci

| id | Imię | Rola |
|---|---|---|
| klapsa | Klapsa | Buduje i wozi kod |
| lukasowka | Lukasówka | Szuka błędów |
| faworytka | Faworytka | Dba o wygląd |
| konferencja | Konferencja | Pisze dokumentację |
| pestka | Pestka | Nowa agentka, pojawia się po "Zasadź agenta" |

Gruszka jeździ z taczką tylko wtedy, gdy jej agent naprawdę pracuje. W przeciwnym razie stoi.

## Zasady

- SDK działa tylko w procesie głównym Electrona. `contextIsolation` włączone, `nodeIntegration` wyłączone.
- Aplikacja korzysta z planu Claude Pro użytkownika, przez logowanie zapisane przez `claude` (`/login`). Bez klucza API.
- Przed startem SDK usuń `ANTHROPIC_API_KEY` i `ANTHROPIC_AUTH_TOKEN` ze środowiska procesu, bo mają pierwszeństwo przed logowaniem i kosztują osobno. W TypeScripcie opcja `env` zastępuje całe środowisko, więc przekaż w niej pozostałe zmienne.
- Nie używaj trybu bare: nie obsługuje logowania z planu.
- Gdy brakuje logowania, pokaż: "Uruchom `claude` w terminalu i się zaloguj". Nie buduj własnego ekranu logowania i nie czytaj pliku z danymi logowania.
- To aplikacja do osobistego użytku. Udostępnienie jej innym z logowaniem claude.ai wymaga zgody Anthropic.
- Każde zapytanie ma `maxBudgetUsd: 1` jako bezpiecznik zużycia. Zamiast "Budżet" pokazuj "Zużycie (szacunek)", bo to nie jest rachunek.
- Gdy skończy się limit planu, pokaż to zwykłym komunikatem i zatrzymaj agentów. Nie ponawiaj w kółko.
- Akcje wymagające zgody pokazuj w oknie "Zezwól / Odrzuć" z pełną treścią komendy.
- Skille to foldery `.claude/skills/<nazwa>/SKILL.md` w wybranym projekcie.
- Nie używaj nazwy "Claude Code" ani wyglądu Claude Code jako marki tej aplikacji.
- Szanuj `prefers-reduced-motion`.

## Etapy

Rób jeden etap naraz. Po każdym uruchom aplikację, pokaż, co działa, i poczekaj na zgodę.

1. Wygląd: główny ekran jak w makiecie, z przykładowymi danymi. Bez łączenia z Claude.
   Gotowe, gdy okno się otwiera, a wybór agenta, skrzynki ze skillami i "Zasadź agenta" reagują na kliknięcia.
2. Jeden działający agent (Klapsa): czat na żywo, wybór folderu, okno zgody.
   Gotowe, gdy Klapsa odpowiada na wiadomość, a po "Odrzuć" komenda się nie uruchamia.
3. Pozostali agenci: statusy na żywo i najwyżej 2 agentów pracujących naraz, żeby oszczędzać limit planu Pro.
   Gotowe, gdy dwie gruszki pracują równocześnie i każda pokazuje własny status.
4. Szopa: lista, dodawanie i edycja skilli.
   Gotowe, gdy skill dodany w aplikacji pojawia się w `.claude/skills` i agent może go użyć.
5. "Zasadź agenta": tworzenie własnych agentów (imię, rola, instrukcja, narzędzia).
   Animacje: nowa gruszka wyrasta z ziemi, a taczka rusza, gdy agent zaczyna pracę.
   Gotowe, gdy nowy agent zostaje na liście po ponownym uruchomieniu aplikacji.
