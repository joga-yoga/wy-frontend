import { NextResponse } from "next/server";

import { STUDIA_PATH } from "./directorySearch";
import { HIND_SILIGURI_FONT_FAMILY } from "./typography";

const copy = {
  404: {
    title: "Nie znaleziono strony",
    description: "Sprawdź adres lub wyszukaj miasto albo studio jogi.",
  },
  503: {
    title: "Katalog jest chwilowo niedostępny",
    description: "Spróbuj ponownie za chwilę.",
  },
};

export function directoryProblemResponse(status: keyof typeof copy) {
  const { title, description } = copy[status];
  return new NextResponse(
    `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title>${title} | joga.yoga</title>
  <style>
    body { font-family: ${HIND_SILIGURI_FONT_FAMILY}; color: #1f2937; }
    main { max-width: 40rem; margin: 5rem auto; padding: 0 1.25rem; }
    a { color: inherit; }
  </style>
</head>
<body>
  <main><h1>${title}</h1><p>${description}</p><a href="${STUDIA_PATH}">Przejdź do katalogu studiów</a></main>
</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, follow",
        ...(status === 503 ? { "Retry-After": "60" } : {}),
      },
    },
  );
}
