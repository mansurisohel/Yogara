import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import api from '../../services/api';
import YogaPoseCard from '../../components/media/YogaPoseCard';
import Spinner from '../../components/ui/Spinner';

export default function AdminPosesPage() {
  const [poses, setPoses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { fetchPoses(); }, []);

  const fetchPoses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/yoga/poses');
      setPoses(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      console.error('Failed to load poses:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = search
    ? poses.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sanskritName?.toLowerCase().includes(search.toLowerCase())
      )
    : poses;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="heading-display text-[1.75rem] text-body sm:text-3xl">Poses</h1>
        <span className="text-sm text-muted">{poses.length} poses</span>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
        <input
          type="text"
          placeholder="Search poses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-app surface-panel text-sm dark:text-dark-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(pose => (
            <YogaPoseCard key={pose._id} pose={pose} />
          ))}
        </div>
      )}
    </div>
  );
}
