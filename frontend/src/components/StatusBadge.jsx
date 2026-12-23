const statusClass = { Submitted: 'submitted', Pending: 'pending', 'In Progress': 'progress', Resolved: 'resolved', Rejected: 'rejected' };
export default function StatusBadge({ status }) { return <span className={`status-badge ${statusClass[status] || 'pending'}`}><i />{status}</span>; }
