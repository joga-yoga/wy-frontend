import type { ReactNode } from "react";

// React streams the server HTML inside a hidden wrapper. When scripts are disabled,
// override the base layer's hidden rule and dismiss the public layout's loading screen.
export function DirectoryDocument({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  return (
    <div data-studia-content className={className}>
      <noscript>
        <style>{`
          @layer base {
            div[hidden]:has(> [data-studia-content]) { display: contents !important; }
          }
          [data-page-spinner] { display: none; }
        `}</style>
      </noscript>
      {children}
    </div>
  );
}
