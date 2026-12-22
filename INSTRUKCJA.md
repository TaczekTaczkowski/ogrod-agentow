# Ogród agentów: instrukcja

Ten plik jest dla Ciebie. `CLAUDE.md` jest dla Claude w terminalu i nie musisz go czytać.

## 1. Wypakuj pliki

Wypakuj `ogrod-agentow.zip` do folderu `PROJEKT` na pulpicie. Ma to wyglądać tak:

```text
PROJEKT
  CLAUDE.md
  INSTRUKCJA.md
  assets
  design
```

Jeśli w `PROJEKT` pojawił się folder `ogrod-agentow`, przenieś jego zawartość poziom wyżej.

## 2. Sprawdź Node.js

Otwórz zwykłego PowerShella, nie jako administrator, i wpisz:

```powershell
node --version
```

- Widzisz numer wersji: idź dalej.
- Widzisz błąd: zainstaluj wersję LTS z https://nodejs.org, otwórz nowe okno i sprawdź jeszcze raz.

## 3. Uruchom Claude w folderze

```powershell
cd ~\desktop\PROJEKT
claude
```

## 4. Zbuduj wygląd (etap 1)

Wklej:

```text
Przeczytaj CLAUDE.md i obejrzyj design/podglad.png oraz makietę.
Zrób tylko etap 1. Najpierw pokaż mi krótki plan. Na końcu uruchom aplikację.
```

Claude będzie pytać o zgodę na komendy. Jeśli jakiejś nie rozumiesz, napisz: "wyjaśnij, co to robi".

Sprawdź okno: kliknij każdą gruszkę, skrzynki w szopie i "Zasadź agenta".
Gdy coś nie pasuje, opisz to zwykłymi słowami albo wklej zrzut ekranu.

## 5. Podłącz pierwszego agenta (etap 2)

Aplikacja użyje Twojego planu Pro. Nie potrzebujesz klucza API.

1. W `claude` wpisz `/status` i sprawdź, czy widać logowanie na Twoje konto Claude. Jeśli nie, wpisz `/login`.
2. Wklej: `Zrób etap 2 z CLAUDE.md.`

Żeby nie zapłacić nic ponad plan:

- Nie ustawiaj zmiennej `ANTHROPIC_API_KEY`.
- Na claude.ai w **Settings > Usage** sprawdź, czy **Usage credits** są wyłączone.

Czat na claude.ai, `claude` w terminalu i Twoje gruszki korzystają ze wspólnego limitu. Gdy się skończy, poczekaj na odnowienie.

## 6. Kolejne etapy

Po każdym sprawdź, czy wszystko działa, i dopiero wtedy wklej następne polecenie:

- `Zrób etap 3 z CLAUDE.md.` Pozostałe gruszki
- `Zrób etap 4 z CLAUDE.md.` Szopa ze skillami
- `Zrób etap 5 z CLAUDE.md.` Własni agenci i animacje

Żeby wrócić do ostatniej rozmowy po przerwie, wpisz w folderze projektu `claude --continue`.
