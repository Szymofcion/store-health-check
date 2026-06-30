import { Nav } from "@/components/Nav";
import { Landing } from "@/components/landing/Landing";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <Landing />
    </div>
  );
}
