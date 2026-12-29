import type { StudioCardData } from "@/components/common/StudioCard";
import { StudioCard } from "@/components/common/StudioCard";

interface InstructorStudiosSectionProps {
  studios: StudioCardData[];
  onVisit: (action: "studio", studioId: string) => void;
  onContact?: () => void;
}

export function InstructorStudiosSection({
  studios,
  onVisit,
  onContact,
}: InstructorStudiosSectionProps) {
  if (studios.length === 0) return null;

  return (
    <section id="worksAt" className="mx-auto max-w-5xl px-4 py-5 scroll-mt-16">
      <h2 className="mb-1 text-[18px] font-semibold text-[#222222]">Gdzie mnie znajdziesz</h2>
      <p className="mb-4 text-sm text-[#717171]">Regularnie prowadzę zajęcia w tych miejscach:</p>

      <div className="flex flex-col gap-3">
        {studios.map((studio) =>
          studio.link_confirmed && studio.slug ? (
            <div key={studio.id} onClickCapture={() => onVisit("studio", studio.id)}>
              <StudioCard studio={studio} />
            </div>
          ) : (
            <div key={studio.id}>
              <StudioCard studio={{ ...studio, slug: null }} />
              {onContact && (
                <button
                  type="button"
                  className="ml-[60px] text-sm font-semibold text-brand-green-700"
                  onClick={onContact}
                >
                  Napisz do mnie
                </button>
              )}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
