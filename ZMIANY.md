# Zmiany między wersjami

Najnowsze są na górze. Instrukcja obsługi jest w [README.md](README.md).

## 25 grudnia 2026: Mniejsze zużycie limitu, język angielski i karmienie gruszek

Porównanie z commitem `9bd35f5`.

### Nowe funkcje

- **Mniejsze zużycie limitu:** Jesion i Gruszko BÓG pracują na modelu Sonnet, a Opus dostają tylko najtrudniejsze sprawy. Drobne prośby idą prosto do jednej gruszki. Do nowego zadania od Jesiona gruszka dostaje krótką notatkę o projekcie zamiast całej dawnej rozmowy, a Gruszko BÓG po jednej poprawce pyta, czy kontynuować.
- **Nowa rozmowa:** przycisk pod ostatnią wiadomością zaczyna nowy temat. Dawne wiadomości zostają na ekranie.
- **Kto ile zużył:** kliknięty pasek limitu pokazuje zużycie każdej postaci z ostatnich 7 dni.
- **Nagroda po dobrej robocie:** gdy zadanie się uda, nad gruszką pojawia się przycisk **Nakarm**, a nad Jesionem **Podlej**. Gruszki zjadają żelkowe robaki, czyli złapane w kodzie błędy. Paczki grafik mogą podmienić jedzenie i napój. Nagrody nie zużywają limitu planu.
- **Angielska wersja:** na dole menu są przyciski **Polski** i **English**. Zmieniają teksty we wszystkich oknach, a agenci odpowiadają w wybranym języku. Imiona postaci i dawne wiadomości zostają bez zmian.
- **Wstecz i Dalej:** dwie strzałki w lewym dolnym rogu wracają do poprzedniego ekranu lub ogrodu. Działają też Alt+← i Alt+→ oraz boczne przyciski myszy.

### Poprawki

- **Zużycie (szacunek)** nie liczy już kilka razy wcześniejszych części tej samej rozmowy.
- **Auto-zgoda w Blockbenchu** nie zatrzymuje już Pabla przy zapisie modelu, wczytaniu tekstury lub geometrii z folderu projektu i oknie podglądu. Pliki spoza projektu i adresy internetowe nadal wymagają zgody.

## 25 grudnia 2026: Układ projektów, pliki w rozmowie i Blockbench

Porównanie z commitem `dfd2249`.

### Nowe funkcje

- **Układ projektów**: ekran „Wybierz ogród” jest zbudowany od nowa. Z przodu stoi jedna planeta, a dwie czekają na orbicie. Po kliknięciu cały układ płynnie się obraca, a kliknięcie w trakcie lotu zmienia kurs.
- **Planeta Blockbench** (wersja próbna): kwadratowa planeta na modele 3D. Pablo buduje w Blockbenchu przez wtyczkę MCP innego autora, którą użytkownik dodaje sam. Podgląd nie wymaga zgody, zmiany tak, a uruchamianie dowolnego kodu jest zablokowane.
- **Pliki i zdjęcia w rozmowie**: spinacz, upuszczenie na rozmowę albo Ctrl+V. Jedna wiadomość mieści 8 plików, do 20 MB każdy i 50 MB razem. Bożek przyjmuje zdjęcia, PDF-y i krótkie pliki tekstowe.

### Zmiany

- **Wracają małe gruszki**, teraz w strojach z gry RPG: Marian kowal, Gruszlock tropiciel, Gruszkasso bard, Gruszkiewicz mag i Egon strateg. Duzi bohaterowie z poprzedniej wersji zniknęli.
- **Planeta Roblox** ma nowy wygląd: kontynenty z płytek i tor przeszkód wokół równika.
- **Mniej rzeczy naraz na ekranie planet**: nie ma tęczy ani księżyca, stan projektu widać tylko wtedy, gdy ktoś pracuje albo czeka na zgodę, a krzyżyk pojawia się po najechaniu.
- **Paczki grafik**: nowe paczki mają znowu ciała 124x116 i taczki 76x92. Plik `kosmos/ksiezyc.png` nie jest już używany.
- **README** jest napisane od nowa, z nagraniami obecnego wyglądu i opisem plików.

### Pod spodem

- Nowe pliki: `src/main/blockbench.ts`, `uploads.ts` i `photo.ts`, `src/renderer/src/Attachments.tsx` i `Blockbench.tsx` oraz `world/rpg.ts` ze strojami. Plik `world/hero.ts` jest usunięty.

### Co sprawdzono

- Kontrola typów i zbudowanie aplikacji przechodzą bez błędów, tak jak testy zgód, przerw, załączników i Blockbencha na atrapie Claude.
- Lot między planetami ma około 60 klatek na sekundę. Ekran planet obejrzano w domyślnym wyglądzie i w paczce z dużymi obrazkami, także w małym oknie.
- Nie było jeszcze próby z prawdziwym Blockbenchem i jego wtyczką ani wysłania załącznika do prawdziwego Claude.

