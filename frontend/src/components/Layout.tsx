import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, FileSignature, FileText, Map, Sparkles, 
  BarChart3, Bell, Settings, LogOut, Search, Menu, X, Check, AlertTriangle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const activeTab = location.pathname;

  // Navigation Links
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'Partners Directory', path: '/partners', icon: Users, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'Rate Agreements', path: '/agreements', icon: FileSignature, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'Contract Hub', path: '/contracts', icon: FileText, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'Service Regions', path: '/regions', icon: Map, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'AI Decision Hub', path: '/ai-hub', icon: Sparkles, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'Analytics Board', path: '/analytics', icon: BarChart3, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Viewer'] },
    { name: 'Alerts & Notifications', path: '/notifications', icon: Bell, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
    { name: 'System Settings', path: '/settings', icon: Settings, roles: ['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'] },
  ];

  // Load notifications
  const loadNotifications = async () => {
    try {
      const res = await api.notifications.list();
      setNotifications(res);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
      // Poll notifications every 45s
      const timer = setInterval(loadNotifications, 45000);
      return () => clearInterval(timer);
    }
  }, [user]);

  // Global Search logic
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        try {
          const res = await api.globalSearch(searchQuery);
          setSearchResults(res);
          setShowSearchDropdown(true);
        } catch (err) {
          console.error(err);
        }
      } else {
        setSearchResults([]);
        setShowSearchDropdown(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchResultClick = (url: string) => {
    navigate(url);
    setSearchQuery('');
    setShowSearchDropdown(false);
  };

  const handleMarkAsRead = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.notifications.read(id);
      loadNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.readAll();
      loadNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-silver-100 flex flex-col md:flex-row">
      
      {/* MOBILE HEADER */}
      <div className="md:hidden bg-aviation-950 text-white p-4 flex items-center justify-between shadow-premium">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-accent-gradient flex items-center justify-center font-bold text-lg text-white">C</div>
          <span className="font-bold text-xl tracking-tight">CargoLink <span className="text-aviation-400">Pro</span></span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 focus:outline-none">
          {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* SIDEBAR SIDE BAR CONTAINER */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-aviation-950 text-silver-300 transform transition-transform duration-300 ease-in-out flex flex-col justify-between shadow-premium
        md:static md:translate-x-0 
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div>
          {/* Logo Branding */}
          <div className="p-6 flex items-center space-x-3 border-b border-aviation-900">
            <div className="w-10 h-10 rounded-xl bg-accent-gradient flex items-center justify-center font-extrabold text-2xl text-white shadow-md">C</div>
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-white leading-none">CargoLink</span>
              <span className="text-xs text-aviation-400 font-semibold tracking-wider uppercase mt-1">Enterprise SaaS</span>
            </div>
          </div>

          {/* User badge */}
          <div className="px-6 py-4 border-b border-aviation-900 bg-aviation-900/30">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-aviation-700 flex items-center justify-center font-bold text-white uppercase shadow-inner">
                {user?.name.substring(0, 2)}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-semibold text-white truncate">{user?.name}</span>
                <span className="text-xs text-aviation-400 font-medium truncate">{user?.role}</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems
              .filter(item => item.roles.includes(user?.role || ''))
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`
                      flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150
                      ${isActive 
                        ? 'bg-aviation-500 text-white shadow-premium' 
                        : 'text-silver-400 hover:bg-aviation-900 hover:text-white'}
                    `}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-silver-400 group-hover:text-white'}`} />
                    <span>{item.name}</span>
                    {item.name === 'Alerts & Notifications' && unreadCount > 0 && (
                      <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-aviation-900">
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* OVERLAY FOR MOBILE SIDEBAR */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-30 md:hidden animate-fade-in"
        />
      )}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col overflow-hidden max-w-full">
        
        {/* HEADER TOP BAR */}
        <header className="bg-white border-b border-silver-200 px-6 py-4 flex items-center justify-between shadow-premium z-10">
          
          {/* Page title and description */}
          <div className="hidden lg:flex flex-col">
            <h2 className="text-xl font-bold text-silver-900 leading-tight">
              {navItems.find(i => i.path === activeTab)?.name || 'System Panel'}
            </h2>
            <span className="text-xs text-silver-500">Air Cargo Partners & Agreement Matrix</span>
          </div>

          {/* SEARCH BAR (Unified search engine) */}
          <div ref={searchRef} className="relative w-full max-w-md mx-4 lg:mx-0">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-silver-400" />
            </div>
            <input
              type="text"
              placeholder="Search partner, code, agreement route, or status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowSearchDropdown(true)}
              className="w-full bg-silver-50 text-silver-900 text-sm pl-10 pr-4 py-2 rounded-xl border border-silver-200 focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all"
            />

            {/* SEARCH RESULTS DROPDOWN */}
            {showSearchDropdown && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-glass border border-silver-200 max-h-80 overflow-y-auto z-50">
                <div className="p-2 border-b border-silver-100 text-xs font-semibold text-silver-400 uppercase tracking-wider">Search Results</div>
                {searchResults.map((res, i) => (
                  <button
                    key={i}
                    onClick={() => handleSearchResultClick(res.url)}
                    className="w-full text-left px-4 py-3 hover:bg-silver-50 flex items-center justify-between border-b border-silver-100 last:border-0 transition-colors"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-silver-900">{res.title}</span>
                      <span className="text-xs text-silver-500 capitalize">{res.type} &bull; {res.description}</span>
                    </div>
                    <span className="text-xs font-mono bg-aviation-50 text-aviation-700 px-2 py-1 rounded-md uppercase font-semibold">
                      {res.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {showSearchDropdown && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-glass border border-silver-200 p-4 text-center text-sm text-silver-400 z-50">
                No matching results found for "{searchQuery}"
              </div>
            )}
          </div>

          {/* RIGHT ACTION ITEMS */}
          <div className="flex items-center space-x-4">
            
            {/* IN-APP NOTIFICATIONS BELL DROPDOWN */}
            <div ref={notifRef} className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-full hover:bg-silver-100 transition-colors focus:outline-none"
              >
                <Bell className="w-6 h-6 text-silver-600" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-3 h-3 bg-red-500 rounded-full border-2 border-white ring-2 ring-red-100 animate-pulse" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-glass border border-silver-200 overflow-hidden z-50 animate-scale-in">
                  <div className="p-4 border-b border-silver-100 bg-silver-50 flex items-center justify-between">
                    <span className="font-bold text-silver-900 text-sm">Notifications ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleMarkAllRead}
                        className="text-xs text-aviation-600 hover:text-aviation-800 font-bold hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-64 overflow-y-auto divide-y divide-silver-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-silver-400">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => { navigate('/notifications'); setShowNotifications(false); }}
                          className={`p-3 text-left block hover:bg-silver-50 transition-colors cursor-pointer ${!n.read ? 'bg-aviation-50/40' : ''}`}
                        >
                          <div className="flex items-start space-x-2">
                            {n.type === 'warning' ? (
                              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            ) : (
                              <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-bold ${!n.read ? 'text-silver-900 font-semibold' : 'text-silver-600'}`}>{n.title}</p>
                              <p className="text-[11px] text-silver-500 truncate mt-0.5">{n.message}</p>
                            </div>
                            {!n.read && (
                              <button 
                                onClick={(e) => handleMarkAsRead(n.id, e)}
                                className="w-5 h-5 rounded-full hover:bg-silver-200 flex items-center justify-center shrink-0 self-center"
                                title="Mark read"
                              >
                                <Check className="w-3.5 h-3.5 text-silver-400" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  
                  <div className="p-3 border-t border-silver-100 text-center bg-silver-50">
                    <Link 
                      to="/notifications" 
                      onClick={() => setShowNotifications(false)}
                      className="text-xs text-aviation-600 hover:text-aviation-800 font-bold hover:underline"
                    >
                      View all alerts
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar Quick View */}
            <div className="flex items-center space-x-2 pl-2 border-l border-silver-200">
              <div className="w-8 h-8 rounded-full bg-aviation-600 flex items-center justify-center text-xs font-bold text-white shadow-inner uppercase">
                {user?.name.substring(0, 2)}
              </div>
              <span className="hidden sm:inline-block text-xs font-semibold text-silver-700">{user?.name}</span>
            </div>

          </div>
        </header>

        {/* PAGE CONTENT CONTAINER */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

    </div>
  );
};
