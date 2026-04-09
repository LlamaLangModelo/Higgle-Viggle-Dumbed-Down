import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { ArrowUp, ArrowDown, Minus, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const Dashboard = () => {
  const { API, token } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" data-testid="loading-dashboard">
        <div className="text-gray-400">Loading your health intelligence...</div>
      </div>
    );
  }

  const getDeviationIcon = (deviation) => {
    if (deviation > 5) return <ArrowUp className="text-[#00D4AA]" size={16} />;
    if (deviation < -5) return <ArrowDown className="text-[#F59E0B]" size={16} />;
    return <Minus className="text-gray-400" size={16} />;
  };

  return (
    <div className="p-6 sm:p-8" data-testid="dashboard-page">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white mb-2 font-['Outfit']" data-testid="dashboard-title">
            Today
          </h1>
          <p className="text-gray-400">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Body State Card */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="body-state-card">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-[#00D4AA]/10 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="text-[#00D4AA]" size={20} />
            </div>
            <div className="flex-1">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4AA] mb-3">Body State</h2>
              <p className="text-base text-gray-300 leading-relaxed" data-testid="body-state-narrative">
                {dashboardData?.body_state_narrative || 'Your health data is being analyzed. Check back soon for personalized insights.'}
              </p>
            </div>
          </div>
        </div>

        {/* Metric Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* HRV Tile */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="hrv-metric-tile">
            <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">HRV</div>
            <div className="flex items-baseline gap-2 mb-1">
              <div className="text-2xl font-semibold text-white">
                {dashboardData?.hrv_vs_baseline?.current || 0}<span className="text-sm text-gray-400 ml-1">ms</span>
              </div>
              {getDeviationIcon(dashboardData?.hrv_vs_baseline?.deviation_pct || 0)}
            </div>
            <div className="text-sm text-gray-400">
              {Math.abs(dashboardData?.hrv_vs_baseline?.deviation_pct || 0).toFixed(1)}% {(dashboardData?.hrv_vs_baseline?.deviation_pct || 0) >= 0 ? 'above' : 'below'} baseline
            </div>
          </div>

          {/* Sleep Quality Tile */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="sleep-metric-tile">
            <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Sleep Quality</div>
            <div className="flex items-baseline gap-2 mb-1">
              <div className="text-2xl font-semibold text-white">
                {Math.round((dashboardData?.sleep_quality?.last_night_min || 0) / 60)}<span className="text-sm text-gray-400 ml-1">hrs</span>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              Deep: {Math.round((dashboardData?.sleep_quality?.deep_sleep_min || 0) / 60)}h | REM: {Math.round((dashboardData?.sleep_quality?.rem_sleep_min || 0) / 60)}h
            </div>
          </div>

          {/* Recovery Score Tile */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="recovery-metric-tile">
            <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Recovery Score</div>
            <div className="flex items-baseline gap-2 mb-1">
              <div className="text-2xl font-semibold text-white">
                {Math.round(dashboardData?.recovery_score || 0)}<span className="text-sm text-gray-400 ml-1">/100</span>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              {(dashboardData?.recovery_score || 0) >= 70 ? 'Ready for training' : (dashboardData?.recovery_score || 0) >= 50 ? 'Light activity' : 'Prioritize rest'}
            </div>
          </div>

          {/* Days Since Lab Tile */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="lab-days-metric-tile">
            <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Last Lab Upload</div>
            <div className="flex items-baseline gap-2 mb-1">
              <div className="text-2xl font-semibold text-white">
                {dashboardData?.days_since_last_lab ?? '--'}<span className="text-sm text-gray-400 ml-1">days</span>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              {dashboardData?.days_since_last_lab === null ? 'No labs uploaded' : dashboardData?.days_since_last_lab > 180 ? 'Upload recommended' : 'Up to date'}
            </div>
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="additional-metrics-section">
          <h3 className="text-lg font-medium text-white mb-4 font-['Outfit']">Today's Metrics</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Steps</div>
              <div className="text-xl font-semibold text-white">{dashboardData?.metric_tiles?.steps?.toLocaleString() || 0}</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Resting HR</div>
              <div className="text-xl font-semibold text-white">{dashboardData?.metric_tiles?.resting_hr || '--'} <span className="text-sm text-gray-400">bpm</span></div>
            </div>
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">SpO2</div>
              <div className="text-xl font-semibold text-white">{dashboardData?.metric_tiles?.spo2 || '--'}<span className="text-sm text-gray-400">%</span></div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-3">
          <Button
            onClick={() => window.location.href = '/food-log'}
            data-testid="log-meal-button"
            className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
          >
            Log a Meal
          </Button>
          <Button
            onClick={() => window.location.href = '/lab-results'}
            data-testid="upload-lab-button"
            className="bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]"
          >
            Upload Lab Report
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;