## 24 grudnia 2026: drużyna bohaterów, paczka Retro look i przerwy w pracy

Porównanie z commitem `e025173`.

### Nowe funkcje

- **Drużyna bohaterów**: gruszki wyglądają jak postacie z gry. Marian to kowal, Gruszlock tropiciel, Gruszkasso bard, Gruszkiewicz mag, a Egon mały strateg w koronie. Każda ma własne narzędzia, strój i portret.
- **Nowe taczki**: większe, z desek i okuć, z herbem właściciela i ładunkiem pasującym do postaci.
- **Rysunek jak u Jesiona**: gruszki i taczki mają światło, cień i fakturę materiałów, tak jak kora drzewa.
- **Paczka Retro look**: dołączona do aplikacji, przywraca dawne gruszki i taczki. Włączysz ją w **Ustawienia > Paczki grafik**. Nie da się jej usunąć w aplikacji.
- **Przerwa zamiast błędu „1 $”**: przy dużym zadaniu postać pyta „Kontynuuj” albo „Zakończ”. To ochrona limitu planu, a nie opłata.
- **Zużycie planu w Ustawieniach**: wybierasz, jak duże zadania idą bez przerwy (Małe, Zwykłe, Duże) i przy ilu procentach limitu postacie mają się zatrzymać (70, 80, 90 albo Brak). Domyślnie: Zwykłe i 80%.

### Zmiany

- Imiona są pod gruszkami, a postacie stoją szerzej, bo są większe.
- W czasie pracy aplikacja sprawdza limit planu co 3 minuty, także w tle.
- Nowe paczki grafik mają większe ciała (176x176) i taczki (140x110). Starsze paczki z mniejszymi obrazkami nadal działają.

### Pod spodem

- Nowe pliki w `src/renderer/src/world`: `craft.ts` (rzeźbienie brył światłem), `hero.ts` (postacie) i `tone.ts` (kolory skórki). Panel zużycia: `src/renderer/src/Usage.tsx`.
- Paczki dołączone do aplikacji leżą w folderze `paczki`.

### Co sprawdzono

- Kontrola typów i zbudowanie aplikacji przechodzą bez błędów.
- Nowy wygląd obejrzano w działającej aplikacji, na osobnych danych i udawanych stanach: praca, odpoczynek, wygłupy, rozmowa, Wigilia i eksport paczki. Animacja ma średnio 60 klatek na sekundę.
- Retro look porównano z poprzednią wersją aplikacji.
- Przerwy i progi limitu sprawdzono na atrapie Claude. Nie było jeszcze próby z prawdziwym Claude.
- W oknie o szerokości około 1000 pikseli jest ciasno i taczka Egona może zasłonić Gruszkiewicza.
- GIF-y w README pokazują jeszcze dawne gruszki.

## 24 grudnia 2026: nowy wygląd, Wigilia i pomoc w Roblox Studio

Porównanie z commitem `cdd812a`.

### Nowe funkcje

- **Prostszy ekran**: ogród zajmuje całe okno, rozmowa wysuwa się po kliknięciu postaci, a przyciski są w jednym menu.
- **Płynniejszy ruch**: sceny rysują się do 60 razy na sekundę zamiast około 24. Rysunki nadal są z tych samych pikseli.
- **Komiksowe akcenty**: pikselowe rogi, obrys tuszem, twardy cień i raster z kropek. Przy rzadkich zdarzeniach pojawia się okrzyk: „BĘC!”, „PUF!”, „GOTOWE!” albo „UPS!”.
- **Pikselowe pismo wszędzie**: wszystkie teksty aplikacji są w VT323, w rozmiarach 20, 30 i 40 px, w których litery są ostre. Paczka grafik może podać własną czcionkę.
- **Nowe imiona**: Klapsa to teraz Marian Złota Rączka, Lukasówka to Gruszlock Holmes, Faworytka to Pablo Gruszkasso, Konferencja to Adam Gruszkiewicz, a Pestka to Egon Pestka. Zapisane rozmowy zostają.
- **Wigilia**: 24 grudnia można zacząć kolację z gruszkami. Są opłatek, życzenia, prezenty, kolęda i puste miejsce dla Ciebie. Domyślne grafiki rysuje kod, a paczka może mieć własny stół.
- **Pytania o projekt**: przy nowym ogrodzie lub grze można wybrać rodzaj i odpowiedzieć na trzy pytania. Odpowiedzi trafiają do pliku `POMYSL.md`, a Gruszko BÓG układa plan. Plan zawsze zatwierdza użytkownik, także przy Auto-zgodzie i w trybie Rozkaz.
- **Przyciski w ogrodzie Roblox**: „Rozejrzyj się” (Marian opisuje grę), „Przetestuj” (Gruszlock uruchamia próbną grę i szuka błędów) i „Przed publikacją” (Gruszlock szuka między innymi luk dla oszustów, problemów z zapisem i podejrzanych skryptów).
- **Kopia gry**: jedno kliknięcie kopiuje zapisany plik gry do folderu `kopie` w ogrodzie. Kopie nie trafiają do commitów.
- **Gruszlock w Roblox Studio**: ogląda grę i ją testuje. Aplikacja odrzuca jego próby zmiany gry.
- **Auto-zgoda w Roblox Studio**: przepuszcza zwykłą pracę nad otwartą grą i zapisuje ją w rozmowie. Otwieranie i zamykanie projektów, wysyłanie na konto i nieznane narzędzia nadal pytają. Wcześniej pytała o każdą zmianę.

