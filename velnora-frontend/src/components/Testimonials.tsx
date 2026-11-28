'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star, CheckCircle2, Award } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import AnimatedSection from '@/components/ui/AnimatedSection';

const TESTIMONIALS = [
  {
    name: 'Sarah Chen',
    role: 'Chief Marketing Officer',
    company: 'TechFlow SaaS',
    scope: 'Next.js Web App & Organic Search Engine',
    rating: 5,
    quote: "Velnora transformed our inbound acquisition. In 5 months we went from ranking page 4 to holding top-3 positions for high-intent B2B search terms. Inbound qualified demo requests jumped from 14/mo to 68/mo. Their team communicates daily in Slack like a high-velocity in-house unit.",
    initials: 'SC',
    color: 'from-purple-500 to-blue-500'
  },
  {
    name: 'Marcus Reid',
    role: 'Founder & CEO',
    company: 'GreenLeaf Wellness',
    scope: 'Shopify Storefront & Editorial Engine',
    rating: 5,
    quote: "The content machine and storefront they built for us generates over 250K readers monthly and 48% of our revenue now originates completely organically without burning ad spend. They delivered the custom design system in under 3 weeks.",
    initials: 'MR',
    color: 'from-emerald-500 to-teal-500'
  },
  {
    name: 'Priya Sharma',
    role: 'Head of Growth',
    company: 'FinanceFirst Banking',
    scope: 'Paid Ad Creatives & Landing Page Sprints',
    rating: 5,
    quote: "4.2x ROAS on paid media while dropping our customer acquisition cost by 38% is something we had never achieved with previous agencies. Transparent reporting, daily Loom updates, and zero fluff.",
    initials: 'PS',
    color: 'from-orange-500 to-pink-500'
  },
  {
    name: 'James Okafor',
    role: 'Chief Executive Officer',
    company: 'BuildCo Enterprise',
    scope: 'Enterprise Design System & Product Tours',
    rating: 5,
    quote: "Our new platform is a true revenue asset. Bounce rate dropped 60% and qualified enterprise demo bookings tripled in our first 45 days. They handled our Figma components and code architecture with zero friction.",
    initials: 'JO',
    color: 'from-cyan-500 to-blue-500'
  },
];

export default function Testimonials() {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'center', containScroll: false },
    [Autoplay({ delay: 6000, stopOnInteraction: false })]
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!emblaApi) return;
    
    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    emblaApi.on('select', onSelect);
    onSelect();

    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi]);

  const prev = () => emblaApi?.scrollPrev();
  const next = () => emblaApi?.scrollNext();
  const scrollTo = (index: number) => emblaApi?.scrollTo(index);

  return (
    <section id="testimonials" className="py-20 relative z-10 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <AnimatedSection className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#14B8A6]/30 bg-[#0F4F4B]/30 text-[#14B8A6] text-xs font-semibold mb-4 uppercase tracking-wider">
            <Award className="w-3.5 h-3.5 text-[#14B8A6]" />
            <span>Client Endorsements</span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5 text-slate-900 dark:text-[#F7F9F8]">
            Trusted by Growth Leaders.{' '}
            <span className="bg-gradient-to-r from-[#14B8A6] via-[#2dd4bf] to-[#8AA9A1] bg-clip-text text-transparent font-display">
              Unfiltered Feedback.
            </span>
          </h2>
          <p className="text-lg md:text-xl text-slate-600 dark:text-[#DCEDE9] max-w-2xl mx-auto font-normal">
            Direct feedback from business leaders who partner with VELNORA to build their digital presence and accelerate revenue.
          </p>
        </AnimatedSection>

        <div className="relative">
          {/* Carousel Viewport */}
          <div className="overflow-hidden cursor-grab active:cursor-grabbing px-2 sm:px-6" ref={emblaRef}>
            <div className="flex">
              {TESTIMONIALS.map((t, idx) => {
                const isActive = idx === selectedIndex;
                return (
                  <div key={idx} className="flex-[0_0_100%] min-w-0 px-2 sm:px-4">
                    <motion.div
                      animate={{
                        scale: isActive ? 1 : 0.94,
                        opacity: isActive ? 1 : 0.45,
                      }}
                      transition={{ duration: 0.4, ease: 'easeOut' }}
                    >
                      <div className="p-8 sm:p-12 md:p-14 rounded-3xl glass-3d-card relative overflow-hidden text-center border border-[#DCEDE9] dark:border-[#285653] shadow-lg">
                        {/* Quotation watermark */}
                        <div className="absolute top-4 left-6 text-[120px] sm:text-[160px] font-black leading-none text-[#14B8A6]/[0.08] pointer-events-none select-none font-display">
                          &ldquo;
                        </div>

                        {/* Corner glow bleed */}
                        <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-[#14B8A6]/10 blur-3xl pointer-events-none" />

                        {/* Verification & Scope Header */}
                        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 mb-6">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: t.rating }).map((_, i) => (
                              <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                          <span className="text-gray-500">&bull;</span>
                          <span className="text-[11px] font-semibold text-[#14B8A6] bg-[#0F4F4B]/30 border border-[#14B8A6]/30 px-3 py-0.5 rounded-full flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#14B8A6]" />
                            <span>Verified Client Partner</span>
                          </span>
                        </div>

                        {/* Quote */}
                        <blockquote className="relative z-10 text-lg sm:text-xl md:text-2xl text-slate-800 dark:text-[#F7F9F8] leading-relaxed font-medium mb-8 max-w-4xl mx-auto">
                          &ldquo;{t.quote}&rdquo;
                        </blockquote>

                        {/* Scope Delivered Tag */}
                        <div className="relative z-10 mb-8 inline-block">
                          <span className="text-[11px] font-medium text-slate-600 dark:text-[#DCEDE9] bg-[#DCEDE9]/40 dark:bg-[#0F4F4B]/40 border border-[#DCEDE9] dark:border-[#285653] px-3.5 py-1 rounded-full">
                            Delivered: {t.scope}
                          </span>
                        </div>

                        {/* Founder Bio */}
                        <div className="relative z-10 flex items-center justify-center gap-3.5">
                          <div className={`w-12 h-12 rounded-full bg-gradient-to-br from-[#0F4F4B] to-[#14B8A6] flex items-center justify-center text-white font-bold text-base border border-white/20 shadow-md`}>
                            {t.initials}
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-slate-900 dark:text-[#F7F9F8] text-base">{t.name}</div>
                            <div className="text-xs text-slate-500 dark:text-[#8AA9A1] font-normal">{t.role}, <span className="text-[#14B8A6] font-semibold">{t.company}</span></div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Nav Arrows & Dots */}
          <div className="flex justify-center items-center gap-4 mt-8">
            <button onClick={prev} className="w-10 h-10 rounded-full glass-btn flex items-center justify-center text-gray-300 hover:text-white transition-all cursor-pointer">
              <ChevronLeft className="w-5 h-5" />
            </button>
            {TESTIMONIALS.map((_, i) => (
              <button
                key={i}
                onClick={() => scrollTo(i)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  i === selectedIndex ? 'w-8 bg-[#14B8A6] shadow-[0_0_10px_rgba(20,184,166,0.6)]' : 'w-2.5 bg-gray-600 hover:bg-gray-400'
                }`}
              />
            ))}
            <button onClick={next} className="w-10 h-10 rounded-full glass-btn flex items-center justify-center text-gray-300 hover:text-white transition-all cursor-pointer">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
