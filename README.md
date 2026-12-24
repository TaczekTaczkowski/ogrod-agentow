<div align="center">

# 🍐 Ogród agentów

**Twój zespół agentów Claude, tylko że to gruszki z taczkami.**

Piszesz do drzewa, czego potrzebujesz. Drzewo wybiera gruszkę, model i skille, a gruszka bierze taczkę i jedzie do pracy.

<img src="docs/gify/ogrod.gif" width="100%" alt="Jesion rozdaje zadania, a gruszki pracują i proszą o zgodę">

[Instalacja](#instalacja) · [Pierwsze kroki](#pierwsze-kroki) · [Bożek](#bożek-na-pulpicie) · [Biuro](#biuro) · [Koszty](#koszty) · [Co nowego](ZMIANY.md)

</div>

## 🌳 Poznaj ekipę

<table>
<tr>
<td align="center" width="25%"><img src="docs/gify/postacie/jesion.gif" width="190" alt="Jesion"><br><b>Jesion</b><br>Rozdaje zadania</td>
<td align="center" width="25%"><img src="docs/gify/postacie/gruszkobog.gif" width="190" alt="Gruszko BÓG"><br><b>Gruszko BÓG</b><br>Czuwa nad wszystkimi ogrodami</td>
<td align="center" width="25%"><img src="docs/gify/postacie/bozek.gif" width="190" alt="Bożek"><br><b>Bożek</b><br>Mieszka na pulpicie i tańczy do muzyki</td>
<td align="center" width="25%"><img src="docs/gify/postacie/klapsa.gif" width="190" alt="Marian"><br><b>Marian Złota Rączka</b><br>Buduje i wozi kod</td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/gify/postacie/lukasowka.gif" width="190" alt="Gruszlock"><br><b>Gruszlock Holmes</b><br>Szuka błędów</td>
<td align="center" width="25%"><img src="docs/gify/postacie/faworytka.gif" width="190" alt="Gruszkasso"><br><b>Pablo Gruszkasso</b><br>Dba o wygląd</td>
<td align="center" width="25%"><img src="docs/gify/postacie/konferencja.gif" width="190" alt="Gruszkiewicz"><br><b>Adam Gruszkiewicz</b><br>Pisze teksty</td>
<td align="center" width="25%"><img src="docs/gify/postacie/pestka.gif" width="190" alt="Egon"><br><b>Egon Pestka</b><br>Pomaga planować</td>
</tr>
</table>

## 🎬 Zobacz każdy ekran

Kliknij nagranie, żeby je powiększyć. Projekty, maile i konta są na nich zmyślone.

<table>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/planeta.gif" width="100%" alt="🌍 Wybór ogrodu"><br><b>🌍 Wybór ogrodu</b><br>Każde drzewo na planecie to jeden projekt.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/galaktyka.gif" width="100%" alt="🌌 Galaktyka skilli"><br><b>🌌 Galaktyka skilli</b><br>Planety to repozytoria, z których dodajesz gruszkom skille.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/niebo.gif" width="100%" alt="☀️ Gruszko BÓG"><br><b>☀️ Gruszko BÓG</b><br>Ocenia ogrody, pilnuje commitów i GitHuba.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/biuro.gif" width="100%" alt="📬 Biuro Bożka"><br><b>📬 Biuro Bożka</b><br>Poczta, pliki i kalendarz. Nic nie wyjdzie bez Twojej zgody.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/bozek.gif" width="100%" alt="🎧 Bożek na pulpicie"><br><b>🎧 Bożek na pulpicie</b><br>Przynosi wiadomości, rozmawia i tańczy.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/rozmowa.gif" width="100%" alt="💬 Osobne okno rozmowy"><br><b>💬 Osobne okno rozmowy</b><br>Rozmowa z każdą postacią, obok innych programów.</td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><img src="docs/gify/spojrzenie.gif" width="100%" alt="🔍 Spojrzenie na ekran"><br><b>🔍 Spojrzenie na ekran</b><br>Zaznaczasz fragment, a bożek go wyjaśnia.</td>
<td align="center" width="50%" valign="top"><img src="docs/gify/konta.gif" width="100%" alt="🔑 Menu i konta"><br><b>🔑 Menu i konta</b><br>Wszystkie miejsca i logowania w jednym menu.</td>
</tr>
</table>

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

Na pulpicie pojawi się skrót **Ogród agentów**. Kliknij go dwa razy, żeby uruchomić aplikację.
Nie przenoś potem pobranego folderu, bo skrót z niego korzysta. Po przeniesieniu uruchom `npm.cmd run skrot` jeszcze raz.

## Połączenie kont

Rozwiń menu u góry ekranu i wybierz **Konta**.

1. **Claude**: kliknij „Połącz”. Otworzy się okno terminala i przeglądarka. Zaloguj się na konto z planem i wróć do aplikacji.
2. **GitHub**: kliknij „Połącz”. Jeśli brakuje narzędzia GitHub CLI, najpierw się zainstaluje, a Windows poprosi o zgodę.
   Potem w oknie zobaczysz kod. Wpisz go na stronie, która się otworzy.
3. **Google** (dla bożka): kliknij „Połącz”. Otworzy się strona Claude z listą usług. Zaloguj się tam na to samo konto Claude,
   przy **Gmail**, **Google Drive** i **Google Calendar** kliknij **Connect**, zaloguj się w Google i wróć do aplikacji.

4. **Vercel** (do publikowania stron, opcjonalnie): kliknij „Połącz”. Za pierwszym razem pobierze się program Vercela, około 140 MB. Dokończ logowanie w przeglądarce.
5. **Roblox** (opcjonalnie): kliknij „Połącz” i zrób kroki z ekranu. Potrzebny jest własny Client ID ze strony Roblox. Budować w Studiu można też bez tego.

Zielona kropka oznacza połączone konto. Logowanie do Claude, GitHuba i Vercela obsługują ich oficjalne programy, a do Roblox przeglądarka.
Aplikacja nie widzi Twoich haseł i nie zapisuje tokenów.

## Pierwsze kroki

Po uruchomieniu aplikacja otwiera ostatni ogród i od razu możesz pisać. Jeśli brakuje logowania, zobaczysz to nad polem wiadomości.

1. Na planecie kliknij **+ Nowy ogród** i wpisz nazwę projektu. Projekty leżą w `C:\CLAUDEGARDEN`, a każdy folder to jedno drzewo.
2. Napisz do Jesiona, co chcesz zrobić.
3. Gdy gruszka chce zmienić plik albo uruchomić komendę, zobaczysz jej pełną treść i przyciski **Zezwól** oraz **Odrzuć**.

## Gruszko BÓG

Otwórz go przyciskiem z jego portretem albo skrótem Ctrl+0. Napisz, który ogród ma sprawdzić.

| Tryb | Co robi |
|---|---|
| **Rozkaz** | Sam ocenia i zleca poprawki. Zmiany plików i commity przechodzą bez pytania. |
| **Równowaga** | Drobiazgi rozstrzyga sam, o ważne sprawy pyta. |
| **Narada** | Pyta, co zmienić, i każda zmiana czeka na Twoją zgodę. Ten tryb jest włączony na początku. |

Wysyłanie na GitHuba zawsze czeka na Twoje **Zezwól**. Komendy też, chyba że włączysz tryb Rozkaz albo „Auto-zgoda” (opis niżej).
Po jednej Twojej wiadomości Gruszko BÓG sprawdza wyniki najwyżej 3 razy, żeby nie zużyć całego limitu.

W zakładce **Commity i GitHub** zobaczysz commity każdego ogrodu. Możesz tam też zrobić commit i wysłać go na GitHuba.
Nowe repozytoria są zawsze prywatne.

Projekt zmieniasz strzałkami przy drzewie albo na klawiaturze. Kliknij drzewo w dłoniach, żeby wejść do ogrodu.

## Publikowanie strony (wersja próbna)

W zakładce **Commity i GitHub** kliknij **Opublikuj na Vercelu**. Zobaczysz konto, nazwę projektu, liczbę plików i to, czy obecna strona zostanie zastąpiona.
Nic nie zostanie wysłane, dopóki nie klikniesz **Zezwól**. Opublikowana strona jest widoczna dla wszystkich w internecie.

## Gry na Roblox (wersja próbna)

Na ekranie „Wybierz ogród” kliknij **Planeta Roblox**, a potem **+ Nowa gra**. W folderze ogrodu leżą tylko notatki i kopie, a sama gra jest w Roblox Studio.

1. Otwórz projekt w Roblox Studio i zapisz go raz ręcznie.
2. W Asystencie wejdź w **... > Manage MCP Servers** i włącz **Enable Studio as MCP server**.
3. Na planecie Roblox kliknij **Sprawdź**. Gdy Studio jest podłączone, wejdź do ogrodu gry. Marian buduje, a Gruszlock ogląda i testuje.

Nad polem rozmowy w ogrodzie gry są przyciski:

- **Rozejrzyj się**: Marian opisze grę i podpowie następne kroki.
- **Przetestuj**: Gruszlock uruchomi próbną grę i poszuka błędów. Włączenie gry czeka na Twoją zgodę, chyba że działa „Auto-zgoda”.
- **Przed publikacją**: Gruszlock poszuka luk dla oszustów, problemów z zapisem, podejrzanych skryptów i kłopotów na telefonie.
- **Kopia gry**: skopiuje zapisany plik gry do folderu `kopie`. Najpierw zapisz grę w Studiu do pliku na komputerze. Za pierwszym razem wskaż ten plik.

Przy nowym projekcie możesz odpowiedzieć na trzy krótkie pytania. Gruszko BÓG ułoży z nich plan, a praca zacznie się dopiero po Twoim „Zezwól”. Działa to też dla zwykłych projektów.

Marian czyta grę bez pytania, a każda zmiana czeka na **Zezwól**, chyba że włączysz „Auto-zgoda”. Ma zakaz publikowania gry i wydawania Robuxów.

## Ekran ogrodu

- Kliknij gruszkę albo Jesiona, a z prawej wysunie się rozmowa. Chowa ją krzyżyk albo Escape.
- **Co robimy?** na dole otwiera rozmowę z Jesionem, który rozdziela pracę.
- Skille gruszki i narzędzia Roblox Studio są pod przyciskami u góry rozmowy.
- Reszta jest w jednym menu w lewym górnym rogu: miejsca, powiadomienia, Auto-zgoda, „Zasadź agenta” i ustawienia.
- Pasek po prawej pokazuje ten limit planu, który skończy się pierwszy. Kliknij go po szczegóły.
- Prośby o zgodę widać zawsze, także przy schowanej rozmowie. Model gruszki zobaczysz po najechaniu na jej imię.

## Wigilia

Co roku 24 grudnia w ogrodzie pojawia się przycisk **Zacznij Wigilię**. Zapada zimowa noc, a gruszki siadają do stołu. Gruszka, która pracuje, zostaje przy swojej robocie i dosiada się później.

- **Opłatek**: każda gruszka składa Ci życzenia.
- **Podziękuj**: gruszki skaczą z radości.
- **Prezenty**: każda dostaje coś dla siebie.
- **Kolęda**: pozytywka gra „Cichą noc”. Na początku jest wyłączona.
- **Zakończ**: wraca zwykły ogród.

Kliknij stół, żeby poznać dwanaście potraw. Wigilia nie wysyła zapytań do Claude, więc nie zużywa limitu. Działa z domyślnymi grafikami i z paczkami, a paczka może mieć własny stół w pliku `wigilia/stol.png`.

## Bożek na pulpicie

Mała złota gruszka w prawym dolnym rogu ekranu to osobny agent, który prowadzi biuro. Łączy też z Gruszko BOGIEM.

- **Kliknij go**, żeby porozmawiać bez otwierania aplikacji. U góry wybierasz, czy piszesz do bożka, czy do Gruszko BOGA. Tu też zatwierdzasz ich prośby.
- **Dymek** pojawia się, gdy ktoś skończył pracę albo o coś pyta. Obrazek pokazuje, czy to drzewo, czy Gruszko BÓG.
- **Prawy przycisk myszy** otwiera menu: **DO BIURA**, otwórz ogród, schowaj bożka, zakończ aplikację.

Gdy używasz aplikacji, bożek przechodzi na jej ekran: w ogrodzie staje obok gruszek, w kosmosie unosi się w nieważkości, a w niebie siada Gruszko BOGU na ramieniu.
Tam też możesz go kliknąć. Gdy przełączysz się na inny program, wraca na pulpit.

Po zamknięciu okna aplikacji bożek zostaje na pulpicie. Żeby wyłączyć wszystko, wybierz z jego menu **Zakończ aplikację**.
Schowanego bożka przywrócisz w rozwijanym menu, przełącznikiem **Bożek na pulpicie**. Gdy jest schowany, powiadomienia pokazuje Windows.
Wcześniejsze wiadomości są w menu, w **Powiadomienia**.

Gdy na komputerze gra muzyka, bożek zakłada słuchawki i tańczy, także w aplikacji i w biurze. Aplikacja pyta Windows tylko o to, czy coś gra: niczego nie nagrywa i nie czyta tytułów.
Filmy w przeglądarce Windows też zwykle zgłasza jako muzykę. Rytm tańca jest stały, bo tempa piosenki aplikacja nie zna.

## Biuro

Bożek wskakuje do osobnego okna z biurkiem i wielkim ekranem.

- **Sprawdź pocztę**: bożek streszcza do 12 nieprzeczytanych maili z ostatnich 7 dni. Robi to tylko na Twoje kliknięcie, żeby oszczędzać limit planu.
- **Odpowiedz**: piszesz w skrócie, co przekazać. Gotowy tekst zobaczysz w oknie zgody i dopiero po **Zezwól** zostanie wysłany.
- **Opowiedz więcej**: bożek czyta cały wątek i opowiada w czacie.
- **Ignoruj**: mail znika z ekranu biura. W Gmailu nic się nie zmienia.
- **Arkusze i dokumenty**: lista plików z Dysku. O ich treść zapytaj w czacie.
- **Kalendarz**: plany na dziś, 7 albo 30 dni. Nowe wydarzenie wpisujesz zwykłym zdaniem, np. „dentysta w piątek o 15”. Możesz też zmieniać i usuwać wydarzenia, odpowiadać na zaproszenia i dołączać do spotkań Meet. O wolny termin zapytaj w czacie.

Bożek czyta pocztę, pliki i kalendarz bez pytania, ale każda zmiana na koncie Google wymaga zgody. Nie ma dostępu do plików na komputerze ani do komend.
Treść maili trafia do Claude, a zapis rozmowy zostaje na tym komputerze w folderze `.claude`, tak jak rozmowy gruszek.

## Zapis rozmów

Wszystkie rozmowy z agentami dopisują się do pliku `rozmowy.md`. Żeby go otworzyć, wklej w pasek adresu Eksploratora: `%APPDATA%\Ogród agentów\rozmowy.md`.
Są tam też rozmowy z bożkiem, więc plik może zawierać treść maili. Leży tylko na tym komputerze.

Jesion, gruszki i Gruszko BÓG pamiętają rozmowy po ponownym uruchomieniu, osobno w każdym ogrodzie. W czacie wraca ostatnie 100 wiadomości.
Gdy zamkniesz aplikację w trakcie pracy, zobaczysz, co zostało przerwane. Nic nie rusza samo, żeby nie zużywać limitu: napisz „dokończ”.
Pamięć leży w `%APPDATA%\Ogród agentów\pamiec`. Bożek po ponownym uruchomieniu zaczyna od nowa, bo w jego rozmowach bywa treść maili.

## Koszty

- Gruszki korzystają z limitu Twojego planu Claude, tego samego co czat na claude.ai.
- Aplikacja usuwa klucze API ze swojego środowiska i zatrzymuje gruszki, gdy limit się skończy.
- „Zużycie (szacunek)” to orientacyjna wartość, a nie rachunek.
- Przy dużym zadaniu postać robi przerwę i pyta: „Kontynuuj” albo „Zakończ”. To ochrona limitu, a nie opłata.
- Przerwa przychodzi też, gdy zużycie planu dojdzie do 80%. Oba progi zmienisz w **Menu > Ustawienia > Zużycie planu**.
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

## Licencje i użytek

Aplikacja jest do osobistego użytku. Udostępnienie jej innym razem z logowaniem claude.ai wymaga zgody Anthropic.
To nie jest oficjalny produkt Anthropic.
Dołączone skille pochodzą z publicznych repozytoriów, a ich licencje są w `skillbox/licencje` i w folderach skilli.

## Wygląd: jedna siatka i jedna paleta

- Piksel gry ma wszędzie ten sam rozmiar: 1,6 piksela CSS, czyli 2x2 piksele ekranu przy skali 125%. Przy innej skali aplikacja sama lekko zmienia powiększenie.
- Kolory są tylko z `src/shared/palette.ts`. Wyjątkiem są paczki grafik. Pędzle z `world/pixel.ts` same dobierają najbliższy, a przezroczystość zamieniają w kratkę 2x2. Przy paczce z większymi obrazkami te same pędzle rysują gładko.
- Okienka mają pikselowe rogi, obrys tuszem i twardy cień, jak w komiksie. Wszystkie teksty są pisane pikselową czcionką VT323. Czcionka i jej licencja leżą w `src/renderer/src/font`. Paczka grafik może podać własną.
- Rysunki trzymają się siatki pikseli gry, a ruch jest płynny: do 60 klatek na sekundę, a 30, gdy okno nie jest aktywne.

## Paczki grafik

Paczka zmienia wygląd aplikacji, podobnie jak texture pack w grze. To zwykły folder z obrazkami PNG i ustawieniami, bez żadnego kodu. Znajdziesz je w menu, w **Paczki grafik**.

- **Retro look:** dołączona do aplikacji. Przywraca gruszki i taczki z pierwszej wersji ogrodu. Leży w `paczki/retro-look`.
- **Zrób własną:** kliknij „Nowa z domyślnych”. Aplikacja zapisze obecne grafiki w nowym folderze i go otworzy. Przerób obrazki, włącz paczkę i po każdym zapisie wróć do okna aplikacji, a zmiany same się pokażą. Rozmiary i ustawienia opisuje `CZYTAJ.txt` w tym folderze.
- **Podziel się:** wyślij cały folder paczki. Druga osoba klika „Wczytaj folder”.
- **Zmień tylko część:** poza `pack.json` każdy plik można usunąć, wtedy zostaje domyślna grafika.

Paczka może podmienić ciała, buty i portrety gruszek i bożka, taczki, tło ogrodu (`tlo.jpg` albo `tlo.png`) oraz całą paletę kolorów, której używają rysunki. Obrazki poza tłem mają stały rozmiar albo jego wielokrotność, najwięcej 8 razy. Większe aplikacja rysuje w pełnej ostrości ekranu, więc paczka może używać zdjęć i grafiki 3D. Ręce, twarz i koło taczki rysuje kod, a w `pack.json` można zmienić kolor rąk, przesunąć twarz albo wyłączyć twarz i koło.

Paczka może też dodać obrazki, których nie ma w domyślnych: gałki oczne patrzące na kursor, zamknięte oczy, otwarte usta, ręce, koło taczki, całego Jesiona, wiewiórkę, Gruszko BOGA, planety i galaktykę, biuro bożka oraz narzędzia i rekwizyty z wygłupów. W folderze `gui` może mieć własne ramki dymków, okienek i przycisków, tło paneli, ikony, czcionki oraz kolory tekstu i okienek. Nazwy i rozmiary są w `CZYTAJ.txt`. Czego paczka nie ma, to rysuje kod.

Paczki leżą w `%APPDATA%\Ogród agentów\paczki`. Format: `src/shared/packs.ts`, sprawdzanie plików: `src/main/packs.ts`, zakładanie: `src/renderer/src/world/skin.ts`, okienka i teksty: `src/renderer/src/world/dress.ts`.

## Przenoszenie bożka i większe rozmowy

- Bożka na pulpicie można złapać myszą i postawić na dole ekranu albo posadzić na chmurce w lewym lub prawym górnym rogu. Zostaje tam, także po ponownym uruchomieniu. To samo jest w menu pod prawym przyciskiem: „Przenieś bożka”.
- Okienko rozmowy z bożkiem powiększa się za narożnik lub krawędź, a panel z boku okna za kreskę na lewej krawędzi.
- Przycisk z dwoma kwadratami otwiera rozmowę w osobnym oknie. „Przyłącz” wraca do rozmowy w aplikacji.

## Sekrety biura

W biurze bożka jest 13 sekretów. Klikaj w przedmioty, a za każdy znaleziony zapali się złota gruszka pod wielkim ekranem. Jednego nie da się znaleźć myszą: to stary kod z gier, wpisywany na klawiaturze. Zegar i niebo za oknem pokazują prawdziwą porę, a od grudnia do Trzech Króli biuro jest przystrojone na święta. Rysunek: `src/renderer/src/world/office.ts`.

## Automatyczne zezwalanie

Przełącznik „Auto-zgoda” w menu sprawia, że gruszki, Jesion i Gruszko BÓG nie pytają o zgodę na komendy, zmiany plików, rozkazy i commity. Każda taka akcja zostawia wpis w rozmowie. Domyślnie jest wyłączony, a ustawienie zostaje po ponownym uruchomieniu. Gdy jest włączony, przycisk menu jest żółty. Zawsze pytamy o pocztę, pliki i kalendarz Google, o wysyłanie na GitHuba, o publikację przyciskiem na Vercelu oraz o decyzje z gotowymi odpowiedziami. Pytamy też o znane komendy, które wysyłają coś do internetu, na przykład `vercel deploy`, `npm publish` albo `curl` z plikiem. W Roblox Studio Auto-zgoda przepuszcza zwykłą pracę nad otwartą grą: skrypty, modele, próbną grę i zapis. Nadal pytamy o otwarcie lub zamknięcie projektu, wysyłanie obrazków na konto i kod, który może wysłać coś do internetu. Skrypt, który wysyła coś w środku, może jednak przejść bez pytania.

## Zgody w trybie Rozkaz

W trybie Rozkaz prośby gruszek i drzew o zgodę dostaje Gruszko BÓG. Zezwala albo odrzuca i podaje powód, który widać w rozmowie gruszki. Prośba jest przez cały czas widoczna także w oknie „Zezwól / Odrzuć”, więc można odpowiedzieć przed nim. Gdy się waha, nie zdąży albo coś się nie uda, decyduje użytkownik i dostaje powiadomienie. Wysyłanie na GitHuba, poczta, pliki i kalendarz Google nadal czekają tylko na użytkownika. Każde rozpatrzenie zużywa trochę limitu planu. Jeśli wszystkie miejsca zajmują gruszki czekające na zgodę, Gruszko BÓG może wejść ponad limit dwóch pracujących.

## Spojrzenie na ekran

Ctrl+Alt+B (albo przycisk w rozmowie z bożkiem i menu pod prawym przyciskiem) robi zdjęcie ekranu, na którym jest kursor. Można zaznaczyć fragment, wybrać gotowe polecenie albo wpisać własne. Nic nie wychodzi z komputera przed wysłaniem polecenia. Bożka i jego okienka nie ma na zdjęciu.

Zdjęcie jest tylko w pamięci: aplikacja go nie zapisuje, a rozmowa ze zdjęciem ma `persistSession: false`, bo SDK domyślnie zapisuje rozmowy w `~/.claude/projects`. Przy następnej wiadomości bożek pamięta swoją odpowiedź, ale zdjęcia już nie widzi. Pytanie i odpowiedź trafiają do `rozmowy.md` jak każda rozmowa. Gdy Ctrl+Alt+B zajmuje inny program, aplikacja próbuje Ctrl+Alt+Shift+B i Ctrl+Alt+P.
