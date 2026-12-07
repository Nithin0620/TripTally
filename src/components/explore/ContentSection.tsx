import { ArrowRight } from 'lucide-react';

interface ContentSectionProps {
  title: string;
  content: string;
  imageUrl: string;
  imagePosition?: 'left' | 'right';
  index?: number;
}

export default function ContentSection({
  title,
  content,
  imageUrl,
  imagePosition = 'left',
  index = 0,
}: ContentSectionProps) {
  const isLeft = imagePosition === 'left';

  return (
    <section
      className="animate-fadeIn py-10 md:py-16"
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      <div
        className={`flex flex-col ${
          isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
        } items-center gap-8 md:gap-12`}
      >
        <div
          className="w-full animate-slideInLeft md:w-1/2"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <img
            src={imageUrl}
            alt={title}
            className="h-72 w-full rounded-3xl object-cover shadow-neu-lg transition-transform duration-300 hover:scale-[1.02] sm:h-96"
            loading="lazy"
          />
        </div>

        <div
          className="w-full animate-slideInRight md:w-1/2"
          style={{ animationDelay: `${(index + 1) * 0.1}s` }}
        >
          <h2 className="mb-4 font-serif-display text-3xl text-brand-ink md:text-4xl">{title}</h2>
          <p className="mb-6 text-base leading-relaxed text-brand-muted md:text-lg">{content}</p>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(title)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent-hover transition-all hover:gap-3 hover:text-brand-ink"
          >
            <span>Learn more</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <style>{`
        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-40px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(40px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-slideInLeft {
          animation: slideInLeft 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-slideInRight {
          animation: slideInRight 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </section>
  );
}
