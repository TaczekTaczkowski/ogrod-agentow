# Podsumowanie zmian

Gałąź `ogrod-rozbudowa` w porównaniu z pierwszą wersją (`9afaaee`, gałąź `main`).
Główny commit to `16af865`: 59 plików, około 9600 linii dodanych i 1150 usuniętych.
Instrukcja obsługi wszystkich funkcji jest w [README.md](README.md).

## Nowe postacie

- **Gruszko BÓG** opiekuje się wszystkimi ogrodami. Czyta i ocenia projekty, wydaje rozkazy drzewom, a potem sprawdza wyniki. Ma tryby Rozkaz, Równowaga i Narada (domyślny).
- **Bożek** to mała gruszka na pulpicie. Można z nim rozmawiać bez otwierania aplikacji, przenosić go i sadzać na chmurce.

## Nowe funkcje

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

## Wygląd

- Jedna paleta kolorów i jedna siatka pikseli w całej aplikacji.
- Font VT323 z literami wyrównanymi do pikseli.
- Nowe rysunki Jesiona, tła, taczek i prac gruszek, a do tego wygłupy w czasie odpoczynku i chmury między ekranami.

## Pod spodem

- Aplikacja sprawdza, czy działa na logowaniu z planu Claude, i zgłasza problem z kontem.
- Nadal pracują najwyżej 2 gruszki naraz. Gruszko BÓG może wejść ponad limit tylko wtedy, gdy gruszki czekają na jego zgodę.

## Znane problemy

Znalezione podczas czytania kodu, jeszcze niepoprawione:

1. Ekran trybów mówi, że komendy zawsze pytają o zgodę. Przy Auto-zgodzie i w trybie Rozkaz tak nie jest.
2. Wysyłanie na GitHuba jest rozpoznawane po treści komendy. Przy Auto-zgodzie skrypt, który wysyła coś w środku, może przejść bez pytania.
3. Aplikacja odrzuca commit, który usuwa zapisany wcześniej klucz, bo sprawdza także skasowane linie.
4. Escape na liście powiadomień prawdopodobnie przenosi też do ogrodu.
5. Bardzo długie rozmowy mogą zwalniać aplikację.

## Do zrobienia

- Ekran do pisania własnych skilli i wczytywanie `.claude/skills` z projektu (etap 4).
- Tworzenie własnych agentów z imieniem, rolą, instrukcją i narzędziami (etap 5).
- Testy automatyczne.

## Co sprawdzono

Kontrola typów (`npm run typecheck`) przechodzi bez błędów. Na potrzeby tego podsumowania aplikacja nie była uruchamiana.
