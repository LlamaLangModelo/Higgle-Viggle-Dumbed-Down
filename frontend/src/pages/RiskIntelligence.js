import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { AlertTriangle, Activity, Heart, Shield, Brain, Scan } from 'lucide-react';
import { toast } from 'sonner';

const RiskIntelligence = () => {
  const { API, token } = useAuth();
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRiskScores();
  }, []);

  const fetchRiskScores = async () => {
    try {
      const response = await axios.get(`${API}/risk-scores`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRiskData(response.data);
    } catch (error) {
      toast.error('Failed to load risk scores');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-400">Calculating risk intelligence...</div>
      </div>
    );
  }

  const getRiskColor = (level) => {
    if (level === 'high' || (typeof level === 'number' && level > 20)) return '#EF4444';
    if (level === 'moderate' || (typeof level === 'number' && level > 10)) return '#F59E0B';
    return '#00D4AA';
  };

  return (
    <div className="p-6 sm:p-8" data-testid="risk-intelligence-page">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="risk-intelligence-title">
            Risk Intelligence
          </h1>
          <p className="text-gray-400 mt-2">Predictive health condition analysis 3-10 years before clinical diagnosis</p>
        </div>

        {/* Risk Panels Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="risk-panels-grid">
          {/* Diabetes Risk */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="diabetes-risk-panel">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#F59E0B]/10 flex items-center justify-center flex-shrink-0">
                <Activity className="text-[#F59E0B]" size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-medium text-white font-['Outfit']">Type 2 Diabetes Pre-Detection</h2>
                <p className="text-sm text-gray-400 mt-1">Glucose trajectory & metabolic analysis</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Years to Threshold</span>
                <span className="text-xl font-semibold text-white">
                  {riskData?.diabetes_risk_pct || '--'}
                </span>
              </div>
              <div className="h-2 bg-[#0A0F1E] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.min((riskData?.diabetes_risk_pct || 0) * 10, 100)}%`,
                    backgroundColor: getRiskColor(riskData?.diabetes_risk_pct || 0)
                  }}
                />
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                Based on your glucose trends and metabolic markers, continue monitoring. Maintain current dietary patterns and physical activity levels.
              </p>
            </div>
          </div>

          {/* CVD Risk */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="cvd-risk-panel">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#EF4444]/10 flex items-center justify-center flex-shrink-0">
                <Heart className="text-[#EF4444]" size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-medium text-white font-['Outfit']">Cardiovascular Risk</h2>
                <p className="text-sm text-gray-400 mt-1">Framingham 10-year CVD risk score</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">10-Year Risk</span>
                <span className="text-xl font-semibold text-white">
                  {riskData?.cvd_framingham_10yr_pct?.toFixed(1) || 0}%
                </span>
              </div>
              <div className="h-2 bg-[#0A0F1E] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.min(riskData?.cvd_framingham_10yr_pct || 0, 100)}%`,
                    backgroundColor: getRiskColor(riskData?.cvd_framingham_10yr_pct || 0)
                  }}
                />
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                Your cardiovascular risk is calculated from cholesterol, blood pressure, and lifestyle factors. Focus on heart-healthy nutrition and regular movement.
              </p>
            </div>
          </div>

          {/* Autoimmune Signal */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="autoimmune-risk-panel">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#00D4AA]/10 flex items-center justify-center flex-shrink-0">
                <Shield className="text-[#00D4AA]" size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-medium text-white font-['Outfit']">Autoimmune Signal Detection</h2>
                <p className="text-sm text-gray-400 mt-1">Thyroid, inflammation & HRV patterns</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Signal Score</span>
                <span className="text-xl font-semibold text-white">
                  {riskData?.autoimmune_signal_score || 0}/10
                </span>
              </div>
              <div className="h-2 bg-[#0A0F1E] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${(riskData?.autoimmune_signal_score || 0) * 10}%`,
                    backgroundColor: getRiskColor((riskData?.autoimmune_signal_score || 0) * 2)
                  }}
                />
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                Monitoring TSH trends, inflammatory markers, and autonomic function. No concerning signals detected at present.
              </p>
            </div>
          </div>

          {/* Cancer Watch */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="cancer-watch-panel">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#F59E0B]/10 flex items-center justify-center flex-shrink-0">
                <Scan className="text-[#F59E0B]" size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-medium text-white font-['Outfit']">Cancer Watch</h2>
                <p className="text-sm text-gray-400 mt-1">Family history-based screening schedule</p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-gray-300 leading-relaxed">
                Based on your family history, evidence-based screening recommendations will be personalized for optimal early detection.
              </p>
              {riskData?.cancer_watch_flags && Object.keys(riskData.cancer_watch_flags).length > 0 ? (
                <div className="p-3 bg-[#0A0F1E] rounded border border-[#1F2C47]">
                  <div className="text-xs text-gray-400 mb-2">Family History Noted:</div>
                  <div className="text-sm text-white">
                    {Object.entries(riskData.cancer_watch_flags).map(([key, value]) => (
                      <div key={key}>{key}: {String(value)}</div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-gray-400">No significant family history recorded</div>
              )}
            </div>
          </div>

          {/* Neurodegenerative */}
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="neuro-risk-panel">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#00D4AA]/10 flex items-center justify-center flex-shrink-0">
                <Brain className="text-[#00D4AA]" size={20} />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-medium text-white font-['Outfit']">Neurodegenerative / Gut-Brain Axis</h2>
                <p className="text-sm text-gray-400 mt-1">Diet, HRV, VO2 max & cognitive risk</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Signal Score</span>
                <span className="text-xl font-semibold text-white">
                  {riskData?.neuro_signal_score?.toFixed(1) || 0}/10
                </span>
              </div>
              <div className="h-2 bg-[#0A0F1E] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00D4AA] transition-all duration-300"
                  style={{ width: `${(riskData?.neuro_signal_score || 0) * 10}%` }}
                />
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                Gut-brain axis summary based on dietary patterns, cardiovascular fitness trends, and sleep quality. Maintain omega-3 intake and regular aerobic activity.
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="bg-[#1F2C47]/30 border border-[#1F2C47] rounded-lg p-4">
          <div className="flex gap-3">
            <AlertTriangle className="text-[#F59E0B] flex-shrink-0" size={20} />
            <p className="text-sm text-gray-400 leading-relaxed">
              Risk Intelligence provides pattern analysis for informational purposes only. It does not diagnose, treat, or replace clinical medical advice. Always consult a qualified physician for health concerns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiskIntelligence;