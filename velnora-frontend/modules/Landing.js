window.AppComponents.Landing = ({ setPage, setAuthMode }) => {
  return (
    <div className="fade-in">
      <header className="landing-nav">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "12px", height: "12px", borderRadius: "50%", background: "var(--primary-gradient)", boxShadow: "var(--accent-glow)" }}></div>
          <h2 style={{ fontSize: "20px", fontWeight: "700" }}>Velnora Agency</h2>
        </div>
        <div className="landing-nav-links">
          <a href="#services" className="landing-nav-link">Services</a>
          <a href="#work" className="landing-nav-link">Our Work</a>
          <a href="#workflow" className="landing-nav-link">Workflow</a>
          <a href="#" className="landing-nav-link" onClick={(e) => { e.preventDefault(); setPage("auth"); setAuthMode("login"); }}>Client Portal</a>
        </div>
        <button className="btn btn-primary" onClick={() => { setPage("auth"); setAuthMode("login"); }}>
          Sign In
        </button>
      </header>

      <section className="landing-hero">
        <h1>We Scale Brands From <span>Concept to Conversion</span></h1>
        <p>The premium, modern marketing agency providing complete execution from Discovery Call to high-performing final deliverables.</p>
        <div style={{ display: "flex", gap: "20px", justifyContent: "center", position: "relative", zIndex: 10 }}>
          <button className="btn btn-primary" style={{ padding: "16px 32px", fontSize: "16px" }} onClick={() => { setPage("auth"); setAuthMode("signup"); }}>
            Get Started
          </button>
          <button className="btn btn-secondary" style={{ padding: "16px 32px", fontSize: "16px" }} onClick={() => { setPage("auth"); setAuthMode("login"); }}>
            Enter Portal
          </button>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" style={{ padding: "100px 20px", maxWidth: "1200px", margin: "0 auto", position: "relative", zIndex: 10 }}>
        <div style={{ textAlign: "center", marginBottom: "60px" }}>
          <h2 style={{ fontSize: "36px", marginBottom: "16px" }}>Our Services</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "18px", maxWidth: "600px", margin: "0 auto" }}>End-to-end solutions designed to elevate your brand.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "30px" }}>
          {[
            { icon: "🎨", title: "Brand Identity", desc: "Crafting memorable visual identities that resonate with your target audience." },
            { icon: "📈", title: "Growth Marketing", desc: "Data-driven campaigns to exponentially scale your user acquisition." },
            { icon: "💻", title: "Digital Experiences", desc: "Immersive websites and applications built on modern tech stacks." }
          ].map(s => (
            <div key={s.title} className="glass-panel" style={{ padding: "40px", textAlign: "center" }}>
              <div style={{ fontSize: "40px", marginBottom: "20px" }}>{s.icon}</div>
              <h3 style={{ fontSize: "24px", marginBottom: "12px" }}>{s.title}</h3>
              <p style={{ color: "var(--text-secondary)" }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" style={{ padding: "100px 20px", maxWidth: "1200px", margin: "0 auto", position: "relative", zIndex: 10 }}>
        <div style={{ textAlign: "center", marginBottom: "60px" }}>
          <h2 style={{ fontSize: "36px", marginBottom: "16px" }}>How We Work</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "18px", maxWidth: "600px", margin: "0 auto" }}>Our streamlined process ensures transparency and quality.</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "40px" }}>
          {[
            { step: "01", title: "Discovery", desc: "We analyze your business needs and formulate a custom strategy." },
            { step: "02", title: "Execution", desc: "Our team builds and launches the campaigns with precision." },
            { step: "03", title: "Optimization", desc: "Continuous monitoring and refining for maximum ROI." }
          ].map((w, i) => (
            <div key={w.step} className="glass-panel" style={{ display: "flex", alignItems: "center", padding: "30px", gap: "30px" }}>
              <div style={{ fontSize: "48px", fontWeight: "800", color: "var(--text-accent)", opacity: 0.5 }}>{w.step}</div>
              <div>
                <h3 style={{ fontSize: "24px", marginBottom: "8px" }}>{w.title}</h3>
                <p style={{ color: "var(--text-secondary)" }}>{w.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: "40px 20px", textAlign: "center", borderTop: "1px solid var(--border-glow)", position: "relative", zIndex: 10 }}>
        <p style={{ color: "var(--text-secondary)" }}>© 2026 Velnora Agency. All rights reserved.</p>
      </footer>
    </div>
  );
};
