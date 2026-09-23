export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug } = await params;

  return (
    <div>
      {/* data-navbar="black" → navbar flips to black while this hero sits under it */}
      <section
        data-navbar="black"
        className="flex min-h-[60vh] flex-col justify-center gap-4 bg-ink px-6 py-24 text-white md:px-12"
      >
        <span className="text-sm font-medium tracking-widest text-white/50 uppercase">
          Program
        </span>
        <h1 className="text-5xl font-bold capitalize md:text-6xl">{slug}</h1>
      </section>

      <section className="py-24">
        <div className="text-ink/40">Program details to come.</div>
      </section>
    </div>
  );
}
