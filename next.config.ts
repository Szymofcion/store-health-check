import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // @react-pdf/renderer (+ fontkit) must run as a real Node dependency, not be
  // bundled — it's used server-side to render the report PDF.
  serverExternalPackages: ["@react-pdf/renderer"],
};

export default nextConfig;
