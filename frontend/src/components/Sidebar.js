import { Link, useLocation } from 'react-router-dom';
import { Home, Utensils, Activity, FileText, Shield, Sparkles, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/food-log', icon: Utensils, label: 'Food Log' },
    { path: '/body-data', icon: Activity, label: 'Body Data' },
    { path: '/lab-results', icon: FileText, label: 'Lab Results' },
    { path: '/risk-intelligence', icon: Shield, label: 'Risk Intelligence' },
    { path: '/ai-summary', icon: Sparkles, label: 'AI Summary' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="w-64 bg-[#131C31] border-r border-[#1F2C47] h-screen fixed left-0 top-0 flex flex-col" data-testid="sidebar">
      <div className="p-6 border-b border-[#1F2C47]">
        <h1 className="text-2xl font-semibold text-white font-['Outfit']" data-testid="app-title">MediLink</h1>
        <p className="text-sm text-gray-400 mt-1">Biological Intelligence</p>
      </div>

      <nav className="flex-1 p-4 space-y-1" data-testid="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
              className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                isActive
                  ? 'bg-[#00D4AA] text-[#0A0F1E]'
                  : 'text-gray-300 hover:bg-[#1A2642]'
              }`}
            >
              <Icon size={20} />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="p-4 border-t border-[#1F2C47]" data-testid="user-info">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#00D4AA] flex items-center justify-center text-[#0A0F1E] font-semibold">
              {user.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;