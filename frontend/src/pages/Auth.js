import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('male');
  const [loading, setLoading] = useState(false);
  
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        toast.success('Logged in successfully');
        navigate('/dashboard');
      } else {
        await register({ email, password, name, dob, sex });
        toast.success('Account created successfully');
        navigate('/onboarding');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0F1E] p-4" data-testid="auth-page">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-semibold text-white mb-2 font-['Outfit']" data-testid="auth-title">
            MediLink
          </h1>
          <p className="text-gray-400">Let me explain you to yourself</p>
        </div>

        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-8" data-testid="auth-form-container">
          <div className="flex gap-2 mb-6">
            <Button
              type="button"
              onClick={() => setIsLogin(true)}
              data-testid="login-tab-button"
              className={`flex-1 ${
                isLogin
                  ? 'bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]'
                  : 'bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]'
              }`}
            >
              Login
            </Button>
            <Button
              type="button"
              onClick={() => setIsLogin(false)}
              data-testid="register-tab-button"
              className={`flex-1 ${
                !isLogin
                  ? 'bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]'
                  : 'bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]'
              }`}
            >
              Register
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <Label htmlFor="name" className="text-gray-300">Name</Label>
                  <Input
                    id="name"
                    data-testid="name-input"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={!isLogin}
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="dob" className="text-gray-300">Date of Birth</Label>
                  <Input
                    id="dob"
                    data-testid="dob-input"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    required={!isLogin}
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="sex" className="text-gray-300">Biological Sex</Label>
                  <select
                    id="sex"
                    data-testid="sex-select"
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    required={!isLogin}
                    className="w-full bg-[#0A0F1E] border border-[#1F2C47] text-white rounded-md px-3 py-2 mt-1"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </>
            )}
            
            <div>
              <Label htmlFor="email" className="text-gray-300">Email</Label>
              <Input
                id="email"
                data-testid="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="password" className="text-gray-300">Password</Label>
              <Input
                id="password"
                data-testid="password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
              />
            </div>

            <Button
              type="submit"
              data-testid="auth-submit-button"
              disabled={loading}
              className="w-full bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99] font-medium"
            >
              {loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-500 mt-6">
          Medical disclaimer: MediLink provides health intelligence for informational purposes only.
          It does not diagnose, treat, or replace clinical medical advice.
        </p>
      </div>
    </div>
  );
};

export default Auth;