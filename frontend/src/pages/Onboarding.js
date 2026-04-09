import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { ChevronRight } from 'lucide-react';

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const [familyHistory, setFamilyHistory] = useState({
    mother_diabetes: false,
    father_diabetes: false,
    mother_cvd: false,
    father_cvd: false,
    cancer_history: '',
    autoimmune_history: '',
    neuro_history: ''
  });
  
  const { updateProfile } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    try {
      await updateProfile({ family_history: familyHistory });
      toast.success('Profile setup complete!');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to save profile');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0F1E] p-6" data-testid="onboarding-page">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-semibold text-white mb-2 font-['Outfit']" data-testid="onboarding-title">
            Welcome to MediLink
          </h1>
          <p className="text-gray-400">Let's set up your health profile. MediLink needs at least 4 weeks of data before patterns emerge.</p>
        </div>

        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-8" data-testid="onboarding-form">
          <div className="mb-6">
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i <= step ? 'bg-[#00D4AA]' : 'bg-[#1F2C47]'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-6" data-testid="family-history-step-1">
              <h2 className="text-2xl font-semibold text-white mb-4">Family History - Parents</h2>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="mother_diabetes"
                    data-testid="mother-diabetes-checkbox"
                    checked={familyHistory.mother_diabetes}
                    onCheckedChange={(checked) =>
                      setFamilyHistory({ ...familyHistory, mother_diabetes: checked })
                    }
                  />
                  <Label htmlFor="mother_diabetes" className="text-gray-300 cursor-pointer">
                    Mother - Type 2 Diabetes
                  </Label>
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id="father_diabetes"
                    data-testid="father-diabetes-checkbox"
                    checked={familyHistory.father_diabetes}
                    onCheckedChange={(checked) =>
                      setFamilyHistory({ ...familyHistory, father_diabetes: checked })
                    }
                  />
                  <Label htmlFor="father_diabetes" className="text-gray-300 cursor-pointer">
                    Father - Type 2 Diabetes
                  </Label>
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id="mother_cvd"
                    data-testid="mother-cvd-checkbox"
                    checked={familyHistory.mother_cvd}
                    onCheckedChange={(checked) =>
                      setFamilyHistory({ ...familyHistory, mother_cvd: checked })
                    }
                  />
                  <Label htmlFor="mother_cvd" className="text-gray-300 cursor-pointer">
                    Mother - Cardiovascular Disease
                  </Label>
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id="father_cvd"
                    data-testid="father-cvd-checkbox"
                    checked={familyHistory.father_cvd}
                    onCheckedChange={(checked) =>
                      setFamilyHistory({ ...familyHistory, father_cvd: checked })
                    }
                  />
                  <Label htmlFor="father_cvd" className="text-gray-300 cursor-pointer">
                    Father - Cardiovascular Disease
                  </Label>
                </div>
              </div>

              <Button
                onClick={() => setStep(2)}
                data-testid="next-button-step-1"
                className="w-full bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99] mt-6"
              >
                Continue <ChevronRight className="ml-2" size={20} />
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6" data-testid="family-history-step-2">
              <h2 className="text-2xl font-semibold text-white mb-4">Extended Family History</h2>
              
              <div>
                <Label htmlFor="cancer_history" className="text-gray-300">
                  Cancer History (type, relative, age at diagnosis)
                </Label>
                <Input
                  id="cancer_history"
                  data-testid="cancer-history-input"
                  value={familyHistory.cancer_history}
                  onChange={(e) =>
                    setFamilyHistory({ ...familyHistory, cancer_history: e.target.value })
                  }
                  placeholder="e.g., Colorectal cancer, maternal grandmother, age 58"
                  className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="autoimmune_history" className="text-gray-300">
                  Autoimmune/Thyroid Conditions
                </Label>
                <Input
                  id="autoimmune_history"
                  data-testid="autoimmune-history-input"
                  value={familyHistory.autoimmune_history}
                  onChange={(e) =>
                    setFamilyHistory({ ...familyHistory, autoimmune_history: e.target.value })
                  }
                  placeholder="e.g., Hashimoto's thyroiditis, mother"
                  className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                />
              </div>

              <div>
                <Label htmlFor="neuro_history" className="text-gray-300">
                  Neurodegenerative Diseases (Alzheimer's, Parkinson's)
                </Label>
                <Input
                  id="neuro_history"
                  data-testid="neuro-history-input"
                  value={familyHistory.neuro_history}
                  onChange={(e) =>
                    setFamilyHistory({ ...familyHistory, neuro_history: e.target.value })
                  }
                  placeholder="e.g., Alzheimer's, paternal grandfather, age 72"
                  className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                />
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => setStep(1)}
                  data-testid="back-button-step-2"
                  className="flex-1 bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]"
                >
                  Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  data-testid="next-button-step-2"
                  className="flex-1 bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
                >
                  Continue <ChevronRight className="ml-2" size={20} />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6" data-testid="wearable-connect-step">
              <h2 className="text-2xl font-semibold text-white mb-4">Connect Wearable (Optional)</h2>
              
              <p className="text-gray-400 mb-4">
                Connect your wearable device to sync health data automatically. You can also add this later from your profile.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  data-testid="connect-google-fit-button"
                  className="bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C] h-20"
                  onClick={() => toast.info('Google Fit integration coming soon')}
                >
                  <div className="text-center">
                    <div className="font-medium">Google Fit</div>
                    <div className="text-xs text-gray-500 mt-1">Android / Web</div>
                  </div>
                </Button>

                <Button
                  data-testid="connect-apple-health-button"
                  className="bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C] h-20"
                  onClick={() => toast.info('Apple Health integration coming soon')}
                >
                  <div className="text-center">
                    <div className="font-medium">Apple Health</div>
                    <div className="text-xs text-gray-500 mt-1">iOS</div>
                  </div>
                </Button>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => setStep(2)}
                  data-testid="back-button-step-3"
                  className="flex-1 bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  data-testid="finish-onboarding-button"
                  className="flex-1 bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
                >
                  Complete Setup
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Onboarding;