import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import axios from 'axios';
import { toast } from 'sonner';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#131C31] border border-[#1F2C47] rounded p-3 text-sm">
      <div className="text-gray-400 mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  );
};

const TrendChart = ({ data, dataKey, name, color, baselineMean, unit = '' }) => {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
          <XAxis
            dataKey="date"
            tick={{ fill: '#6B7280', fontSize: 12 }}
            axisLine={{ stroke: '#1F2C47' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#6B7280', fontSize: 12 }}
            axisLine={{ stroke: '#1F2C47' }}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          {baselineMean > 0 && (
            <ReferenceLine
              y={baselineMean}
              stroke="#6B7280"
              strokeDasharray="4 4"
              label={{ value: `Baseline: ${baselineMean}${unit}`, fill: '#6B7280', fontSize: 11, position: 'right' }}
            />
          )}
          <Line
            type="monotone"
            dataKey={dataKey}
            name={name}
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

const BodyData = () => {
  const { API, token } = useAuth();
  const [wearableData, setWearableData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API}/wearable-data?days=90`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWearableData(response.data);
    } catch (error) {
      toast.error('Failed to load wearable data');
    } finally {
      setLoading(false);
    }
  };

  // Format data for charts (chronological order)
  const chartData = [...wearableData].reverse().map((d) => ({
    date: new Date(d.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    hrv: d.hrv_ms,
    resting_hr: d.resting_hr,
    vo2_max: d.vo2_max,
    sleep_total: d.sleep_total_min ? Math.round(d.sleep_total_min / 60 * 10) / 10 : null,
    sleep_deep: d.sleep_deep_min ? Math.round(d.sleep_deep_min / 60 * 10) / 10 : null,
    sleep_rem: d.sleep_rem_min ? Math.round(d.sleep_rem_min / 60 * 10) / 10 : null,
    steps: d.steps,
    spo2: d.spo2_pct,
    bp_systolic: d.bp_systolic,
    bp_diastolic: d.bp_diastolic,
    mood: d.mood_score
  }));

  // Calculate baselines
  const calcMean = (key) => {
    const vals = chartData.map(d => d[key]).filter(v => v != null && v > 0);
    return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : 0;
  };

  const hrvMean = calcMean('hrv');
  const hrMean = calcMean('resting_hr');
  const sleepMean = calcMean('sleep_total');
  const stepsMean = calcMean('steps');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-400">Loading body data...</div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8" data-testid="body-data-page">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="body-data-title">Body Data</h1>
        <p className="text-gray-400">90-day trends against your personal baselines</p>

        {wearableData.length === 0 ? (
          <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-12 text-center">
            <p className="text-gray-400 mb-2">No wearable data available</p>
            <p className="text-sm text-gray-500">Connect a wearable device or seed demo data from your profile</p>
          </div>
        ) : (
          <Tabs defaultValue="heart" className="w-full">
            <TabsList className="bg-[#131C31] border border-[#1F2C47]">
              <TabsTrigger value="heart" data-testid="heart-tab" className="data-[state=active]:bg-[#00D4AA] data-[state=active]:text-[#0A0F1E]">Heart</TabsTrigger>
              <TabsTrigger value="sleep" data-testid="sleep-tab" className="data-[state=active]:bg-[#00D4AA] data-[state=active]:text-[#0A0F1E]">Sleep</TabsTrigger>
              <TabsTrigger value="activity" data-testid="activity-tab" className="data-[state=active]:bg-[#00D4AA] data-[state=active]:text-[#0A0F1E]">Activity</TabsTrigger>
              <TabsTrigger value="metabolic" data-testid="metabolic-tab" className="data-[state=active]:bg-[#00D4AA] data-[state=active]:text-[#0A0F1E]">Metabolic</TabsTrigger>
            </TabsList>

            <TabsContent value="heart" className="mt-6 space-y-4">
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-white font-['Outfit']">Heart Rate Variability (HRV)</h3>
                  <span className="text-sm text-gray-400">Baseline: {hrvMean}ms</span>
                </div>
                <TrendChart data={chartData} dataKey="hrv" name="HRV (ms)" color="#00D4AA" baselineMean={hrvMean} unit="ms" />
              </div>
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-white font-['Outfit']">Resting Heart Rate</h3>
                  <span className="text-sm text-gray-400">Baseline: {hrMean}bpm</span>
                </div>
                <TrendChart data={chartData} dataKey="resting_hr" name="Resting HR (bpm)" color="#F59E0B" baselineMean={hrMean} unit="bpm" />
              </div>
            </TabsContent>

            <TabsContent value="sleep" className="mt-6 space-y-4">
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-white font-['Outfit']">Total Sleep</h3>
                  <span className="text-sm text-gray-400">Baseline: {sleepMean}h</span>
                </div>
                <TrendChart data={chartData} dataKey="sleep_total" name="Sleep (hours)" color="#00D4AA" baselineMean={sleepMean} unit="h" />
              </div>
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <h3 className="text-lg font-medium text-white mb-4 font-['Outfit']">Sleep Stages</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                      <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={{ stroke: '#1F2C47' }} tickLine={false} />
                      <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={{ stroke: '#1F2C47' }} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="sleep_deep" name="Deep (hours)" stroke="#00D4AA" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="sleep_rem" name="REM (hours)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="activity" className="mt-6 space-y-4">
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-white font-['Outfit']">Daily Steps</h3>
                  <span className="text-sm text-gray-400">Baseline: {stepsMean.toLocaleString()}</span>
                </div>
                <TrendChart data={chartData} dataKey="steps" name="Steps" color="#00D4AA" baselineMean={stepsMean} />
              </div>
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <h3 className="text-lg font-medium text-white mb-4 font-['Outfit']">Mood Score</h3>
                <TrendChart data={chartData} dataKey="mood" name="Mood (1-10)" color="#F59E0B" baselineMean={0} />
              </div>
            </TabsContent>

            <TabsContent value="metabolic" className="mt-6 space-y-4">
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <h3 className="text-lg font-medium text-white mb-4 font-['Outfit']">Blood Oxygen (SpO2)</h3>
                <TrendChart data={chartData} dataKey="spo2" name="SpO2 (%)" color="#00D4AA" baselineMean={0} unit="%" />
              </div>
              <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6">
                <h3 className="text-lg font-medium text-white mb-4 font-['Outfit']">Blood Pressure</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                      <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={{ stroke: '#1F2C47' }} tickLine={false} />
                      <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={{ stroke: '#1F2C47' }} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="bp_systolic" name="Systolic" stroke="#EF4444" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="bp_diastolic" name="Diastolic" stroke="#F59E0B" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default BodyData;
