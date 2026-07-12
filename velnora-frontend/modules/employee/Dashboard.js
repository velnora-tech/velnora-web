window.AppComponents.EmployeeDashboard = ({ user, projects, onSelectProject }) => {
  const { useState, useEffect } = React;
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  
  useEffect(() => {
    loadHRData();
  }, []);

  const loadHRData = async () => {
    try {
      const att = await window.apiFetch("/hr/attendance");
      setAttendance(att || []);
      const lvs = await window.apiFetch("/hr/leaves");
      setLeaves(lvs || []);
    } catch (e) { console.error("HR data load failed", e); }
  };

  const handleCheckIn = async () => {
    try {
      await window.apiFetch("/hr/attendance/checkin", { method: "POST" });
      loadHRData();
    } catch(e) { alert("Check-in failed"); }
  };

  const handleCheckOut = async () => {
    try {
      await window.apiFetch("/hr/attendance/checkout", { method: "POST" });
      loadHRData();
    } catch(e) { alert("Check-out failed"); }
  };

  const handleLeaveRequest = async (e) => {
    e.preventDefault();
    const data = {
      start_date: e.target.start_date.value,
      end_date: e.target.end_date.value,
      leave_type: e.target.leave_type.value,
      reason: e.target.reason.value
    };
    try {
      await window.apiFetch("/hr/leaves", { method: "POST", body: JSON.stringify(data) });
      e.target.reset();
      loadHRData();
      alert("Leave requested successfully.");
    } catch (err) { alert("Failed to request leave."); }
  };

  return (
    <div className="fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <div>
          <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Employee Workspace</h1>
          <p style={{ color: "var(--text-secondary)" }}>Manage client campaigns and internal workflows.</p>
        </div>
      </div>
      
      {/* SmartHR Modules (Attendance & Leaves) */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "30px" }}>
        {/* Attendance */}
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "18px", marginBottom: "16px" }}>Time & Attendance</h3>
          <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
            <button className="btn btn-primary" onClick={handleCheckIn}>Check In</button>
            <button className="btn btn-secondary" onClick={handleCheckOut}>Check Out</button>
          </div>
          <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
            Recent Logs:
            {attendance.slice(0, 3).map(a => (
              <div key={a.id} style={{ marginTop: "8px", padding: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "8px" }}>
                <div>{new Date(a.check_in).toLocaleString()} - {a.check_out ? new Date(a.check_out).toLocaleString() : 'Active'}</div>
                <div style={{ color: "var(--text-accent)" }}>Status: {a.status}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Leaves */}
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "18px", marginBottom: "16px" }}>Leave Center</h3>
          <form onSubmit={handleLeaveRequest} style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
            <div style={{ display: "flex", gap: "10px" }}>
              <input type="date" name="start_date" className="form-input" required />
              <input type="date" name="end_date" className="form-input" required />
            </div>
            <select name="leave_type" className="form-input" required>
              <option value="Annual">Annual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Casual">Casual Leave</option>
            </select>
            <input type="text" name="reason" placeholder="Reason" className="form-input" required />
            <button type="submit" className="btn btn-primary">Request Leave</button>
          </form>
          <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
            Recent Requests:
            {leaves.slice(0, 3).map(l => (
              <div key={l.id} style={{ marginTop: "8px", padding: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "8px", display: "flex", justifyContent: "space-between" }}>
                <span>{l.leave_type}: {l.start_date} to {l.end_date}</span>
                <span style={{ color: l.status === 'pending' ? 'orange' : l.status === 'approved' ? '#10b981' : 'red' }}>{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "24px", marginBottom: "20px" }}>Your Campaigns</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
        {projects.map(p => (
          <div key={p.id} className="glass-panel" style={{ padding: "24px", cursor: "pointer" }} onClick={() => onSelectProject(p)}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "18px" }}>{p.name}</h3>
              <span style={{ fontSize: "12px", background: "rgba(130,92,255,0.2)", color: "#825cff", padding: "4px 8px", borderRadius: "12px" }}>{p.status}</span>
            </div>
            <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "12px" }}>Phase: {p.phase}</p>
            <div style={{ height: "4px", background: "rgba(255,255,255,0.1)", borderRadius: "2px", overflow: "hidden" }}>
               <div style={{ height: "100%", background: "var(--primary-gradient)", width: p.phase === 'discovery' ? '25%' : p.phase === 'execution' ? '50%' : p.phase === 'review' ? '75%' : '100%' }}></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