### Poprawki

- Okno zgody dla Roblox Studio odróżnia `\n` zapisane w skrypcie od prawdziwego końca linii.
- W czasie publikacji, commita i wysyłania na GitHuba gruszki z tego ogrodu czekają z rozpoczęciem pracy.
- Nowy projekt o nazwie skasowanego nie pokazuje już adresu jego dawnej strony.
- Sprawdzanie Studia czeka do 8 sekund, bo projekt może zgłosić się z opóźnieniem.

### Co sprawdzono

- Płynność zmierzono na pięciu ekranach w obu paczkach grafik: 60 klatek na sekundę.
- Czcionkę sprawdzono na ekranach aplikacji w obu paczkach grafik, także w małym oknie.
- Okrzyków „GOTOWE!” i „UPS!” ani dźwięku kolędy jeszcze nie sprawdzono w działającej aplikacji.
- Plan, role w Studiu, kopie i blokadę publikacji sprawdzono na atrapie Claude.
- W działającej aplikacji, na osobnych danych, sprawdzono planetę Roblox, pytania, przyciski i karty kont.
- Nadal nie było prób z prawdziwym kontem Roblox, otwartym Studiem, publikacją na Vercelu ani planem ułożonym przez prawdziwego Claude.

## 23 grudnia 2026: paczki grafik, pamięć, Vercel i Roblox

Porównanie z commitem `1172b61`.

### Nowe funkcje

- **Paczki grafik**: folder z obrazkami i kolorami, który zmienia wygląd aplikacji. Można zrobić własną z domyślnych grafik, wczytać cudzą i przełączać je w menu. Obrazki mogą być do 8 razy większe, a paczka może mieć własnego Jesiona, wiewiórkę, oczy i miny, a także Gruszko BOGA, galaktykę skilli, planety, biuro bożka, rekwizyty z animacji, a także dymki, przyciski, ikony i czcionki.
- **Pamięć**: Jesion, gruszki i Gruszko BÓG pamiętają rozmowy po ponownym uruchomieniu, osobno w każdym ogrodzie. Aplikacja mówi też, jaką pracę przerwało jej zamknięcie.
- **Vercel** (wersja próbna): karta w Kontach i przycisk publikowania strony w panelu „Commity i GitHub”. Przed zgodą widać konto, projekt, liczbę plików i to, czy obecna strona zostanie zastąpiona. Pliki takie jak `.env` nie są wysyłane, a znaleziony klucz zatrzymuje publikację.
- **Planeta Roblox** (wersja próbna): gry na Roblox mają osobną planetę na ekranie „Wybierz ogród”. Widać tam też, czy Roblox Studio jest podłączone.
- **Klapsa w Roblox Studio** (wersja próbna): czyta grę bez pytania, ale każda zmiana czeka na „Zezwól”, także przy Auto-zgodzie i w trybie Rozkaz.
- **Konto Roblox** (wersja próbna): logowanie w przeglądarce. Aplikacja zapamiętuje tylko nazwę i numer konta oraz Client ID, bez hasła i tokenów.

### Bezpieczeństwo

- Komendy, które publikują strony i paczki albo wysyłają pliki, pytają o zgodę także przy Auto-zgodzie.
- Przed commitem i publikacją aplikacja rozpoznaje więcej rodzajów kluczy, między innymi Google, OpenAI, Stripe, Slack i npm. Przed publikacją sprawdza też duże pliki.
- Commity z aplikacji nie używają ogólnego e-maila z ustawień Gita. Podpisuje je adres noreply z GitHuba albo, gdy GitHub nie jest połączony, `ogrod@localhost`.

### Pod spodem

- Paleta kolorów jest w `src/shared/palette.ts`, wspólna dla rysunków i paczek.
- Nowe pliki: `memory.ts`, `packs.ts`, `roblox.ts`, `studio.ts` i `vercel.ts` w `src/main`.

