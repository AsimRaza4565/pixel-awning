import { getDb, getSettings } from "@pixel-awning/shared/db";

export const dynamic = "force-dynamic";

/** What someone sees if they trim a demo link back to the bare domain. */
export default async function Home() {
  const settings = await getSettings(await getDb());
  return (
    <main className="grid min-h-screen place-items-center bg-[#faf9f7] px-6 font-sans text-neutral-800">
      <div className="text-center">
        <p className="text-2xl font-semibold tracking-tight">{settings.studioName}</p>
        <p className="mt-2 text-neutral-500">Website redesign concepts for local businesses.</p>
      </div>
    </main>
  );
}
