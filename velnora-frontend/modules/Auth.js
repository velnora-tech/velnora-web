window.AppComponents.Auth = ({ authMode, setAuthMode, setPage, onLoginSuccess }) => {
  const { useState } = React;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("client");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (authMode === "login") {
        const data = await window.apiFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        localStorage.setItem("velnora_token", data.token);
        onLoginSuccess();
      } else {
        await window.apiFetch("/auth/signup", {
          method: "POST",
          body: JSON.stringify({ email, password, name, role }),
        });
        alert("Account created! Please log in.");
        setAuthMode("login");
      }
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div className="auth-wrapper fade-in" style={{ flexDirection: "column", gap: "20px" }}>
      <button className="btn btn-secondary" onClick={() => setPage("landing")} style={{ alignSelf: "center", padding: "8px 16px", fontSize: "12px" }}>
        ← Back to Homepage
      </button>
      <div className="auth-card glass-panel">
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1 style={{ background: "var(--primary-gradient)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontSize: "32px", marginBottom: "10px" }}>Velnora</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Agency Management Portal</p>
        </div>

        <form onSubmit={handleSubmit}>
          {authMode === "signup" && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" type="text" value={name} onChange={e => setName(e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {authMode === "signup" && (
            <div className="form-group">
              <label className="form-label">Account Role</label>
              <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
                <option value="client">Client Member</option>
                <option value="employee">Agency Employee</option>
                <option value="admin">System Admin</option>
              </select>
            </div>
          )}
          <button className="btn btn-primary" type="submit" style={{ width: "100%", marginTop: "10px", padding: "12px" }}>
            {authMode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>
        <div style={{ textAlign: "center", marginTop: "24px", fontSize: "14px" }}>
          <span style={{ color: "var(--text-secondary)" }}>
            {authMode === "login" ? "Don't have an account?" : "Already have an account?"}
          </span>{" "}
          <a href="#" style={{ color: "var(--text-accent)", textDecoration: "none", fontWeight: "500" }} onClick={(e) => { e.preventDefault(); setAuthMode(authMode === "login" ? "signup" : "login"); }}>
            {authMode === "login" ? "Create one" : "Sign in here"}
          </a>
        </div>
      </div>
    </div>
  );
};