### Co sprawdzono

- Kontrola typów i próbne zbudowanie aplikacji przechodzą bez błędów.
- Logowanie Roblox sprawdzono na atrapach, a wykrywanie Studia tylko przy zamkniętym Studiu.
- Nie było jeszcze prób z prawdziwym kontem Roblox, otwartym Studiem ani publikacją na Vercelu. Ekranów Vercela i Roblox nie sprawdzono jeszcze w działającej aplikacji.

## 22 grudnia 2026: rozbudowa ogrodu

Commity od `16af865` do `1172b61`, w porównaniu z pierwszą wersją.

### Nowe postacie

- **Gruszko BÓG** opiekuje się wszystkimi ogrodami. Czyta i ocenia projekty, wydaje rozkazy drzewom, a potem sprawdza wyniki. Ma tryby Rozkaz, Równowaga i Narada (domyślny).
- **Bożek** to mała gruszka na pulpicie. Można z nim rozmawiać bez otwierania aplikacji, przenosić go i sadzać na chmurce.

### Nowe funkcje

- **Biuro**: streszczanie i odpisywanie na maile, pliki z Dysku i Kalendarz Google. Każda zmiana na koncie Google wymaga zgody. W biurze jest też 13 sekretów.
- **Commity i GitHub**: podgląd i robienie commitów oraz wysyłanie na GitHuba. Przed commitem aplikacja szuka tajnych plików i kluczy. Nowe repozytoria są prywatne.
- **Spojrzenie na ekran** (Ctrl+Alt+B): zdjęcie ekranu lub fragmentu z pytaniem do bożka. Aplikacja nie zapisuje zdjęcia na dysku.
- **Auto-zgoda**: przełącznik, który pozwala agentom działać bez pytania. Domyślnie wyłączony.
- **Zgody w trybie Rozkaz**: prośby gruszek rozpatruje Gruszko BÓG, a gdy się waha, decyduje użytkownik.
- **Rozmowy**: osobne okno, zmiana rozmiaru paneli i zapis do pliku `rozmowy.md` na komputerze.
- **Powiadomienia**: dymki przy bożku, lista pod dzwonkiem i powiadomienia Windows, gdy bożek jest schowany.
- **Taniec bożka**: gdy na komputerze gra muzyka, bożek zakłada słuchawki i tańczy.
- **Domyślne modele**: Gruszko BÓG i Jesion pracują na Opusie (średni effort), a gruszki zwykle na Sonnecie.
- **Nawigacja**: rozwijane menu, Ctrl+1 do Ctrl+9 dla ogrodów i Ctrl+0 dla nieba.

### Wygląd

- Jedna paleta kolorów i jedna siatka pikseli w całej aplikacji.
- Font VT323 z literami wyrównanymi do pikseli.
- Nowe rysunki Jesiona, tła, taczek i prac gruszek, a do tego wygłupy w czasie odpoczynku i chmury między ekranami.

### Pod spodem

- Aplikacja sprawdza, czy działa na logowaniu z planu Claude, i zgłasza problem z kontem.
- Nadal pracują najwyżej 2 gruszki naraz. Gruszko BÓG może wejść ponad limit tylko wtedy, gdy gruszki czekają na jego zgodę.

## 22 grudnia 2026: pierwsza wersja

Commit `9afaaee`.

## Znane problemy

Znalezione podczas czytania kodu, jeszcze niepoprawione:

1. Ekran trybów mówi, że komendy zawsze pytają o zgodę. Przy Auto-zgodzie i w trybie Rozkaz tak nie jest.
2. Wysyłanie do internetu jest rozpoznawane po treści komendy. Przy Auto-zgodzie bez pytania może przejść skrypt, który wysyła coś w środku.
3. Aplikacja odrzuca commit, który usuwa zapisany wcześniej klucz, bo sprawdza także skasowane linie.
4. Escape na liście powiadomień prawdopodobnie przenosi też do ogrodu.
5. Bardzo długie rozmowy mogą zwalniać aplikację.
6. Wykrywanie kluczy zna tylko popularne rodzaje. Zwykłego hasła wpisanego w kod nie rozpozna.
7. Gdy dwa ogrody Roblox pracują naraz, ich Klapsy mogą zmieniać grę otwartą w tym samym Studiu. Każda zmiana i tak czeka na zgodę.

## Do zrobienia

- Roblox: próba z prawdziwym Studiem, potem sprawdzone skille dla rodzajów gier.
- Ekran do pisania własnych skilli i wczytywanie `.claude/skills` z projektu (etap 4).
- Tworzenie własnych agentów z imieniem, rolą, instrukcją i narzędziami (etap 5).
- Testy automatyczne.
