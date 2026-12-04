import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';

export async function dashboardAnalytics(req, res, next) {
  try {
    const scope = req.user.role === 'student' ? { reporter: req.user._id } : req.user.role === 'faculty' ? { assignedTo: req.user._id } : {};
    const complaints = await Complaint.find(scope).select('status category createdAt resolvedAt title complaintId location priority updatedAt reporter department assignedTo').populate('reporter', 'name').populate('department', 'name').sort({ updatedAt: -1 });
    const summary = { total: complaints.length, pending: 0, inProgress: 0, resolved: 0, rejected: 0, avgResolutionHours: null };
    const resolutionHours = [];
    for (const complaint of complaints) {
      if (['Submitted', 'Under Review', 'Assigned'].includes(complaint.status)) summary.pending += 1;
      if (complaint.status === 'In Progress') summary.inProgress += 1;
      if (complaint.status === 'Resolved') {
        summary.resolved += 1;
        if (complaint.resolvedAt) resolutionHours.push((complaint.resolvedAt - complaint.createdAt) / 3600000);
      }
      if (complaint.status === 'Rejected') summary.rejected += 1;
    }
    if (resolutionHours.length) summary.avgResolutionHours = Math.round(resolutionHours.reduce((sum, value) => sum + value, 0) / resolutionHours.length);

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return { year: date.getFullYear(), monthIndex: date.getMonth(), month: date.toLocaleDateString('en', { month: 'short' }), count: 0 };
    });
    for (const complaint of complaints) {
      const created = new Date(complaint.createdAt);
      const month = months.find((entry) => entry.year === created.getFullYear() && entry.monthIndex === created.getMonth());
      if (month) month.count += 1;
    }

    const categoryCounts = new Map();
    const priorityCounts = new Map([['Low', 0], ['Medium', 0], ['High', 0], ['Urgent', 0]]);
    const departmentCounts = new Map();
    for (const complaint of complaints) {
      categoryCounts.set(complaint.category, (categoryCounts.get(complaint.category) || 0) + 1);
      priorityCounts.set(complaint.priority, (priorityCounts.get(complaint.priority) || 0) + 1);
      if (complaint.department && !['Resolved', 'Rejected'].includes(complaint.status)) {
        departmentCounts.set(complaint.department.name, (departmentCounts.get(complaint.department.name) || 0) + 1);
      }
    }
    const categories = [...categoryCounts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    const departments = req.user.role === 'admin'
      ? [...departmentCounts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5)
      : (await Department.find({ active: true }).select('name').limit(5)).map((item) => ({ name: item.name, count: departmentCounts.get(item.name) || 0 }));
    res.json({
      summary, monthly: months.map(({ month, count }) => ({ month, count })),
      categories,
      priorities: [...priorityCounts].map(([name, count]) => ({ name, count })),
      departments,
      recentComplaints: complaints.slice(0, 5),
    });
  } catch (error) { next(error); }
}
