import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import axios from 'axios';
import { Search, Plus } from 'lucide-react';
import { toast } from 'sonner';

const FoodLog = () => {
  const { API, token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [newLog, setNewLog] = useState({
    meal_description: '',
    meal_type: 'breakfast',
    calories: '',
    protein_g: '',
    carbs_g: '',
    fat_g: '',
    fiber_g: ''
  });

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API}/food-logs?days=7`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLogs(response.data);
    } catch (error) {
      toast.error('Failed to load food logs');
    }
  };

  const searchFood = async () => {
    if (!searchQuery) return;
    
    try {
      const response = await axios.get(`${API}/food-logs/search?query=${encodeURIComponent(searchQuery)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSearchResults(response.data.results || []);
    } catch (error) {
      toast.error('Food search failed');
    }
  };

  const logFood = async (foodData) => {
    try {
      await axios.post(`${API}/food-logs`, foodData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Food logged successfully');
      fetchLogs();
      setShowManualEntry(false);
      setSearchQuery('');
      setSearchResults([]);
      setNewLog({
        meal_description: '',
        meal_type: 'breakfast',
        calories: '',
        protein_g: '',
        carbs_g: '',
        fat_g: '',
        fiber_g: ''
      });
    } catch (error) {
      toast.error('Failed to log food');
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    logFood({
      ...newLog,
      calories: parseFloat(newLog.calories) || 0,
      protein_g: parseFloat(newLog.protein_g) || 0,
      carbs_g: parseFloat(newLog.carbs_g) || 0,
      fat_g: parseFloat(newLog.fat_g) || 0,
      fiber_g: parseFloat(newLog.fiber_g) || 0
    });
  };

  const totals = logs.reduce((acc, log) => ({
    calories: acc.calories + (log.calories || 0),
    protein: acc.protein + (log.protein_g || 0),
    carbs: acc.carbs + (log.carbs_g || 0),
    fat: acc.fat + (log.fat_g || 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  return (
    <div className="p-6 sm:p-8" data-testid="food-log-page">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-4xl font-semibold text-white font-['Outfit']" data-testid="food-log-title">Food Log</h1>

        {/* Search/Add Food */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="add-food-section">
          <div className="flex gap-3 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchFood()}
                placeholder="Search food database..."
                data-testid="food-search-input"
                className="pl-10 bg-[#0A0F1E] border-[#1F2C47] text-white"
              />
            </div>
            <Button onClick={searchFood} data-testid="search-food-button" className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]">
              Search
            </Button>
            <Button onClick={() => setShowManualEntry(!showManualEntry)} data-testid="manual-entry-button" className="bg-[#1F2C47] text-gray-300 hover:bg-[#2A3A5C]">
              <Plus size={20} />
            </Button>
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-2 mb-4" data-testid="search-results">
              {searchResults.map((food, idx) => (
                <div key={idx} className="flex justify-between items-center p-3 bg-[#0A0F1E] rounded border border-[#1F2C47]">
                  <div>
                    <div className="text-white font-medium">{food.name}</div>
                    <div className="text-sm text-gray-400">
                      {food.calories}cal | P: {food.protein_g}g | C: {food.carbs_g}g | F: {food.fat_g}g
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => logFood({ ...food, meal_description: food.name })}
                    data-testid={`log-food-${idx}`}
                    className="bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]"
                  >
                    Log
                  </Button>
                </div>
              ))}
            </div>
          )}

          {showManualEntry && (
            <form onSubmit={handleManualSubmit} className="space-y-4 pt-4 border-t border-[#1F2C47]" data-testid="manual-entry-form">
              <div>
                <Label className="text-gray-300">Meal Description</Label>
                <Input
                  value={newLog.meal_description}
                  onChange={(e) => setNewLog({ ...newLog, meal_description: e.target.value })}
                  required
                  data-testid="meal-description-input"
                  className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-300">Meal Type</Label>
                  <select
                    value={newLog.meal_type}
                    onChange={(e) => setNewLog({ ...newLog, meal_type: e.target.value })}
                    data-testid="meal-type-select"
                    className="w-full bg-[#0A0F1E] border border-[#1F2C47] text-white rounded-md px-3 py-2 mt-1"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                </div>
                <div>
                  <Label className="text-gray-300">Calories</Label>
                  <Input
                    type="number"
                    value={newLog.calories}
                    onChange={(e) => setNewLog({ ...newLog, calories: e.target.value })}
                    data-testid="calories-input"
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <Label className="text-gray-300">Protein (g)</Label>
                  <Input
                    type="number"
                    value={newLog.protein_g}
                    onChange={(e) => setNewLog({ ...newLog, protein_g: e.target.value })}
                    data-testid="protein-input"
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-gray-300">Carbs (g)</Label>
                  <Input
                    type="number"
                    value={newLog.carbs_g}
                    onChange={(e) => setNewLog({ ...newLog, carbs_g: e.target.value })}
                    data-testid="carbs-input"
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-gray-300">Fat (g)</Label>
                  <Input
                    type="number"
                    value={newLog.fat_g}
                    onChange={(e) => setNewLog({ ...newLog, fat_g: e.target.value })}
                    data-testid="fat-input"
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-gray-300">Fiber (g)</Label>
                  <Input
                    type="number"
                    value={newLog.fiber_g}
                    onChange={(e) => setNewLog({ ...newLog, fiber_g: e.target.value })}
                    data-testid="fiber-input"
                    className="bg-[#0A0F1E] border-[#1F2C47] text-white mt-1"
                  />
                </div>
              </div>
              <Button type="submit" data-testid="submit-manual-log" className="w-full bg-[#00D4AA] text-[#0A0F1E] hover:bg-[#00BF99]">
                Log Meal
              </Button>
            </form>
          )}
        </div>

        {/* Daily Totals */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="daily-totals">
          <h2 className="text-lg font-medium text-white mb-4 font-['Outfit']">Today's Totals</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Calories</div>
              <div className="text-2xl font-semibold text-white">{Math.round(totals.calories)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Protein</div>
              <div className="text-2xl font-semibold text-white">{Math.round(totals.protein)}g</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Carbs</div>
              <div className="text-2xl font-semibold text-white">{Math.round(totals.carbs)}g</div>
            </div>
            <div>
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Fat</div>
              <div className="text-2xl font-semibold text-white">{Math.round(totals.fat)}g</div>
            </div>
          </div>
        </div>

        {/* Recent Logs */}
        <div className="bg-[#131C31] border border-[#1F2C47] rounded-lg p-6" data-testid="recent-logs">
          <h2 className="text-lg font-medium text-white mb-4 font-['Outfit']">Recent Logs</h2>
          <div className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No food logs yet. Start tracking your meals!</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-4 bg-[#0A0F1E] rounded border border-[#1F2C47]">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="text-white font-medium">{log.meal_description}</div>
                      <div className="text-sm text-gray-400 capitalize">{log.meal_type}</div>
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-sm text-gray-400">
                    {log.calories}cal | P: {log.protein_g}g | C: {log.carbs_g}g | F: {log.fat_g}g
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodLog;