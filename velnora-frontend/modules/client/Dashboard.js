window.AppComponents.ClientDashboard = ({ user, projects, onSelectProject }) => {
  const { useState } = React;
  const pendingAssets = projects.reduce((acc, p) => acc + (p.assets ? p.assets.filter(a => a.status === 'pending').length : 0), 0);
  const activeCount = projects.length;

  const handleApplyService = (serviceName) => {
    alert(`Thank you for your interest in ${serviceName}! An account manager will reach out to you shortly.`);
  };

  const getProgress = (phase) => {
    const phases = { 'onboarding': 25, 'discovery': 50, 'execution': 75, 'review': 90, 'completed': 100 };
    return phases[phase?.toLowerCase()] || 0;
  };
  
  return (
    <div className="fade-in" style={{ paddingBottom: "60px" }}>
      {/* Client Welcome Banner */}
      <div className="glass-panel" style={{ position: "relative", overflow: "hidden", padding: "60px 40px", marginBottom: "40px", background: "linear-gradient(135deg, rgba(16, 25, 40, 0.8) 0%, rgba(10, 15, 25, 0.95) 100%)", border: "1px solid rgba(0, 242, 254, 0.2)", borderRadius: "20px" }}>
        <div style={{ position: "absolute", top: "-50%", right: "-10%", width: "400px", height: "400px", background: "radial-gradient(circle, rgba(0,242,254,0.15) 0%, transparent 70%)", borderRadius: "50%", zIndex: 0 }}></div>
        <div style={{ position: "relative", zIndex: 1 }}>
          <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-accent)", textTransform: "uppercase", letterSpacing: "2px", marginBottom: "8px", display: "inline-block" }}>Velnora Client Portal</span>
          <h1 style={{ fontSize: "42px", marginBottom: "16px", fontWeight: "800" }}>Welcome back, <span style={{ color: "#fff" }}>{user?.name}</span> 👋</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "18px", maxWidth: "600px", lineHeight: "1.6" }}>Your executive command center. Monitor campaign progress, review assets, and explore new growth opportunities all in one place.</p>
        </div>
      </div>

      {/* Premium Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "24px", marginBottom: "50px" }}>
        <div className="glass-panel" style={{ padding: "30px", display: "flex", alignItems: "center", gap: "24px", borderRadius: "16px", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "16px", background: "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(16,185,129,0.05))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", border: "1px solid rgba(16,185,129,0.3)" }}>🚀</div>
          <div>
            <div style={{ fontSize: "32px", fontWeight: "800" }}>{activeCount}</div>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "600" }}>Active Campaigns</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: "30px", display: "flex", alignItems: "center", gap: "24px", borderRadius: "16px", background: "rgba(255,255,255,0.02)", borderColor: pendingAssets > 0 ? "rgba(245,158,11,0.5)" : "var(--border-glow)" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "16px", background: "linear-gradient(135deg, rgba(245,158,11,0.2), rgba(245,158,11,0.05))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", border: "1px solid rgba(245,158,11,0.3)" }}>📁</div>
          <div>
            <div style={{ fontSize: "32px", fontWeight: "800", color: pendingAssets > 0 ? "#f59e0b" : "inherit" }}>{pendingAssets}</div>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "600" }}>Pending Approvals</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: "30px", display: "flex", alignItems: "center", gap: "24px", borderRadius: "16px", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ width: "60px", height: "60px", borderRadius: "16px", background: "linear-gradient(135deg, rgba(130,92,255,0.2), rgba(130,92,255,0.05))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", border: "1px solid rgba(130,92,255,0.3)" }}>💬</div>
          <div>
            <div style={{ fontSize: "32px", fontWeight: "800" }}>24/7</div>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "600" }}>Priority Support</div>
          </div>
        </div>
      </div>

      {/* Campaign Tracking Section */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <h2 style={{ fontSize: "28px", fontWeight: "700" }}>Campaign Status</h2>
      </div>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "20px", marginBottom: "60px" }}>
        {projects.map(p => {
          const progress = getProgress(p.phase);
          return (
            <div key={p.id} className="glass-panel" style={{ padding: "30px", cursor: "pointer", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "20px", borderRadius: "16px", transition: "all 0.3s ease" }} onClick={() => onSelectProject(p)} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'var(--text-accent)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border-glow)'; }}>
              <div style={{ flex: "1 1 250px" }}>
                <h3 style={{ fontSize: "22px", marginBottom: "8px", fontWeight: "700" }}>{p.name}</h3>
                <span style={{ fontSize: "12px", padding: "6px 12px", background: p.status === 'active' ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.1)", color: p.status === 'active' ? "#10b981" : "#fff", fontWeight: "600", borderRadius: "20px", border: `1px solid ${p.status === 'active' ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.2)'}` }}>
                  {p.status.toUpperCase()}
                </span>
              </div>
              
              <div style={{ flex: "2 1 400px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                  <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>Current Phase: <strong style={{ color: "#fff", textTransform: "capitalize" }}>{p.phase}</strong></span>
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-accent)" }}>{progress}%</span>
                </div>
                <div style={{ height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)" }}>
                   <div style={{ height: "100%", background: "var(--primary-gradient)", width: `${progress}%`, transition: "width 1s ease-in-out", boxShadow: "0 0 10px rgba(0,242,254,0.5)" }}></div>
                </div>
              </div>
              
              <div style={{ flex: "0 0 auto" }}>
                <button className="btn btn-secondary" style={{ padding: "10px 20px" }}>View Workspace &rarr;</button>
              </div>
            </div>
          );
        })}
        {projects.length === 0 && (
          <div className="glass-panel" style={{ padding: "60px", textAlign: "center" }}>
            <div style={{ fontSize: "48px", marginBottom: "20px" }}>🌱</div>
            <h3 style={{ fontSize: "24px", marginBottom: "12px" }}>No active campaigns yet</h3>
            <p style={{ color: "var(--text-secondary)", maxWidth: "400px", margin: "0 auto" }}>Explore our services below to start your next growth journey.</p>
          </div>
        )}
      </div>

      {/* New Services Upsell Section */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h2 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "8px" }}>Explore New Services</h2>
          <p style={{ color: "var(--text-secondary)" }}>Scale your brand further with our specialized add-ons.</p>
        </div>
      </div>
      
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "24px" }}>
        {[
          { icon: "🎥", title: "Video Production", price: "Custom Quote", desc: "High-end commercials and social-first video content to capture attention.", color: "rgba(236, 72, 153, 0.2)" },
          { icon: "🔍", title: "Technical SEO Audits", price: "From $1,500", desc: "Deep dive into your site architecture to dominate search rankings.", color: "rgba(59, 130, 246, 0.2)" },
          { icon: "📱", title: "App Development", price: "Custom Quote", desc: "Native iOS and Android applications built for performance and scale.", color: "rgba(16, 185, 129, 0.2)" }
        ].map(svc => (
          <div key={svc.title} className="glass-panel" style={{ padding: "30px", borderRadius: "16px", display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.02)" }}>
            <div style={{ width: "60px", height: "60px", borderRadius: "16px", background: svc.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", marginBottom: "20px" }}>
              {svc.icon}
            </div>
            <h3 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "8px" }}>{svc.title}</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.6", marginBottom: "24px", flexGrow: 1 }}>{svc.desc}</p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", borderTop: "1px solid var(--border-glow)", paddingTop: "20px" }}>
              <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-accent)" }}>{svc.price}</span>
              <button className="btn btn-primary" style={{ padding: "8px 16px", fontSize: "13px" }} onClick={() => handleApplyService(svc.title)}>Apply Now</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
