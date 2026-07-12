const { useState, useEffect } = React;
const { Landing, Auth, ClientDashboard, EmployeeDashboard, AdminDashboard, Background3D } = window.AppComponents;

const App = () => {
  const [page, setPage] = useState("landing");
  const [authMode, setAuthMode] = useState("login");
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("velnora_token");
    if (token) {
      loadSession();
    }
  }, []);

  const loadSession = async () => {
    try {
      const u = await window.apiFetch("/me");
      setUser(u);
      setPage("dashboard");
      const projs = await window.apiFetch("/projects");
      setProjects(projs || []);
    } catch (e) {
      console.error(e);
      localStorage.removeItem("velnora_token");
      setPage("landing");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("velnora_token");
    setUser(null);
    setPage("landing");
  };

  return (
    <>
      <Background3D page={page} />
      
      {page === "landing" && (
        <Landing setPage={setPage} setAuthMode={setAuthMode} />
      )}

      {page === "auth" && (
        <Auth 
          authMode={authMode} 
          setAuthMode={setAuthMode} 
          setPage={setPage} 
          onLoginSuccess={loadSession} 
        />
      )}

      {page === "dashboard" && user && (
        <div className="dashboard-layout fade-in" style={{ display: "flex", width: "100%", height: "100vh" }}>
          <aside className="sidebar glass-panel" style={{ 
            width: isSidebarCollapsed ? "80px" : "260px",
            height: "100vh",
            position: "sticky",
            top: 0,
            display: "flex",
            flexDirection: "column",
            transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            overflow: "hidden",
            zIndex: 100,
            borderRight: "1px solid var(--border-glow)",
            borderTop: "none",
            borderBottom: "none",
            borderLeft: "none",
            borderRadius: "0",
            background: "rgba(10,15,25,0.85)",
            backdropFilter: "blur(12px)"
          }}>
            <div style={{ padding: "24px 20px", display: "flex", alignItems: "center", justifyContent: isSidebarCollapsed ? "center" : "space-between", borderBottom: "1px solid var(--border-glow)" }}>
               {!isSidebarCollapsed && (
                 <div style={{ display: "flex", alignItems: "center", gap: "10px", opacity: isSidebarCollapsed ? 0 : 1, transition: "opacity 0.2s" }}>
                   <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "var(--primary-gradient)", boxShadow: "var(--accent-glow)" }}></div>
                   <h2 style={{ fontSize: "20px", fontWeight: "700", color: "var(--text-primary)", letterSpacing: "1px" }}>Velnora</h2>
                 </div>
               )}
               <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} style={{ background: "transparent", border: "none", color: "var(--text-accent)", cursor: "pointer", fontSize: "20px", display: "flex", alignItems: "center", justifyContent: "center", width: "32px", height: "32px", borderRadius: "8px" }} onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,242,254,0.1)"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                 {isSidebarCollapsed ? "☰" : "⟵"}
               </button>
            </div>

            <nav style={{ padding: "24px 16px", display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
               <button className="btn btn-secondary" style={{ display: "flex", alignItems: "center", justifyContent: isSidebarCollapsed ? "center" : "flex-start", gap: "12px", border: !selectedProject ? "1px solid var(--text-accent)" : "1px solid transparent", background: !selectedProject ? "rgba(0,242,254,0.1)" : "transparent", padding: isSidebarCollapsed ? "12px 0" : "12px 16px", borderRadius: "12px", color: !selectedProject ? "#fff" : "var(--text-secondary)", transition: "all 0.2s" }} onClick={() => setSelectedProject(null)}>
                 <span style={{ fontSize: "18px" }}>📊</span>
                 {!isSidebarCollapsed && <span style={{ fontWeight: !selectedProject ? "600" : "400" }}>Overview</span>}
               </button>
            </nav>

            <div style={{ padding: "20px", borderTop: "1px solid var(--border-glow)", display: "flex", flexDirection: "column", gap: "12px", alignItems: isSidebarCollapsed ? "center" : "flex-start" }}>
              {!isSidebarCollapsed ? (
                <div style={{ display: "flex", alignItems: "center", gap: "12px", width: "100%", opacity: isSidebarCollapsed ? 0 : 1, transition: "opacity 0.2s" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "linear-gradient(135deg, rgba(0,242,254,0.2), rgba(0,0,0,0.5))", border: "1px solid var(--text-accent)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", color: "#fff" }}>
                    {user.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1, overflow: "hidden" }}>
                    <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                    <div style={{ fontSize: "12px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px", marginTop: "2px" }}>{user.role}</div>
                  </div>
                </div>
              ) : (
                <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "linear-gradient(135deg, rgba(0,242,254,0.2), rgba(0,0,0,0.5))", border: "1px solid var(--text-accent)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", color: "#fff" }}>
                  {user.name.charAt(0)}
                </div>
              )}
              <button className="btn btn-secondary" onClick={handleLogout} style={{ marginTop: "8px", width: "100%", justifyContent: "center", padding: "10px", borderColor: "rgba(239, 68, 68, 0.2)", background: "rgba(239, 68, 68, 0.05)", color: "#ef4444", borderRadius: "12px", transition: "all 0.2s" }} onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.4)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(239, 68, 68, 0.05)"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.2)"; }}>
                {isSidebarCollapsed ? "🚪" : "Log Out"}
              </button>
            </div>
          </aside>

          <main className="dashboard-main" style={{ flex: 1, padding: "40px", overflowY: "auto", position: "relative", zIndex: 10, height: "100vh" }}>
            {selectedProject ? (
               <div className="fade-in" style={{ maxWidth: "1200px", margin: "0 auto" }}>
                 <button className="btn btn-secondary" onClick={() => setSelectedProject(null)} style={{ marginBottom: "20px" }}>← Back to Dashboard</button>
                 <div className="glass-panel" style={{ padding: "40px" }}>
                   <h2>{selectedProject.name}</h2>
                   <p>Phase: {selectedProject.phase}</p>
                   {/* Full project view placeholder */}
                 </div>
               </div>
            ) : (
               <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
                 {user.role === "client" && <ClientDashboard user={user} projects={projects} onSelectProject={setSelectedProject} />}
                 {(user.role === "team" || user.role === "employee") && <EmployeeDashboard user={user} projects={projects} onSelectProject={setSelectedProject} />}
                 {user.role === "admin" && <AdminDashboard user={user} />}
               </div>
            )}
          </main>
        </div>
      )}
    </>
  );
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
