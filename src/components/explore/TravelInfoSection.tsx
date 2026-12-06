'use client';

import { motion } from 'framer-motion';
import { Banknote, Calendar, Clock, Leaf, Star } from 'lucide-react';

interface TravelInfoSectionProps {
  budget: string;
  duration: string;
  bestTime: string;
  sustainabilityScore?: number | null;
  seasonScore?: number | null;
}

export default function TravelInfoSection({
  budget,
  duration,
  bestTime,
  sustainabilityScore,
  seasonScore,
}: TravelInfoSectionProps) {
  const infoItems = [
    {
      icon: Banknote,
      label: 'Average Budget',
      value: budget,
      color: 'from-brand-orange/20 to-brand-orange/5',
      borderColor: 'border-brand-orange/30',
      iconClass: 'text-brand-accent-hover',
    },
    {
      icon: Clock,
      label: 'Travel Duration',
      value: duration,
      color: 'from-brand-bg-mid to-brand-bg-soft',
      borderColor: 'border-brand-ink/10',
      iconClass: 'text-brand-ink',
    },
    {
      icon: Calendar,
      label: 'Best Time to Visit',
      value: bestTime,
      color: 'from-brand-bg-mid to-brand-bg-soft',
      borderColor: 'border-brand-ink/10',
      iconClass: 'text-brand-ink',
    },
  ];

  if (sustainabilityScore != null) {
    infoItems.push({
      icon: Leaf,
      label: 'Sustainability Score',
      value: `${Math.round(sustainabilityScore)}/100`,
      color: 'from-emerald-500/20 to-emerald-500/5',
      borderColor: 'border-emerald-500/30',
      iconClass: 'text-brand-emerald',
    });
  }

  if (seasonScore != null) {
    infoItems.push({
      icon: Star,
      label: 'Season Fit',
      value: `${Math.round(seasonScore)}/100`,
      color: 'from-brand-star/25 to-brand-star/5',
      borderColor: 'border-brand-star/30',
      iconClass: 'text-brand-accent-hover',
    });
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  };

  return (
    <section className="py-16 md:py-20">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
        className="mb-10"
      >
        <h2 className="mb-3 font-serif-display text-3xl text-brand-ink md:text-4xl">
          Travel Information
        </h2>
        <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
      </motion.div>

      <motion.div
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        {infoItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              variants={itemVariants}
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
            >
              <div
                className={`relative overflow-hidden rounded-2xl border ${item.borderColor} bg-gradient-to-br ${item.color} p-6 shadow-neu-sm backdrop-blur-sm sm:p-7`}
              >
                <div className="relative z-10">
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/75 shadow-neu-sm">
                    <Icon size={22} className={item.iconClass} />
                  </div>

                  <p className="mb-1.5 text-sm font-medium text-brand-muted">{item.label}</p>
                  <p className="break-words text-xl font-bold text-brand-ink md:text-2xl">
                    {item.value}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
