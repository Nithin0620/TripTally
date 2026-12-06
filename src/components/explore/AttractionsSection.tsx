import { Landmark } from 'lucide-react';

interface Attraction {
  name: string;
  description: string;
  image_placeholder: string;
}

interface AttractionsSectionProps {
  attractions: Attraction[];
  placeName: string;
}

function AttractionCard({
  attraction,
  index,
}: {
  attraction: Attraction;
  index: number;
}) {
  return (
    <div
      className="group animate-fadeInUp transition-transform duration-300 hover:-translate-y-1.5"
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      <div className="relative mb-4 h-60 overflow-hidden rounded-2xl bg-brand-bg-mid shadow-neu-sm sm:h-64">
        <img
          src={attraction.image_placeholder}
          alt={attraction.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>
      <h3 className="mb-2 text-lg font-bold text-brand-ink transition-colors group-hover:text-brand-accent-hover">
        {attraction.name}
      </h3>
      <p className="text-sm leading-relaxed text-brand-muted">{attraction.description}</p>
    </div>
  );
}

export default function AttractionsSection({
  attractions,
  placeName,
}: AttractionsSectionProps) {
  return (
    <section className="py-16 md:py-20">
      <div className="mb-10 animate-fadeIn">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange/10 text-brand-accent-hover">
            <Landmark className="h-5 w-5" />
          </span>
          <h2 className="font-serif-display text-3xl text-brand-ink md:text-4xl">
            Must-Visit Attractions
          </h2>
        </div>
        <p className="mb-4 text-sm text-brand-muted">
          Handpicked highlights to experience while exploring {placeName}.
        </p>
        <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
      </div>

      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {attractions.map((attraction, idx) => (
          <AttractionCard key={idx} attraction={attraction} index={idx} />
        ))}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </section>
  );
}
