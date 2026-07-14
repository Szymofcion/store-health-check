import Link from "next/link";
import { Container } from "./ui/Container";

const navLinks = ["Jak to działa", "Co sprawdzamy", "Cennik"];

// Top navigation. "Home" is the landing route.
export const Nav = () => {
  return (
    <nav className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <Container className="flex items-center justify-between py-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink"
        >
          <span className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-linear-to-br from-brand to-brand-ink text-[15px] text-white shadow-soft">
            ◐
          </span>
          SklepCheck
        </Link>
        <div className="flex items-center gap-1.5">
          {navLinks.map((label) => (
            <a
              key={label}
              href="#"
              className="hidden rounded-lg px-3 py-2 text-[13.5px] font-medium text-soft transition hover:bg-bg2 hover:text-ink sm:block"
            >
              {label}
            </a>
          ))}
          <Link
            href="/"
            className="rounded-lg bg-ink px-4 py-2 text-[13.5px] font-semibold text-white transition hover:-translate-y-px hover:shadow-card"
          >
            Skanuj sklep
          </Link>
        </div>
      </Container>
    </nav>
  );
};
