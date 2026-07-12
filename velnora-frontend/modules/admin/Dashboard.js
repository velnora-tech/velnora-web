window.AppComponents.AdminDashboard = ({ user }) => {
  const { useState, useEffect } = React;
  const [leaves, setLeaves] = useState([]);

  useEffect(() => {
    loadLeaves();
  }, []);

  const loadLeaves = async () => {
    try {
      const lvs = await window.apiFetch("/hr/admin/leaves");
      setLeaves(lvs || []);
    } catch (e) { console.error(e); }
  };

  const updateLeaveStatus = async (id, status) => {
    try {
      await window.apiFetch(`/hr/admin/leaves/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      loadLeaves();
    } catch (e) { alert("Failed to update status"); }
  };

  return (
    <div className="fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <div>
          <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>System Administration</h1>
          <p style={{ color: "var(--text-secondary)" }}>Manage users, roles, and global settings.</p>
        </div>
      </div>
      
      <div className="glass-panel" style={{ padding: "24px", marginBottom: "30px" }}>
        <h3 style={{ fontSize: "18px", marginBottom: "16px" }}>Leave Approvals (HR)</h3>
        {leaves.length === 0 && <p style={{ color: "var(--text-secondary)" }}>No pending leave requests.</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {leaves.map(l => (
            <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "rgba(255,255,255,0.05)", borderRadius: "8px" }}>
              <div>
                <strong style={{ display: "block" }}>User ID: {l.user_id} - {l.leave_type}</strong>
                <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{l.start_date} to {l.end_date} | Reason: {l.reason}</span>
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <span style={{ color: l.status === 'pending' ? 'orange' : l.status === 'approved' ? '#10b981' : 'red', marginRight: "10px" }}>{l.status}</span>
                {l.status === 'pending' && (
                  <>
                    <button className="btn btn-primary" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => updateLeaveStatus(l.id, 'approved')}>Approve</button>
                    <button className="btn btn-secondary" style={{ padding: "6px 12px", fontSize: "12px", color: "red", borderColor: "red" }} onClick={() => updateLeaveStatus(l.id, 'rejected')}>Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "40px", textAlign: "center" }}>
        <h3 style={{ fontSize: "20px", marginBottom: "12px" }}>User Management</h3>
        <p style={{ color: "var(--text-secondary)" }}>Admin tools are being initialized...</p>
      </div>
    </div>
  );
};
