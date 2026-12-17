export const STATUSES = ['Open', 'Investigating', 'Fixed', 'Verified'];
export const SEVERITIES = ['low', 'medium', 'high'];

// "Open" means not yet fixed; "fixed" includes verified bugs
export function getStats(bugs) {
  const fixed = bugs.filter((bug) => bug.status === 'Fixed' || bug.status === 'Verified');

  // Fix time runs from when the bug was reported to when it was marked Fixed
  const times = fixed
    .filter((bug) => bug.fixedAt)
    .map((bug) => new Date(bug.fixedAt) - new Date(bug.createdAt));

  return {
    open: bugs.length - fixed.length,
    fixed: fixed.length,
    averageFixTime: times.length ? times.reduce((sum, t) => sum + t, 0) / times.length : null,
  };
}

export function formatDuration(ms) {
  if (ms === null) return '—';
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return 'under 1 min';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 60 * 24) return `${(minutes / 60).toFixed(1)} hours`;
  return `${(minutes / (60 * 24)).toFixed(1)} days`;
}

export const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');
