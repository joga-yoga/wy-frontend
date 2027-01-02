import type { StepScreenName } from "./GuideImages";

export type HelpLink = { href: string; label: string };
export type Question = {
  question: string;
  answer: string;
  link?: HelpLink;
  screen?: StepScreenName;
};

type Guide = {
  path: string;
  label: string;
  heading: string;
  intro?: string;
  description: string;
  steps: string[];
  action: HelpLink;
  questions: Question[];
  related: HelpLink[];
};

const contact = { href: "/contact", label: "Napisz do nas" };
const studio = { href: "/studio/dodaj", label: "Znajdź lub dodaj studio" };
const instructor = { href: "/instruktor/dodaj", label: "Dodaj profil instruktora" };
const solo = { href: "/pomoc/solo", label: "Własny grafik i zapisy w trybie Solo" };
const offer = { href: "/account/partner/offer", label: "Przejdź do oferty" };
const bookings = { href: "/account/bookings", label: "Zobacz swoje zapytania" };
const questions = { href: "/account/partner/bookings", label: "Otwórz rezerwacje" };
export const demo = { href: "/jak-dzialaja-zapisy", label: "Wypróbuj zapisy na zajęcia" };

export const instructorActions = {
  profile: "Na dole strony wybierz „Zarządzaj profilem”.",
  email: "Jeśli rozpoznajesz swój adres e-mail, kliknij „Wyślij link”.",
};

