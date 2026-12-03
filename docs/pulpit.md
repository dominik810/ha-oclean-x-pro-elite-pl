# Pulpit Oclean X Pro Elite

Pulpit współpracuje z integracją Oclean X Pro Elite PL 1.5.7.post1. Jest osobną kartą Home Assistanta. Cała grafika, kod i polskie nazwy programów znajdują się w paczce.

## Instalacja

1. Rozpakuj ZIP. Skopiuj **cały folder** `www/oclean-studio` do katalogu konfiguracji Home Assistanta. Ostateczna ścieżka do pliku karty to `/config/www/oclean-studio/oclean.js`. Jeśli katalog `www` pojawił się dopiero teraz, uruchom ponownie HA.
2. W profilu użytkownika włącz **Tryb zaawansowany**, jeśli menu zasobów jest ukryte. Jako administrator przejdź do **Ustawienia → Pulpity → ⋮ → Zasoby → Dodaj zasób**. Wpisz `/local/oclean-studio/oclean.js?v=1` i wybierz **Moduł JavaScript**. Odśwież stronę. W aplikacji mobilnej ponownie otwórz pulpit.
3. W **Ustawienia → Pulpity** dodaj nowy pusty pulpit o nazwie **Szczoteczka** i włącz pokazywanie go na pasku bocznym. Jeśli poprzedni pulpit o tej nazwie jest już skonfigurowany, możesz utworzyć nowy pod nazwą **Oclean**.
4. Otwórz nowy pulpit, wybierz **Edytuj pulpit → ⋮ → Edytor surowej konfiguracji** i wklej całą zawartość `dashboard.yaml`. Zapisz.

Jeśli HA zgłosi „Custom element doesn't exist: oclean-studio”, otwórz w przeglądarce swojego HA ścieżkę `/local/oclean-studio/oclean.js`. Powinien pojawić się kod. Błąd 404 oznacza niewłaściwą ścieżkę lub katalog `www`, który wymaga restartu HA. Jeśli kod się otwiera, sprawdź typ zasobu i odśwież aplikację. [Dokumentacja zasobów Home Assistanta](https://contributors.home-assistant.io/frontend/custom-ui/resources/)

## Korzystanie

- **Dzisiaj** pokazuje ostatnie mycie przekraczające ustawiony próg (domyślnie co najmniej 30 s), czas wykonany i planowany, ocenę, pokrycie i osiem stref. Kolory porównują surowe odczyty stref w ramach jednego mycia. Dzienny cel czterech minut obejmuje wszystkie zmierzone sekundy, także krótkie uruchomienia. Licznik zaliczonych myć stosuje próg integracji.
- **Szczoteczka** pozwala wybrać program, włączyć przypomnienie o zmianie strefy i ostrzeżenie o nacisku, ustawić żywotność końcówki, pobrać dane oraz zsynchronizować zegar. Dotknij **Okres użytkowania**, aby otworzyć ustawienie w HA. Po rzeczywistej wymianie końcówki użyj **Zarejestruj wymianę**. Karta poprosi o potwierdzenie.
- **Własne programy** pozwalają zapisać, zmienić i usunąć program. Każdy ma od 1 do 8 etapów. Nadaj mu nazwę i określ poziom pracy oraz czas każdego etapu. Po zapisaniu wybudź szczoteczkę i wybierz program z listy, aby wysłać go do urządzenia. Na dole karty urządzenia jest odnośnik do strony HA z powiązanymi automatyzacjami powiadomień.
- **Odczyty** udostępniają szczegóły i historię przez standardowe okno encji HA. Widok obejmuje również dostępne encje diagnostyczne. Wyłączone encje możesz włączyć na stronie urządzenia. Kreska oznacza brak pomiaru. Pulpit nie wymaga HACS ani konta w chmurze.

Karta odnajduje encje według integracji, urządzenia i kluczy tłumaczeń. Nazwy identyfikatorów możesz zmieniać w HA. Przy kilku szczoteczkach tego samego modelu dopisz `device_id` pod `type: custom:oclean-studio` na tym samym poziomie wcięcia. Identyfikator jest ostatnim elementem adresu strony urządzenia w HA.
