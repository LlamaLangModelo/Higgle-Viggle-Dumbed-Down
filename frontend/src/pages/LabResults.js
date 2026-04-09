import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { Upload, FileText, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const LabResults = () => {
  const { API, token } = useAuth();
  const [labs, setLabs] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchLabs();
  }, []);

  const fetchLabs = async () => {
    try {
      const response = await axios.get(`${API}/lab-results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLabs(response.data);
    } catch (error) {
      toast.error('Failed to load lab results');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      await axios.post(`${API}/lab-results`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Lab report uploaded and analyzed');
      fetchLabs();
    } catch (error) {
      toast.error('Failed to upload lab report');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6 sm:p-8" data-testid="lab-results-page">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="lab-results-title">Lab Results</h1>

        {/* Upload Section */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-8" data-testid="upload-section">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-[#00D4AA]/10 flex items-center justify-center mx-auto mb-4">
              <Upload className="text-[#00D4AA]" size={24} />
            </div>
            <h2 className="text-xl font-medium text-white mb-2 font-['Outfit']">Upload Lab Report</h2>
            <p className="text-gray-400 mb-6">Upload PDF or image of your lab results for automatic parsing</p>
            
            <label htmlFor="lab-file-input" className="cursor-pointer">
              <input
                id="lab-file-input"
                type="file"
                accept=".pdf,image/*"
                onChange={handleFileUpload}
                className="hidden"
                data-testid="lab-file-input"
              />
              <Button
                as="span"
                disabled={uploading}
                data-testid="upload-lab-report-button"
                className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
              >
                {uploading ? 'Uploading...' : 'Choose File'}
              </Button>
            </label>
          </div>
        </div>

        {/* Lab Results List */}
        <div className="space-y-4" data-testid="lab-results-list">
          {labs.length === 0 ? (
            <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-12 text-center">
              <FileText className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No lab results uploaded yet</p>
            </div>
          ) : (
            labs.map((lab) => (
              <div key={lab.id} className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid={`lab-result-${lab.id}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-medium text-white font-['Outfit']">Lab Report</h3>
                    <p className="text-sm text-gray-400">
                      {new Date(lab.upload_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                  <TrendingUp className="text-[#00D4AA]" size={20} />
                </div>

                {lab.parsed_biomarkers && Object.keys(lab.parsed_biomarkers).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4" data-testid="biomarkers-grid">
                    {Object.entries(lab.parsed_biomarkers).map(([key, value]) => (
                      <div key={key} className="p-3 bg-[#0A0F1E] rounded border border-[#1F2C47]">
                        <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                          {key.replace(/_/g, ' ')}
                        </div>
                        <div className="text-lg font-semibold text-white">{value}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">Processing biomarker data...</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LabResults;