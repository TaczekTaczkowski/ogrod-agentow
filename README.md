# Ogród agentów

Aplikacja na Windows: pikselowy ogród, w którym agenci Claude są gruszkami z taczkami.
Piszesz do drzewa Jesion, czego potrzebujesz, a ono wybiera gruszkę, model i skille, a potem rozdaje zadania.

![Podgląd ogrodu](docs/ogrod.png)

## Czego potrzebujesz

- Windows 10 lub 11
- płatnego planu Claude, na przykład Pro (klucz API nie jest potrzebny)
- [Node.js](https://nodejs.org) w wersji LTS
- [Git](https://git-scm.com/download/win)
- konta GitHub, jeśli gruszki mają wysyłać kod (opcjonalnie)

## Instalacja

Otwórz PowerShell (zwykły, nie jako administrator) i wklejaj po jednej linii:

```powershell
git clone https://github.com/TaczekTaczkowski/ogrod-agentow.git
cd ogrod-agentow
npm.cmd install
npm.cmd run skrot
```

Repozytorium jest prywatne, więc przy pierwszej komendzie Git poprosi o zalogowanie do GitHuba w przeglądarce.

Na pulpicie pojawi się skrót **Ogród agentów**. Kliknij go dwa razy, żeby uruchomić aplikację.
Nie przenoś potem pobranego folderu, bo skrót z niego korzysta. Po przeniesieniu uruchom `npm.cmd run skrot` jeszcze raz.

## Połączenie kont

Kliknij w aplikacji ikonę ludzika (**Konta**).

1. **Claude**: kliknij „Połącz”. Otworzy się okno terminala i przeglądarka. Zaloguj się na konto z planem i wróć do aplikacji.
2. **GitHub**: kliknij „Połącz”. Jeśli brakuje narzędzia GitHub CLI, najpierw się zainstaluje, a Windows poprosi o zgodę.
   Potem w oknie zobaczysz kod. Wpisz go na stronie, która się otworzy.

Zielona kropka oznacza połączone konto. Logowanie obsługują oficjalne programy Claude i GitHuba.
Aplikacja nie widzi Twoich haseł i nie zapisuje tokenów.

## Pierwsze kroki

1. Na planecie kliknij **+ Nowy ogród** i wpisz nazwę projektu. Projekty leżą w `C:\CLAUDEGARDEN`, a każdy folder to jedno drzewo.
2. Napisz do Jesiona, co chcesz zrobić.
3. Gdy gruszka chce zmienić plik albo uruchomić komendę, zobaczysz jej pełną treść i przyciski **Zezwól** oraz **Odrzuć**.

## Koszty

- Gruszki korzystają z limitu Twojego planu Claude, tego samego co czat na claude.ai.
- Aplikacja usuwa klucze API ze swojego środowiska i zatrzymuje gruszki, gdy limit się skończy.
- „Zużycie (szacunek)” to orientacyjna wartość, a nie rachunek.
- Dla pewności sprawdź na claude.ai w **Settings > Usage**, czy **Usage credits** są wyłączone.

## Aktualizacja

Zamknij aplikację i w jej folderze uruchom:

```powershell
git pull
npm.cmd install
npm.cmd run build
```

## Gdy coś nie działa

| Problem | Rozwiązanie |
|---|---|
| `node` albo `git` nie jest rozpoznawane | Zainstaluj program z listy wyżej i otwórz nowe okno PowerShell |
| „Uruchom `claude` w terminalu i się zaloguj” | Kliknij **Konta** i połącz Claude |
| Gruszki nic nie robią, a pasek limitu jest pełny | Poczekaj na odnowienie limitu, godzinę zobaczysz po kliknięciu pasków |
| Skrót nie działa | Uruchom `npm.cmd run skrot` w folderze aplikacji |

## Dla rozwijających

- `npm run dev` uruchamia wersję, która odświeża się po zmianach
- `npm run typecheck` sprawdza typy
- `src/main` to proces główny z agentami, `src/renderer` to ekran, `skillbox` to dołączone skille
- Zasady projektu są w [CLAUDE.md](CLAUDE.md)

## Licencje i użytek

Aplikacja jest do osobistego użytku. Udostępnienie jej innym razem z logowaniem claude.ai wymaga zgody Anthropic.
To nie jest oficjalny produkt Anthropic.
Dołączone skille pochodzą z publicznych repozytoriów, a ich licencje są w `skillbox/licencje` i w folderach skilli.
