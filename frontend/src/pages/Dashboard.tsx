import { LayoutDashboard, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear tokens/auth state here when implemented
    navigate("/auth/login");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header */}
        <header className="flex items-center justify-between p-6 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Dashboard</h1>
              <p className="text-xs text-slate-400">Welcome back to your workspace</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 rounded-xl transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </header>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Account Status", value: "Active", subtext: "Verified user" },
            { label: "Assignments", value: "12", subtext: "3 pending review" },
            { label: "System Health", value: "Optimal", subtext: "All services running" }
          ].map((stat, idx) => (
            <div key={idx} className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{stat.label}</span>
              <p className="text-2xl font-bold text-white mt-2">{stat.value}</p>
              <p className="text-xs text-indigo-400 mt-1">{stat.subtext}</p>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}