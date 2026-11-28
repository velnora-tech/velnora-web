import React from 'react';

export default function ClientPartners() {
  return (
    <section className="py-24 text-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <div className="mb-12 text-sm text-gray-400 uppercase tracking-widest text-center">
        Trusted by industry leaders
      </div>
      
      <div className="flex flex-wrap justify-center gap-12 mb-24 opacity-60">
        <div className="font-bold text-xl text-gray-300">TechFlow</div>
        <div className="font-bold text-xl text-gray-300">FinanceFirst</div>
        <div className="font-bold text-xl text-gray-300">GreenLeaf</div>
        <div className="font-bold text-xl text-gray-300">Luxe Fashion</div>
        <div className="font-bold text-xl text-gray-300">BuildCo</div>
        <div className="font-bold text-xl text-gray-300">FoodHub</div>
      </div>

      <h2 className="text-4xl md:text-6xl font-bold mb-6 drop-shadow-[0_0_20px_rgba(255,255,255,0.4)]">
        We're Client Partners First
      </h2>
      <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
        Founded on the belief that agencies should be growth partners, not just service providers. We succeed when you succeed — it's that simple.
      </p>
    </section>
  );
}
