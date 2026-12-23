# Zmiany między wersjami

Najnowsze są na górze. Instrukcja obsługi jest w [README.md](README.md).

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
7. Okno zgody dla Roblox Studio pokazuje `\n` zapisane w tekście skryptu jak prawdziwy koniec linii.
8. W trakcie publikowania strony gruszki mogą zacząć pracę i zmieniać pliki.
9. Nowy projekt o nazwie skasowanego pokazuje adres jego dawnej strony.

## Do zrobienia

- Roblox: próba z prawdziwym Studiem, potem kreator nowej gry i sprawdzone skille.
- Ekran do pisania własnych skilli i wczytywanie `.claude/skills` z projektu (etap 4).
- Tworzenie własnych agentów z imieniem, rolą, instrukcją i narzędziami (etap 5).
- Testy automatyczne.