export const guides = {
  studio: {
    path: "/pomoc/studio",
    label: "Studio jogi",
    heading: "Jak dodać studio jogi lub przejąć jego profil?",
    description:
      "Znajdź swoje studio w katalogu joga.yoga i otwórz profil do edycji. Zobacz, jak dodać nowe miejsce i przyjmować zapisy.",
    steps: [
      "Wpisz nazwę studia lub adres. Wystarczą trzy znaki.",
      "Sprawdź adres i wybierz „To moje studio”. Jeśli pojawi się przycisk „Sprawdź i uzupełnij profil”, kliknij go.",
      "Po zalogowaniu popraw dane i zapisz zmiany. Przy pierwszym zapisie możemy poprosić Cię o potwierdzenie numeru telefonu.",
    ],
    action: studio,
    questions: [
      {
        question: "Co zrobić, jeśli mojego studia nie ma w katalogu?",
        answer:
          "Spróbuj wyszukać je po nazwie ulicy. Jeśli lista jest pusta, wybierz „Wpisz dane ręcznie” i uzupełnij dane studia.",
        link: studio,
      },
      {
        question: "Mam już otwartą stronę swojego studia. Od czego zacząć?",
        answer:
          "Na stronie studia wybierz „Zarządzaj profilem”. Otworzysz dane tego miejsca, więc nie musisz szukać go ponownie.",
      },
      {
        question: "Czy mogę sprawdzić dane przed zapisaniem zmian?",
        answer:
          "Tak. Możesz poprawić opis, adres i dane kontaktowe. Samo otwarcie edytora niczego nie zmienia na publicznej stronie.",
      },
      {
        question: "Ktoś już zarządza moim studiem. Co teraz?",
        answer:
          "Prześlij nam link do profilu i napisz, jaki masz związek ze studiem. Pomożemy Ci ustalić, jak uzyskać dostęp.",
        link: contact,
      },
      {
        question: "Jak poprosić o usunięcie zdjęcia?",
        answer:
          "Prześlij nam link do profilu studia. Wskaż zdjęcie i krótko wyjaśnij, dlaczego chcesz je usunąć.",
        link: contact,
      },
      {
        question: "Czy muszę od razu dodać cały grafik?",
        answer:
          "Możesz zacząć od jednych zajęć. Wybierz termin, osobę prowadzącą i liczbę miejsc. W przykładzie zobaczysz, jak wygląda zapis z perspektywy uczestnika.",
        link: demo,
      },
      {
        question: "Gdzie dodam warsztat lub wyjazd?",
        answer:
          "W panelu partnera otwórz „Ofertę”. Wybierz „Wydarzenie” na pojedynczy warsztat, „Kurs” na cykl spotkań albo „Wyjazd” na pobyt z noclegiem.",
        link: offer,
      },
    ],
    related: [
      { href: "/system-dla-studiow-jogi", label: "Jak działa panel studia?" },
      solo,
      { href: "/pomoc/instruktor", label: "Profil instruktora" },
      { href: "/wydarzenia/faq/organizers", label: "Organizacja warsztatu" },
    ],
  },
  instructor: {
    path: "/pomoc/instruktor",
    label: "Profil instruktora",
    heading: "Jak przejąć profil instruktora jogi?",
    description:
      "Sprawdź, jak edytować swój profil instruktora na joga.yoga, odebrać link do potwierdzenia lub zacząć bez dostępu do dawnej skrzynki.",
    steps: [
      "W katalogu instruktorów znajdź swoje miasto i otwórz swój profil.",
      `${instructorActions.profile} ${instructorActions.email}`,
      "Otwórz link z wiadomości. Zaloguj się na konto z tym adresem i wybierz „Potwierdź i edytuj profil”.",
    ],
    action: { href: "/instruktorzy", label: "Znajdź swój profil" },
    questions: [
      {
        question: "Co zrobić, jeśli nie mam dostępu do tej skrzynki?",
        answer:
          "W tym samym oknie wybierz „Załóż konto”. Po rejestracji wrócisz do tego profilu. Jeśli widzisz „Edytuj profil”, wybierz tę opcję. Przy zapisie możemy poprosić Cię o potwierdzenie numeru telefonu.",
      },
      {
        question: "Dlaczego widzę tylko część adresu e-mail?",
        answer:
          "Gwiazdki ukrywają część adresu przypisanego do profilu. Jeśli rozpoznajesz swoją skrzynkę, wystarczy wybrać „Wyślij link”.",
      },
      {
        question: "Jak długo działa link z wiadomości?",
        answer:
          "Przez godzinę. Jeśli link wygasł, otwórz profil i ponownie wybierz „Zarządzaj profilem”, a potem „Wyślij link”.",
      },
      {
        question: "Nie widzę przycisku „Zarządzaj profilem”. Co zrobić?",
        answer:
          "Sprawdź, czy profil jest już na Twoim koncie partnera. Jeśli nie masz do niego dostępu, wyślij nam link do strony.",
        link: contact,
      },
      {
        question: "Czy mogę utworzyć profil bez własnego studia?",
        answer:
          "Tak. Jeśli nie ma Cię w katalogu, wpisz imię i nazwisko, nazwę profilu lub link do swojej strony. Wybierz „Przygotuj szkic profilu” i sprawdź opis oraz miejsca, w których uczysz.",
        link: instructor,
      },
      {
        question: "Mam zaproszenie od studia. Czy zakładać drugi profil?",
        answer:
          "Otwórz zaproszenie od studia i zaloguj się na konto, którego używasz do prowadzenia swojego profilu. W ten sposób dołączysz do zespołu.",
      },
    ],
    related: [
      instructor,
      solo,
      { href: "/pomoc/studio", label: "Profil studia" },
      { href: "/wydarzenia/faq/organizers", label: "Własny warsztat lub kurs" },
    ],
  },
  solo: {
    path: solo.href,
    label: "Solo Instruktor",
    heading: "Jak prowadzić zapisy na jogę bez własnego studia?",
    intro: "W trybie Solo układasz własny grafik i przyjmujesz zapisy także na zajęcia grupowe.",
    description:
      "Prowadzisz własne zajęcia jogi? Zobacz, jak włączyć tryb Solo Instruktor, podać adres wynajętej sali i otworzyć zapisy dla grupy.",
    steps: [
      "W panelu partnera otwórz „Ofertę”. Wybierz „Solo Instruktor”, a potem „Wybieram Solo”.",
      "Jeśli nie masz jeszcze profilu instruktora, uzupełnij go. Ustal zasady odwoływania zajęć i kliknij „Zapisz ustawienia”.",
      "W menu wybierz „Szablony zajęć”. W nowym szablonie podaj adres sali i cenę za wejście.",
      "Otwórz „Grafik”, wybierz „Dodaj zajęcia” i ustaw termin dla swojej grupy.",
    ],
    action: { href: offer.href, label: "Otwórz ofertę w panelu partnera" },
    questions: [
      {
        question: "Wynajmuję salę na godziny. Czy muszę dodać ją jako studio?",
        answer:
          "Nie. W polu „Miejsce zajęć” wpisz adres sali. Jeśli wybierzesz studio z katalogu, możesz pokazać uczestnikom sam adres albo adres z nazwą studia.",
      },
      {
        question: "Co jeśli prowadzę grupy w różnych miejscach?",
        answer:
          "Dla każdej sali utwórz osobny szablon. Gdy dodajesz termin do grafiku, wybierz szablon z odpowiednim adresem.",
      },
      {
        question: "Uczę też w studiu. Jak zobaczyć tylko moje grupy?",
        answer:
          "W grafiku wybierz „Własne zajęcia”, żeby zobaczyć tylko swoje grupy. Jeśli należysz do zespołu studia, możesz też wybrać jego nazwę lub zobaczyć wszystkie zajęcia razem.",
        link: { href: "/system-dla-studiow-jogi#solo", label: "Zobacz przykład na profilu" },
      },
      {
        question: "Mój profil jest już w katalogu. Czy potrzebuję drugiego?",
        answer:
          "Wystarczy jeden. Jeśli jeszcze nim nie zarządzasz, otwórz swój profil i wybierz „Zarządzaj profilem”. Potem włącz Solo na tym samym koncie.",
        link: { href: "/pomoc/instruktor", label: "Jak przejąć swój profil?" },
      },
      {
        question: "Czy mogę zacząć bez karnetów?",
        answer:
          "Tak. W szablonie podaj cenę za pojedyncze wejście. Karnety możesz dodać później w sekcji „Własne zajęcia”.",
      },
      {
        question: "Dlaczego nie widzę opcji „Solo Instruktor”?",
        answer:
          "Jeśli w menu widzisz „Własne zajęcia”, tryb Solo jest już aktywny. Jeśli na tym koncie zarządzasz studiem, do prowadzenia własnych zapisów w trybie Solo potrzebujesz osobnego konta z innym adresem e-mail.",
      },
    ],
    related: [
      demo,
      { href: "/wydarzenia/faq/organizers", label: "Własny warsztat lub kurs" },
      { href: "/pomoc/studio", label: "Prowadzenie studia" },
    ],
  },
  events: {
    path: "/wydarzenia/faq/organizers",
    label: "Organizacja wydarzenia",
    heading: "Jak dodać wydarzenie lub kurs jogi?",
    intro: "Warsztat możesz dodać z linku. Kurs utworzysz w panelu partnera w zakładce „Oferta”.",
    description:
      "Dodaj warsztat jogi z linku lub utwórz kurs w panelu partnera. Zobacz, jak przygotować stronę wydarzenia i gdzie znajdziesz pytania uczestników.",
    steps: [
      "Skopiuj link do strony warsztatu z opisem i datą.",
      "Wklej link na stronie dodawania wydarzenia i kliknij „Utwórz stronę wydarzenia”.",
      "Po zalogowaniu sprawdź datę, miejsce i cenę w szkicu. Dodaj zdjęcia i opublikuj stronę.",
    ],
    action: { href: "/wydarzenia/dodaj", label: "Dodaj wydarzenie" },
    questions: [
      {
        question: "Jak dodać wydarzenie lub kurs bez linku?",
        answer:
          "W panelu partnera otwórz „Ofertę”. Wybierz „Wydarzenie” lub „Kurs”, a następnie dodaj opis, terminy i zdjęcia.",
        screen: "eventTypes",
        link: offer,
      },
      {
        question: "Kiedy wybrać „Wydarzenie”, a kiedy „Kurs”?",
        answer:
          "Na jednorazowe spotkanie wybierz „Wydarzenie”. Jeśli uczestnicy zapisują się od razu na cały cykl, np. sześć środowych zajęć dla początkujących, wybierz „Kurs”.",
        link: offer,
      },
      {
        question: "Czy wklejenie linku od razu publikuje warsztat?",
        answer:
          "Powstaje szkic. Przed publikacją możesz poprawić opis i uzupełnić to, czego nie było na stronie źródłowej.",
      },
      {
        question: "Co warto napisać w opisie warsztatu?",
        answer:
          "Napisz, co będziecie ćwiczyć, ile potrwa spotkanie i czy potrzebne jest doświadczenie. Przy pierwszej wizycie przyda się też wskazówka, jak trafić do sali i czy zabrać matę.",
      },
      {
        question: "Gdzie znajdę pytania o wolne miejsca?",
        answer:
          "W panelu partnera otwórz „Rezerwacje” i wybierz „Pytania”. Na wiadomość możesz odpowiedzieć e-mailem. Samo zapytanie nie rezerwuje miejsca.",
        link: questions,
      },
    ],
    related: [
      { href: "/wydarzenia/faq/travelers", label: "Warsztaty oczami uczestnika" },
      { href: "/wyjazdy/faq/organizers", label: "Organizacja wyjazdu" },
      solo,
      { href: "/pomoc/studio", label: "Profil studia" },
    ],
  },
  retreats: {
    path: "/wyjazdy/faq/organizers",
    label: "Organizacja wyjazdu",
    heading: "Jak dodać wyjazd z jogą?",
    description:
      "Przygotuj stronę wyjazdu jogowego z linku lub od zera. Zobacz, jak opisać program, noclegi i cenę pobytu oraz gdzie sprawdzić pytania uczestników.",
    steps: [
      "Wklej adres strony wyjazdu i wybierz „Utwórz stronę z linku” lub zacznij od zera.",
      "Po zalogowaniu uzupełnij program i dodaj zdjęcia miejsca, w którym będziecie ćwiczyć.",
      "Sprawdź termin, nocleg i cenę za osobę. Opublikuj stronę.",
    ],
    action: { href: "/wyjazdy/dodaj", label: "Dodaj wyjazd" },
    questions: [
      {
        question: "Czy muszę mieć gotową stronę wyjazdu?",
        answer:
          "Wystarczy program i kilka informacji o miejscu. Wybierz „Stwórz stronę wyjazdu od zera”, żeby samodzielnie dodać opis, termin i zdjęcia.",
        screen: "retreatCreate",
      },
      {
        question: "Co sprawdzić w szkicu utworzonym z linku?",
        answer:
          "Porównaj daty, ceny i nazwy pokoi z aktualną ofertą. Jeśli ten sam wyjazd odbywa się co roku, sprawdź też rok w opisie i programie.",
      },
      {
        question: "Jak opisać program wyjazdu?",
        answer:
          "Podaj godzinę przyjazdu i zakończenia. Pokaż jeden typowy dzień, od porannej praktyki po wieczór. Zaznacz, które zajęcia są do wyboru i kiedy jest czas wolny.",
      },
      {
        question: "Jak pokazać różnice w cenie noclegu?",
        answer:
          "Przy każdym wariancie podaj cenę za osobę, liczbę osób w pokoju i to, co obejmuje pobyt. Wymień osobno dopłaty, np. za pokój jednoosobowy lub transfer.",
      },
      {
        question: "Czy pytanie o wyjazd oznacza rezerwację?",
        answer:
          "Nie. W panelu partnera w sekcji „Rezerwacje” wybierz „Pytania”. Odpowiedz e-mailem i ustal z uczestnikiem, jak potwierdzić udział.",
        link: questions,
      },
    ],
    related: [
      { href: "/wyjazdy/faq/travelers", label: "Wyjazd oczami uczestnika" },
      { href: "/wydarzenia/faq/organizers", label: "Organizacja warsztatu" },
      { href: "/pomoc/instruktor", label: "Profil instruktora" },
    ],
  },
  workshopsGuest: {
    path: "/wydarzenia/faq/travelers",
    label: "Udział w wydarzeniu",
    heading: "Jak znaleźć warsztat lub kurs jogi?",
    description:
      "Wybierz wydarzenie online lub na miejscu, porównaj terminy i sprawdź, jak zapytać o udział w warsztacie lub kursie jogi.",
    steps: [
      "Na liście wydarzeń wybierz ikonę z postacią w pozycji lotosu, żeby otworzyć filtry.",
      "W sekcji „Forma” wybierz „Online” lub „Stacjonarne”. Ustaw termin i wybierz „Pokaż wyniki”.",
      "Sprawdź program, miejsce i czas trwania zajęć.",
    ],
    action: { href: "/wydarzenia", label: "Znajdź wydarzenie" },
    questions: [
      {
        question: "Czy mogę przeglądać warsztaty bez konta?",
        answer:
          "Tak. Możesz sprawdzić program, termin i cenę. Zaloguj się, jeśli chcesz wysłać wiadomość przez formularz na stronie wydarzenia.",
      },
      {
        question: "Czym różni się kurs od warsztatu?",
        answer:
          "Kurs obejmuje cykl spotkań, na które zapisujesz się razem. Warsztat to zwykle jedno spotkanie poświęcone konkretnemu tematowi.",
      },
      {
        question: "Jak zapytać o miejsce?",
        answer:
          "Jeśli widzisz „Zapytaj o miejsce”, wpisz wiadomość i wybierz „Wyślij”. Gdy potrzebne jest logowanie, po powrocie sprawdź treść i wyślij ją. Pytanie nie jest rezerwacją.",
      },
      {
        question: "Dlaczego widzę „Kontakt” zamiast formularza?",
        answer:
          "Dla tego wydarzenia nie ma formularza wiadomości. W oknie „Kontakt” sprawdzisz, kto je organizuje.",
      },
      {
        question: "Gdzie znajdę odpowiedź?",
        answer:
          "Odpowiedź przyjdzie na adres e-mail Twojego konta. W sekcji „Zapytania” sprawdzisz, czy wiadomość została wysłana.",
        link: bookings,
      },
      {
        question: "Jak zapisać się na regularne zajęcia w studiu?",
        answer:
          "Otwórz grafik studia i wybierz konkretny termin. Przykładowy zapis możesz przejść bez zakładania konta.",
        link: demo,
      },
    ],
    related: [
      { href: "/wyjazdy/faq/travelers", label: "Wyjazdy z jogą" },
      { href: "/wydarzenia/faq/organizers", label: "Dodawanie wydarzeń" },
    ],
  },
  retreatsGuest: {
    path: "/wyjazdy/faq/travelers",
    label: "Udział w wyjeździe",
    heading: "Jak wybrać wyjazd z jogą?",
    description:
      "Porównaj terminy, ceny za osobę i warunki noclegu na wyjeździe z jogą. Sprawdź, jak zapytać o miejsce i gdzie szukać odpowiedzi.",
    steps: [
      "Otwórz filtry wyjazdów ikoną suwaków.",
      "Zaznacz daty w kalendarzu. W sekcji „Cena za jedną osobę” ustaw przedział i wybierz „Pokaż wyniki”.",
      "Porównaj program, rodzaj pokoju i posiłki w cenie pobytu.",
    ],
    action: { href: "/wyjazdy", label: "Znajdź wyjazd" },
    questions: [
      {
        question: "Czy mogę znaleźć wyjazd bez zakładania konta?",
        answer:
          "Tak. Bez logowania sprawdzisz terminy, program, noclegi i ceny. Konto przyda się do wysłania pytania przez formularz.",
      },
      {
        question: "Co oznacza cena „od” przy wyjeździe?",
        answer:
          "To najniższa podana cena. Sprawdź kwotę dla wybranego pokoju oraz to, czy obejmuje posiłki, dojazd i wszystkie zajęcia.",
      },
      {
        question: "Czy wyjazd jest dla mnie, jeśli dopiero zaczynam ćwiczyć?",
        answer:
          "Sprawdź poziom praktyki w opisie i liczbę zajęć w ciągu dnia. Zwróć uwagę, czy możesz pominąć część spotkań.",
      },
      {
        question: "Czy „Zapytaj o miejsce” potwierdza udział?",
        answer:
          "Nie. Po wysłaniu pytania poczekaj na odpowiedź organizatora i ustal z nim, jak potwierdzić udział. Jeśli zamiast formularza widzisz „Kontakt”, w tym oknie znajdziesz informacje o organizatorze.",
      },
      {
        question: "Jak sprawdzić, czy pytanie zostało wysłane?",
        answer:
          "Otwórz „Zapytania” na swoim koncie. Status „Zapytanie wysłane” potwierdza wysłanie wiadomości. Odpowiedzi szukaj w skrzynce e-mail.",
        link: bookings,
      },
      {
        question: "Co zrobić, jeśli zmienią mi się plany?",
        answer:
          "Sprawdź warunki rezygnacji w ofercie lub potwierdzeniu udziału. Zmianę terminu albo rezygnację ustal z organizatorem wyjazdu.",
      },
    ],
    related: [
      { href: "/wydarzenia/faq/travelers", label: "Warsztaty i kursy" },
      { href: "/wyjazdy/faq/organizers", label: "Dodawanie wyjazdów" },
    ],
  },
} satisfies Record<string, Guide>;

export type Topic = keyof typeof guides;
