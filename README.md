# Oclean X Pro Elite do Home Assistanta

Polska integracja Bluetooth i pulpit do szczoteczki **Oclean X Pro Elite (OCLEANY3PD)**. Po myciu możesz sprawdzić czas, ocenę i pokrycie ośmiu stref, a z poziomu pulpitu wybrać program lub ułożyć własny. Home Assistant łączy się ze szczoteczką lokalnie.

[Dodaj integrację do HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=dominik810&repository=ha-oclean-x-pro-elite-pl&category=integration) · [Pobierz pełny ZIP](https://github.com/dominik810/ha-oclean-x-pro-elite-pl/releases/download/v1.5.7.post2/Oclean-X-Pro-Elite-PL-1.5.7.post2.zip)

![Pulpit szczoteczki z przykładowymi danymi](docs/pulpit.png)

## Aktualizacja z 1.5.7.post1 do 1.5.7.post2

1. Wykonaj kopię zapasową HA. Zaktualizuj integrację w HACS lub skopiuj z ZIP-a folder `custom_components/oclean_ble` do `/config/custom_components/`. W obu przypadkach skopiuj też z ZIP-a folder `www/oclean-studio` do `/config/www/`, zastępując poprzednie pliki pulpitu. Zachowaj istniejący wpis urządzenia i automatyzacje.
2. Uruchom ponownie Home Assistant. W **Ustawienia → Pulpity → ⋮ → Zasoby** edytuj istniejący adres karty na `/local/oclean-studio/oclean.js?v=2` i odśwież aplikację. Istniejący pulpit korzysta z tej samej konfiguracji YAML.
3. Otwórz **Szczoteczka → Bluetooth i synchronizacja → Częstotliwość odczytu**. Na próbę wybierz **Co godzinę**. Zachowujesz ręczny przycisk **Pobierz dane**. Dokładny odstęp w sekundach, godziny odczytu i przerwę po myciu można ustawić w opcjach integracji. Przy rzadszym odczycie pomiary i alert baterii mogą pojawić się później. Aktualizacja respektuje dotychczasowy interwał.
4. W zakładce **Dzisiaj → Historia myć** sprawdź ostatni tydzień, liczbę zapisanych myć i dni z myciem w ciągu 7 i 30 dni oraz sumę całej dostępnej historii. Okna obejmują dzisiaj według strefy czasowej HA. Domyślnie liczą się mycia trwające co najmniej 30 s. Powtórny import tej samej sesji i wymiana końcówki zachowują licznik. Nowa wersja utrzymuje sumę również po usunięciu szczegółów starszych niż 90 dni. Przy aktualizacji punktem wyjścia są sesje zachowane przez poprzednią wersję. Usuniętych wcześniej sesji nie da się odtworzyć z samego licznika końcówki.
5. **Szczoteczka → Bluetooth i synchronizacja** pokazuje próby i błędy od załadowania integracji. Dotknij wyniku synchronizacji, aby zobaczyć także puste odczyty, pominięte odczyty według harmonogramu, czas ostatniej próby i rodzaj błędu. Jedna próba oznacza jeden cykl odczytu, który może obejmować ponowienie połączenia BLE. Przeładowanie integracji zeruje liczniki diagnostyczne.

W razie problemu otwórz **Ustawienia → Urządzenia i usługi → Oclean → menu wpisu → Pobierz diagnostykę**. Raport powstaje w Twoim HA na żądanie. Część przygotowana przez integrację zawiera ustawienia odczytu, liczniki i klasy błędów. Home Assistant dodaje własne informacje o środowisku, dlatego przejrzyj plik przed udostępnieniem.

## Przed instalacją

Potrzebujesz Home Assistanta z działającą integracją Bluetooth oraz adaptera w zasięgu szczoteczki lub proxy Bluetooth obsługującego aktywne połączenia BLE. Wersję przygotowano dla rewizji D z oprogramowaniem 1.0.0.32. Powiadomienia wymagają telefonu zarejestrowanego w aplikacji Home Assistant Companion.

Jeśli używasz już integracji Oclean o domenie `oclean_ble`, wykonaj kopię zapasową HA i wybierz jedno źródło aktualizacji. Obie wersje korzystają z tego samego katalogu. Zachowaj istniejący wpis urządzenia i automatyzacje podczas wymiany plików.

## Instalacja integracji

**Przez HACS.** Skopiuj adres tego repozytorium z GitHuba. W HACS otwórz **⋮ → Niestandardowe repozytoria**, wklej adres i wybierz typ **Integracja**. Dodaj repozytorium, wyszukaj **Oclean X Pro Elite (PL)** i wybierz **Pobierz**. Uruchom ponownie Home Assistant.

**Ręcznie.** Rozpakuj ZIP z wydania. Skopiuj folder `custom_components/oclean_ble` do katalogu konfiguracji HA. Plik manifestu powinien znaleźć się w `/config/custom_components/oclean_ble/manifest.json`. Uruchom ponownie Home Assistant.

**Pierwsze połączenie.** Wybudź szczoteczkę. W **Ustawienia → Urządzenia i usługi** skonfiguruj wykryte urządzenie albo wybierz **Dodaj integrację → Oclean X Pro Elite (PL)**. Na stronie urządzenia naciśnij **Pobierz dane teraz**. Czas ostatniej sesji i strefy pojawią się po odebraniu rekordu mycia.

## Pulpit

1. Z archiwum wydania skopiuj `www/oclean-studio` do `/config/www/oclean-studio`. Jeśli właśnie utworzyłeś katalog `www`, uruchom ponownie HA.
2. W **Ustawienia → Pulpity → ⋮ → Zasoby** dodaj `/local/oclean-studio/oclean.js?v=2` jako **Moduł JavaScript**. Jeśli opcja jest ukryta, włącz tryb zaawansowany w swoim profilu.
3. Utwórz pusty pulpit **Szczoteczka**. W jego edytorze surowej konfiguracji wklej zawartość pliku `dashboard.yaml`, zapisz i odśwież stronę.

Pulpit sam odnajduje encje urządzenia. Pokazuje dzienne podsumowanie, ostatnie mycie i dane diagnostyczne. Pozwala zapisać własny program z maksymalnie ośmioma etapami, zmienić ustawienia nacisku i stref oraz zarejestrować wymianę końcówki. Instrukcja opisuje również konfigurację kilku szczoteczek. [Obsługa pulpitu i rozwiązywanie problemów](docs/pulpit.md)

## Powiadomienia na telefon

Skopiuj `blueprints/automation/oclean` z archiwum do `/config/blueprints/automation/oclean` i przeładuj automatyzacje lub uruchom ponownie HA. W **Ustawienia → Automatyzacje i sceny → Schematy** utwórz automatyzację z wybranego schematu.

| Schemat | Co wybrać | Domyślne działanie |
| --- | --- | --- |
| Niski poziom baterii | Encję **Poziom baterii** i telefon | Wysyła alert po spadku poniżej 20%. |
| Przypomnienie o wymianie końcówki | Encję **Dni do wymiany końcówki** i telefon | Sprawdza termin o 09:00 i przypomina, gdy pozostaje najwyżej 7 dni. |

Progi i godzinę przypomnienia o końcówce możesz zmienić podczas tworzenia automatyzacji. Jeśli masz już taki alert, zachowaj dotychczasową automatyzację.

## Pochodzenie i licencja

Wersja **1.5.7.post2** bazuje na integracji Denisa Kiesela. Zawiera polskie nazwy, obsługę historii i końcówki dla Elite D oraz osobny pulpit. Projekt jest społecznościowy i niezależny od producenta szczoteczki. [Projekt źródłowy, wersja 1.5.7](https://github.com/deniskie/ha-oclean-integration/tree/v1.5.7) · [Licencja MIT](LICENSE)
