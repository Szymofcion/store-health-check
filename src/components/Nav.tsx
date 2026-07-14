import Link from "next/link";
import { auth, signIn, signOut } from "@/auth";
import { Container } from "./ui/Container";

const navLinks = ["Jak to działa", "Co sprawdzamy", "Cennik"];

// Top navigation. Reads the session on the server, so no SessionProvider and
// no client-side session fetch are needed.
export const Nav = async () => {
  const session = await auth();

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

          {session ? (
            <form
              action={async () => {
                "use server";
                await signOut();
              }}
            >
              <button className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-soft transition hover:bg-bg2 hover:text-ink">
                Wyloguj
              </button>
            </form>
          ) : (
            <form
              action={async () => {
                "use server";
                await signIn("github");
              }}
            >
              <button className="rounded-lg px-3 py-2 text-[13.5px] font-medium text-soft transition hover:bg-bg2 hover:text-ink">
                Zaloguj
              </button>
            </form>
          )}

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
