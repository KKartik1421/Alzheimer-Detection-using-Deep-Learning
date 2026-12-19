// ============================================================================
// DASHBOARD ROUTER: shows the doctor, patient, developer or user dashboard depending
// on who is logged in; sends visitors who aren't logged in to /login.
// ============================================================================

function DashboardPage() {
  const [role, setRole] = useState(undefined);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (!d.role) window.location.replace('/login');
        else setRole(d.role);
      })
      .catch(() => setRole(null));
  }, []);

  if (role === undefined) return <DashboardFrame><div className="text-white/50 animate-pulse">Loading…</div></DashboardFrame>;
  if (role === 'doctor') return <DoctorDashboard />;
  if (role === 'patient') return <PatientDashboard />;
  if (role === 'developer') return <DeveloperDashboard />;
  if (role === 'researcher') return <ResearcherDashboard />;
  return <DashboardFrame><Alert>Could not reach the server. Is app.py running?</Alert></DashboardFrame>;
}

renderSitePage(DashboardPage);
