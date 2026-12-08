declare module "next/navigation" {
  export function useRouter(): {
    push(href: string, options?: { scroll?: boolean }): void;
    replace(href: string, options?: { scroll?: boolean }): void;
    back(): void;
    forward(): void;
    refresh(): void;
    prefetch(href: string): void;
  };
  export function usePathname(): string;
  export function useSearchParams(): URLSearchParams;
  export function useParams<T extends Record<string, string | string[]> = Record<string, string>>(): T;
  export function redirect(url: string): never;
  export function notFound(): never;
}

declare module "next/font/google" {
  interface GoogleFontOptions {
    subsets?: string[];
    weight?: string | string[];
    style?: string | string[];
    variable?: string;
    display?: string;
  }
  interface GoogleFontResult {
    className: string;
    variable: string;
    style: { fontFamily: string };
  }
  export function Inter(options?: GoogleFontOptions): GoogleFontResult;
  export function Poppins(options?: GoogleFontOptions): GoogleFontResult;
}
