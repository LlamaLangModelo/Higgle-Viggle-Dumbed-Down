import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const AISummary = () => {
  const { API, token } = useAuth();
  const [summaries, setSummaries] = useState([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchSummaries();
  }, []);

  const fetchSummaries = async () => {
    try {
      const response = await axios.get(`${API}/ai-summaries?limit=3`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSummaries(response.data);
    } catch (error) {
      toast.error('Failed to load AI summaries');
    }
  };

  const generateSummary = async () => {
    setGenerating(true);
    try {
      await axios.post(
        `${API}/ai-summaries`,
        { trigger_type: 'on_demand' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('AI summary generated');
      fetchSummaries();
    } catch (error) {
      toast.error('Failed to generate summary');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-6 sm:p-8" data-testid="ai-summary-page">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="ai-summary-title">
              AI Health Summaries
            </h1>
            <p className="text-gray-400 mt-2">AI-generated insights from your longitudinal health data</p>
          </div>
          <Button
            onClick={generateSummary}
            disabled={generating}
            data-testid="generate-summary-button"
            className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
          >
            <Sparkles className="mr-2" size={16} />
            {generating ? 'Generating...' : 'Explain My Body'}
          </Button>
        </div>

        {/* Summaries */}
        <div className="space-y-4" data-testid="summaries-list">
          {summaries.length === 0 ? (
            <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-12 text-center">
              <Sparkles className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 mb-4">No AI summaries generated yet</p>
              <Button
                onClick={generateSummary}
                disabled={generating}
                data-testid="first-generate-button"
                className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
              >
                Generate Your First Summary
              </Button>
            </div>
          ) : (
            summaries.map((summary, idx) => (
              <div
                key={summary.id}
                className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6"
                data-testid={`ai-summary-${idx}`}
              >
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-[#00D4AA]/10 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="text-[#00D4AA]" size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#00D4AA]">
                        {summary.trigger_type === 'on_demand' ? 'Comprehensive Analysis' : 'Daily Summary'}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {new Date(summary.generated_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-base text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {summary.summary_text}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AISummary;