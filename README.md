<div align="center">

# 🍐 Ogród agentów

**Agenci Claude jako gruszki z taczkami, w pikselowym ogrodzie na Twoim komputerze.**

Piszesz do drzewa, czego potrzebujesz. Drzewo wybiera gruszkę, a gruszka bierze się do pracy. Od razu widać, kto pracuje, a kto czeka na Twoją zgodę.

<img src="docs/gify/ogrod.gif" width="100%" alt="Jesion przyjmuje zadanie, Marian buduje koszyk i prosi o zgodę na uruchomienie testów">

[Instalacja](#instalacja) · [Pierwsze kroki](#pierwsze-kroki) · [Możliwości](#możliwości) · [Bezpieczeństwo](#zgody-i-bezpieczeństwo) · [Koszty](#koszty) · [Pliki](#pliki-projektu) · [Co nowego](ZMIANY.md)

</div>

## Drużyna

<table>
<tr>
<td align="center" width="25%"><img src="docs/gify/postacie/jesion.gif" width="190" alt="Jesion"><br><b>Jesion</b><br>Rozdaje zadania</td>
<td align="center" width="25%"><img src="docs/gify/postacie/gruszkobog.gif" width="190" alt="Gruszko BÓG"><br><b>Gruszko BÓG</b><br>Czuwa nad wszystkimi ogrodami</td>
<td align="center" width="25%"><img src="docs/gify/postacie/bozek.gif" width="190" alt="Bożek"><br><b>Bożek</b><br>Mieszka na pulpicie i prowadzi biuro</td>
<td align="center" width="25%"><img src="docs/gify/postacie/klapsa.gif" width="190" alt="Marian"><br><b>Marian Złota Rączka</b><br>Kowal. Buduje i wozi kod</td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/gify/postacie/lukasowka.gif" width="190" alt="Gruszlock"><br><b>Gruszlock Holmes</b><br>Tropiciel. Szuka błędów</td>
<td align="center" width="25%"><img src="docs/gify/postacie/faworytka.gif" width="190" alt="Gruszkasso"><br><b>Pablo Gruszkasso</b><br>Bard. Dba o wygląd i modele 3D</td>
<td align="center" width="25%"><img src="docs/gify/postacie/konferencja.gif" width="190" alt="Gruszkiewicz"><br><b>Adam Gruszkiewicz</b><br>Mag. Pisze teksty i dokumentację</td>
<td align="center" width="25%"><img src="docs/gify/postacie/pestka.gif" width="190" alt="Egon"><br><b>Egon Pestka</b><br>Strateg. Pomaga planować</td>
</tr>
</table>

Naraz pracują najwyżej dwie postacie, żeby oszczędzać limit planu. Egon dołącza, gdy w menu klikniesz **Zasadź agenta**.

## Ekrany

Kliknij nagranie, żeby je powiększyć. Projekty, maile i konta są na nich zmyślone.

<table>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/uklad.gif" width="100%" alt="Układ projektów"><br><b>Układ projektów</b><br>Trzy planety: zwykłe projekty, gry na Roblox i modele z Blockbencha. Każde drzewo to jeden projekt.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/zalaczniki.gif" width="100%" alt="Pliki w rozmowie"><br><b>Pliki w rozmowie</b><br>Wklejasz zdjęcie albo upuszczasz plik, a gruszka go ogląda.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/niebo.gif" width="100%" alt="Gruszko BÓG"><br><b>Gruszko BÓG</b><br>Ocenia ogrody, pilnuje commitów i GitHuba.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/galaktyka.gif" width="100%" alt="Galaktyka skilli"><br><b>Galaktyka skilli</b><br>Planety to repozytoria, z których dodajesz gruszkom skille.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/biuro.gif" width="100%" alt="Biuro Bożka"><br><b>Biuro Bożka</b><br>Poczta, pliki i kalendarz. Nic nie wyjdzie bez Twojej zgody.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/spojrzenie.gif" width="100%" alt="Spojrzenie na ekran"><br><b>Spojrzenie na ekran</b><br>Zaznaczasz fragment ekranu, a bożek go wyjaśnia.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/menu.gif" width="100%" alt="Menu i ustawienia"><br><b>Menu i ustawienia</b><br>Wszystkie miejsca, zużycie planu i konta pod jednym przyciskiem.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/wigilia.gif" width="100%" alt="Wigilia"><br><b>Wigilia</b><br>Co roku 24 grudnia gruszki siadają do stołu.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/bozek.gif" width="62%" alt="Bożek na pulpicie"><br><b>Bożek na pulpicie</b><br>Tańczy do muzyki, przynosi wiadomości i odpowiada bez otwierania aplikacji.</td>
<td width="50%"></td>
</tr>
</table>

## Instalacja

Potrzebujesz:

- Windows 10 lub 11
- płatnego planu Claude, na przykład Pro (klucz API nie jest potrzebny)
- [Node.js](https://nodejs.org) w wersji LTS
- [Git](https://git-scm.com/download/win)

Otwórz PowerShell (zwykły, nie jako administrator) i wklejaj po jednej linii:

```powershell
git clone https://github.com/TaczekTaczkowski/ogrod-agentow.git
cd ogrod-agentow
npm.cmd install
npm.cmd run skrot
```

Na pulpicie pojawi się skrót **Ogród agentów**. Nie przenoś potem pobranego folderu, bo skrót z niego korzysta. Po przeniesieniu uruchom `npm.cmd run skrot` jeszcze raz.

**Aktualizacja:** zamknij aplikację i w jej folderze uruchom kolejno `git pull`, `npm.cmd install` i `npm.cmd run build`.

## Pierwsze kroki

1. Otwórz **Menu > Ustawienia > Konta** i przy Claude kliknij **Połącz**. Zaloguj się w przeglądarce na konto z planem.
2. W menu wybierz **Układ projektów** i kliknij **+ Nowy ogród**. Projekty leżą w `C:\CLAUDEGARDEN`, a każdy folder to jedno drzewo.
3. Jeśli chcesz, odpowiedz na trzy krótkie pytania. Gruszko BÓG ułoży z nich plan, a praca zacznie się po Twoim **Zezwól**.
4. W ogrodzie kliknij **Co robimy?** i napisz do Jesiona. Możesz też kliknąć gruszkę i napisać prosto do niej.
5. Gdy gruszka chce zmienić plik albo uruchomić komendę, zobaczysz pełną treść i przyciski **Zezwól** oraz **Odrzuć**.

| Skrót | Co robi |
|---|---|
| Ctrl+1 do Ctrl+9 | Przechodzi do ogrodu o tym numerze |
| Ctrl+0 | Otwiera Gruszko BOGA |
| Alt+← i Alt+→ | Poprzedni i następny ekran, tak jak strzałki w lewym dolnym rogu |
| Escape | Chowa rozmowę albo wraca do ogrodu |
| Ctrl+V w polu wiadomości | Dołącza zdjęcie ze schowka |
| Ctrl+Alt+B | Spojrzenie na ekran |

### Pozostałe konta

Wszystkie są opcjonalne. Zielona kropka oznacza połączone konto.

- **GitHub**: do wysyłania kodu. Jeśli brakuje narzędzia GitHub CLI, najpierw się zainstaluje. Kod z okna wpisz na stronie, która się otworzy.
- **Google**: dla bożka. Na stronie Claude połącz **Gmail**, **Google Drive** i **Google Calendar**.
- **Vercel**: do publikowania stron. Za pierwszym razem pobierze się program Vercela, około 140 MB.
- **Roblox**: pokazuje tylko nazwę konta. W Roblox Studio można budować też bez niego.

## Możliwości

### Język polski i angielski

Na dole menu wybierz **Polski** albo **English**. Zmienią się teksty we wszystkich oknach, a agenci dostaną zasadę, by odpowiadać w tym języku. Imiona postaci i dawne wiadomości zostają bez zmian.

### Pliki i zdjęcia w rozmowie

Kliknij spinacz, upuść pliki na rozmowę albo wklej zdjęcie przez Ctrl+V. Jedna wiadomość mieści 8 plików, do 20 MB każdy i 50 MB razem.

Gruszka czyta dołączone pliki bez pytania. Bożek nie ma dostępu do plików na dysku, więc przyjmuje tylko zdjęcia, PDF-y i krótkie pliki tekstowe. Kopie leżą w `%APPDATA%\Ogród agentów\zalaczniki`, a te starsze niż 30 dni znikają przy starcie aplikacji.

### Karmienie i podlewanie

Po udanym zadaniu nad gruszką pojawia się przycisk **Nakarm**, a nad Jesionem **Podlej**. Jesion czeka, aż skończą wszystkie gruszki. Jedno zadanie to jedna nagroda. To tylko zabawa: nie zużywa limitu planu.

### Gruszko BÓG

Sprawdza ogrody i zleca poprawki. Po jednej Twojej wiadomości wraca do ogrodu najwyżej 3 razy, żeby nie zużyć całego limitu.

| Tryb | Co robi |
|---|---|
| **Narada** | Pyta, co zmienić, i każda zmiana czeka na Twoją zgodę. Ten tryb jest włączony na początku. |
| **Równowaga** | Drobiazgi rozstrzyga sam, o ważne sprawy pyta. |
| **Rozkaz** | Sam ocenia, zleca poprawki i odpowiada na prośby gruszek o zgodę. |

W zakładce **Commity i GitHub** zrobisz commit, wyślesz go na GitHuba albo opublikujesz stronę na Vercelu. Nowe repozytoria są zawsze prywatne, a opublikowana strona jest widoczna dla wszystkich.

### Galaktyka skilli

Skill to instrukcja, która uczy gruszkę konkretnej pracy. Na początku w szopie jest 15 skilli. W galaktyce znajdziesz kolejne na GitHubie i dodasz je jednym kliknięciem.

### Bożek i jego biuro

Mała złota gruszka stoi na pulpicie. Kliknij ją, żeby porozmawiać, albo przeciągnij w inne miejsce. Prawy przycisk myszy otwiera menu. Gdy używasz aplikacji, bożek przechodzi na jej ekran.

W biurze streszcza nieprzeczytane maile, przygotowuje odpowiedzi, szuka plików na Dysku i zapisuje wydarzenia w kalendarzu. Maile sprawdza tylko na Twoje kliknięcie. W biurze ukryto też 13 sekretów.

**Spojrzenie na ekran** (Ctrl+Alt+B) robi zdjęcie ekranu. Możesz zaznaczyć fragment i wybrać polecenie. Nic nie wychodzi z komputera, dopóki go nie wyślesz, a aplikacja nie zapisuje zdjęcia na dysku.

### Gry na Roblox (wersja próbna)

1. Otwórz projekt w Roblox Studio i zapisz go raz ręcznie.
2. W Asystencie wejdź w **... > Manage MCP Servers** i włącz **Enable Studio as MCP server**.
3. Na planecie Roblox kliknij stan połączenia pod tytułem, a potem **Sprawdź**.

Marian buduje, a Gruszlock ogląda i testuje. W ogrodzie gry są przyciski **Rozejrzyj się**, **Przetestuj**, **Przed publikacją** i **Kopia gry**. Gruszki mają zakaz publikowania gry i wydawania Robuxów.

### Modele w Blockbenchu (wersja próbna)

Potrzebny jest [Blockbench](https://www.blockbench.net) i wtyczka [Blockbench MCP](https://github.com/jasonjgardner/blockbench-mcp-plugin). To osobny projekt innego autora, więc dodajesz ją samodzielnie:

1. Na planecie Blockbench kliknij stan połączenia, potem **Jak podłączyć** i **Kopiuj adres wtyczki**.
2. W Blockbenchu wejdź w **File > Plugins > Load Plugin from URL**, wklej adres i zatwierdź.
3. Wróć do aplikacji i kliknij **Sprawdź**.

Modele buduje Pablo. Ogląda bez pytania, a zmiany pokazuje w oknie zgody. Auto-zgoda przepuszcza pracę nad modelem oraz pliki w folderze projektu. O pliki spoza niego i adresy internetowe Pablo zawsze pyta. Uruchamianie dowolnego kodu w Blockbenchu jest zablokowane.

### Paczki grafik

Paczka zmienia wygląd aplikacji, tak jak texture pack w grze. To folder z obrazkami i ustawieniami, bez kodu. Znajdziesz je w **Menu > Ustawienia > Paczki grafik**.

- **Retro look** jest dołączona i przywraca gruszki z pierwszej wersji ogrodu.
- **Nowa z domyślnych** zapisuje obecne grafiki w nowym folderze. Przerób obrazki i wróć do aplikacji, a zmiany same się pokażą. Rozmiary opisuje `CZYTAJ.txt` w tym folderze.
- **Wczytaj folder** dodaje paczkę od kogoś innego.

Poza `pack.json` każdy plik jest opcjonalny. Czego paczka nie ma, to rysuje aplikacja.

## Zgody i bezpieczeństwo

- Gruszki czytają pliki projektu bez pytania. Zmiany i komendy czekają na **Zezwól**.
- **Auto-zgoda** w menu wyłącza większość pytań. Na początku jest wyłączona, a po włączeniu przycisk menu robi się żółty.
- Nawet przy Auto-zgodzie aplikacja pyta o pocztę, zmiany na Dysku i w kalendarzu, wysyłanie na GitHuba, publikację strony i znane komendy, które wysyłają coś do internetu. Skrypt, który wysyła coś w środku, może jednak przejść bez pytania.
- Aplikacja nie widzi Twoich haseł i nie zapisuje tokenów. Logowanie obsługują oficjalne programy i przeglądarka.
- Rozmowy, w tym treść maili streszczonych przez bożka, zapisują się w `%APPDATA%\Ogród agentów\rozmowy.md`, tylko na tym komputerze.
- Jesion, gruszki i Gruszko BÓG pamiętają rozmowy po ponownym uruchomieniu. Bożek zaczyna od nowa.
- W tych samych danych aplikacji leży krótka notatka o każdym projekcie: ustalenia Jesiona i 6 ostatnich zadań.

## Koszty

- Gruszki korzystają z limitu Twojego planu Claude, tego samego co czat na claude.ai.
- Aplikacja usuwa klucze API ze swojego środowiska i zatrzymuje gruszki, gdy limit się skończy.
- Przy dużym zadaniu postać robi przerwę i pyta: **Kontynuuj** albo **Zakończ**. To ochrona limitu, a nie opłata.
- Przerwa przychodzi też, gdy zużycie planu dojdzie do 80%. Oba progi zmienisz w **Menu > Ustawienia > Zużycie planu**.
- Jesion i Gruszko BÓG pracują na modelu Sonnet. Opus włącza się tylko przy najtrudniejszych sprawach.
- Drobną prośbę do Jesiona sprawdza najpierw tani model Haiku i przekazuje ją prosto do jednej gruszki.
- Do nowego zadania od Jesiona gruszka zaczyna krótką rozmowę z notatką o projekcie zamiast całej dawnej historii. Sam zrobisz to przyciskiem **Nowy temat? Zacznij nową rozmowę** pod ostatnią wiadomością.
- Gruszko BÓG zleca najwyżej jedną poprawkę, a potem pyta, czy kontynuować.
- Po kliknięciu paska limitu zobaczysz, kto ile zużył w ostatnich 7 dniach. „Zużycie (szacunek)” to orientacyjna wartość, a nie rachunek.
- Dla pewności sprawdź na claude.ai w **Settings > Usage**, czy **Usage credits** są wyłączone.

## Gdy coś nie działa

| Problem | Rozwiązanie |
|---|---|
| `node` albo `git` nie jest rozpoznawane | Zainstaluj program z listy wyżej i otwórz nowe okno PowerShell |
| „Uruchom `claude` w terminalu i się zaloguj” | Otwórz **Menu > Ustawienia > Konta** i połącz Claude |
| Gruszki nic nie robią, a pasek limitu jest pełny | Poczekaj na odnowienie limitu. Godzinę zobaczysz po kliknięciu paska |
| „Blockbench niepodłączony” | Otwórz Blockbencha z wtyczką i kliknij **Sprawdź** |
| Skrót nie działa | Uruchom `npm.cmd run skrot` w folderze aplikacji |

## Pliki projektu

Aplikacja używa Electrona, Reacta, TypeScriptu i Claude Agent SDK. Postacie i sceny rysuje kod na płótnie, bez gotowych obrazków.

```text
src/
├─ main/                  proces główny: tu działają agenci
│  ├─ index.ts            okna i połączenie z ekranem
│  ├─ keeper.ts           ogrody, postacie i ustawienia
│  ├─ agent.ts            jedna postać: rozmowa z SDK, zgody i przerwy
│  ├─ personas.ts         charaktery i instrukcje postaci
│  ├─ tree.ts, heaven.ts  narzędzia Jesiona i Gruszko BOGA
│  ├─ slots.ts            najwyżej dwie pracujące postacie naraz
│  ├─ uploads.ts, photo.ts  załączniki i zdjęcia
│  ├─ memory.ts, journal.ts pamięć i zapis rozmów
│  ├─ studio.ts, roblox.ts  Roblox Studio i konto Roblox
│  ├─ blockbench.ts       co wolno Pablowi w Blockbenchu
│  ├─ office.ts, pal.ts, look.ts  biuro, bożek na pulpicie, zdjęcie ekranu
│  ├─ git.ts, github.ts, vercel.ts  commity, skille z GitHuba, publikacja
│  └─ packs.ts            sprawdzanie paczek grafik
├─ preload/index.ts       jedyne funkcje dostępne dla ekranu
├─ renderer/src/          ekran w Reakcie
│  ├─ App.tsx, Garden.tsx ogród
│  ├─ Trail.tsx           strzałki Wstecz i Dalej
│  ├─ Space.tsx           Układ projektów i Galaktyka skilli
│  ├─ Conversation.tsx, Attachments.tsx  rozmowa i załączniki
│  ├─ Heaven.tsx, Office.tsx, Pal.tsx, Look.tsx  pozostałe ekrany i okna
│  ├─ styles.css          wygląd okienek
│  └─ world/              rysowanie scen i postaci
│     ├─ pixel.ts         pędzle i siatka pikseli
│     ├─ world.ts         ogród, pear.ts: gruszki, rpg.ts: stroje, cart.ts: taczki
│     ├─ space.ts         planety i galaktyka
│     └─ skin.ts, dress.ts  zakładanie paczki grafik
└─ shared/                typy, paleta kolorów, format paczek i teksty
   ├─ i18n.ts            wybór języka
   └─ en.ts              angielskie tłumaczenia
docs/gify/                nagrania do tego pliku
ikona/                    ikona aplikacji
paczki/retro-look/        dołączona paczka grafik
skillbox/                 dołączone skille i ich licencje
skrypty/skrot.ps1         skrót na pulpicie
```

| Komenda | Co robi |
|---|---|
| `npm run dev` | Uruchamia wersję, która odświeża się po zmianach |
| `npm run typecheck` | Sprawdza typy |
| `npm run build` | Buduje aplikację do folderu `out` |

## Licencje i użytek

Aplikacja jest do osobistego użytku. Udostępnienie jej innym razem z logowaniem claude.ai wymaga zgody Anthropic. To nie jest oficjalny produkt Anthropic, Roblox ani Blockbench.

Dołączone skille pochodzą z publicznych repozytoriów, a ich licencje są w `skillbox/licencje` i w folderach skilli. Licencja czcionki VT323 jest w `src/renderer/src/font`.
