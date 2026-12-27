import fs from "node:fs";
import path from "node:path";
import { getSession } from "@/lib/auth-server";
import Dashboard from "@/components/Dashboard";

export default async function HomePage() {
  const isAdmin = await getSession();
  const bannerSrc = fs.existsSync(path.join(process.cwd(), "public", "banner.jpg")) ? "/banner.jpg" : "/bg.jpg";
  return <Dashboard isAdmin={isAdmin} bannerSrc={bannerSrc} />;
}
