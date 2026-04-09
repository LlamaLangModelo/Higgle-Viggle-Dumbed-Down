import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { LogOut, Wifi, WifiOff, Database } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const Profile = () => {
  const { user, token, logout, API } = useAuth();
  const navigate = useNavigate();
  const [connections, setConnections] = useState([]);
  const [providers, setProviders] = useState([]);
  const [seedingData, setSeedingData] = useState(false);
  const [connecting, setConnecting] = useState(null);

  useEffect(() => {
    fetchProviders();
    fetchConnections();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await axios.get(`${API}/wearable/providers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProviders(response.data.providers || []);
    } catch (error) {
      console.error('Failed to fetch providers');
    }
  };

  const fetchConnections = async () => {
    try {
      const response = await axios.get(`${API}/wearable/connections`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConnections(response.data.connections || []);
    } catch (error) {
      console.error('Failed to fetch connections');
    }
  };

  const connectProvider = async (providerId) => {
    setConnecting(providerId);
    try {
      const response = await axios.post(
        `${API}/wearable/connect/${providerId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.status === 'connected') {
        toast.success(response.data.message);
        fetchConnections();
      } else if (response.data.status === 'redirect') {
        toast.info('Redirecting to authorization...');
        // In production: window.location.href = response.data.auth_url;
        toast.info('Google Fit OAuth requires Google Cloud credentials setup');
      } else if (response.data.status === 'requires_setup') {
        toast.info(response.data.message);
      }
    } catch (error) {
      toast.error('Failed to connect provider');
    } finally {
      setConnecting(null);
    }
  };

  const disconnectProvider = async (providerId) => {
    try {
      await axios.post(
        `${API}/wearable/disconnect/${providerId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Provider disconnected');
      fetchConnections();
    } catch (error) {
      toast.error('Failed to disconnect provider');
    }
  };

  const seedDemoData = async () => {
    setSeedingData(true);
    try {
      const response = await axios.post(
        `${API}/seed-data`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Demo data seeded: ${response.data.wearable_records} wearable records, ${response.data.food_logs} food logs, ${response.data.lab_results} lab results`);
    } catch (error) {
      toast.error('Failed to seed demo data');
    } finally {
      setSeedingData(false);
    }
  };

  const isConnected = (providerId) => {
    return connections.some(c => c.provider === providerId && c.status === 'connected');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="p-6 sm:p-8" data-testid="profile-page">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="profile-title">Profile</h1>

        {/* User Info */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="user-info-section">
          <h2 className="text-lg font-medium text-white mb-4 font-['Outfit']">Account Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-400">Name</div>
              <div className="text-base text-white">{user?.name || 'Not set'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-400">Email</div>
              <div className="text-base text-white">{user?.email || 'Not set'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-400">Date of Birth</div>
              <div className="text-base text-white">{user?.dob || 'Not set'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-400">Biological Sex</div>
              <div className="text-base text-white capitalize">{user?.sex || 'Not set'}</div>
            </div>
          </div>
        </div>

        {/* Family History */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="family-history-section">
          <h2 className="text-lg font-medium text-white mb-4 font-['Outfit']">Family History</h2>
          {user?.family_history && Object.keys(user.family_history).length > 0 ? (
            <div className="space-y-2">
              {Object.entries(user.family_history).map(([key, value]) => (
                <div key={key} className="flex justify-between items-center p-3 bg-[#0A0F1E] rounded border border-[#1F2C47]">
                  <span className="text-gray-300 capitalize">{key.replace(/_/g, ' ')}</span>
                  <span className="text-white">{String(value)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">No family history recorded</p>
          )}
        </div>

        {/* Wearable Connections */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="wearable-section">
          <h2 className="text-lg font-medium text-white mb-4 font-['Outfit']">Data Sources</h2>
          <p className="text-gray-400 mb-4">Connect real wearable devices or use demo data for testing</p>

          <div className="space-y-3">
            {providers.map((provider) => {
              const connected = isConnected(provider.id);
              return (
                <div
                  key={provider.id}
                  className="flex items-center justify-between p-4 bg-[#0A0F1E] rounded border border-[#1F2C47]"
                  data-testid={`provider-${provider.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${connected ? 'bg-[#00D4AA]/10' : 'bg-[#1F2C47]'}`}>
                      {provider.id === 'mock' ? (
                        <Database size={18} className={connected ? 'text-[#00D4AA]' : 'text-gray-400'} />
                      ) : connected ? (
                        <Wifi size={18} className="text-[#00D4AA]" />
                      ) : (
                        <WifiOff size={18} className="text-gray-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-white font-medium">{provider.name}</div>
                      <div className="text-sm text-gray-400">{provider.description}</div>
                      {provider.status === 'coming_soon' && (
                        <span className="text-xs text-[#F59E0B]">Coming Soon</span>
                      )}
                    </div>
                  </div>

                  {provider.status !== 'coming_soon' && (
                    connected ? (
                      <Button
                        size="sm"
                        onClick={() => disconnectProvider(provider.id)}
                        data-testid={`disconnect-${provider.id}`}
                        className="bg-[#EF4444]/10 text-[#EF4444] hover:bg-[#EF4444]/20"
                      >
                        Disconnect
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => connectProvider(provider.id)}
                        disabled={connecting === provider.id}
                        data-testid={`connect-${provider.id}`}
                        className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
                      >
                        {connecting === provider.id ? 'Connecting...' : 'Connect'}
                      </Button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Seed Demo Data */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="seed-data-section">
          <h2 className="text-lg font-medium text-white mb-2 font-['Outfit']">Demo Data</h2>
          <p className="text-gray-400 mb-4">Seed 90 days of realistic wearable data, 14 days of food logs, and 3 lab reports</p>
          <Button
            onClick={seedDemoData}
            disabled={seedingData}
            data-testid="seed-demo-data-button"
            className="w-full bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]"
          >
            <Database className="mr-2" size={16} />
            {seedingData ? 'Seeding Data...' : 'Seed All Demo Data'}
          </Button>
        </div>

        {/* Logout */}
        <Button
          onClick={handleLogout}
          data-testid="logout-button"
          className="w-full bg-[#EF4444] text-white hover:bg-[#DC2626]"
        >
          <LogOut className="mr-2" size={16} />
          Logout
        </Button>

        {/* Disclaimer */}
        <div className="text-center text-xs text-gray-500 pt-4 border-t border-[#1F2C47]">
          Medical disclaimer: MediLink provides health intelligence for informational purposes only.
          It does not diagnose, treat, or replace clinical medical advice. Always consult a qualified physician.
        </div>
      </div>
    </div>
  );
};

export default Profile;
