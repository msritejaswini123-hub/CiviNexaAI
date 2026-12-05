import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCheck,
  Clock,
  FileWarning,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { NotificationCategory, NotificationItem } from '../types';

const FILTER_TABS: Array<{ id: 'all' | NotificationCategory; label: string }> = [
  { id: 'all', label: 'All Alerts' },
  { id: 'application_status', label: 'Application Status' },
  { id: 'missing_document', label: 'Missing Documents' },
  { id: 'document_expiry', label: 'Document Expiry' },
  { id: 'correction_required', label: 'Corrections' },
  { id: 'appointment_reminder', label: 'Appointments' },
  { id: 'grievance_update', label: 'Grievances' },
];

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  application_status: 'Application Status',
  missing_document: 'Missing Document Alert',
  document_expiry: 'Document Expiry Reminder',
  correction_required: 'Correction Required',
  appointment_reminder: 'Appointment Reminder',
  grievance_update: 'Grievance Update',
  system: 'System Notice',
};

export function NotificationsCenterPage() {
  const { token, navigate, refreshUser } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | NotificationCategory>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const qs = activeFilter !== 'all' ? `?category=${activeFilter}` : '';
      const res = await apiRequest<{ notifications: NotificationItem[] }>(`/notifications${qs}`, {
        token,
      });
      setNotifications(res.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [token, activeFilter]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleToggleRead = async (id: string) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ notification: NotificationItem }>(`/notifications/${id}/read`, {
        method: 'POST',
        token,
      });
      setNotifications((prev) => prev.map((n) => (n.id === id ? res.notification : n)));
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update notification status.');
    }
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    try {
      await apiRequest('/notifications/mark-all-read', { method: 'POST', token });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark all notifications as read.');
    }
  };

  const renderCategoryIcon = (cat: NotificationCategory) => {
    switch (cat) {
      case 'missing_document':
        return <FileWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />;
      case 'document_expiry':
        return <Clock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />;
      case 'correction_required':
        return <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />;
      case 'appointment_reminder':
        return <CalendarClock className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />;
      case 'grievance_update':
        return <ShieldAlert className="w-4 h-4 text-[#101C35] shrink-0 mt-0.5" />;
      default:
        return <Bell className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">
            Smart Notification Center · Proactive Alerts &amp; History
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Notifications &amp; Action Alerts
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Track application status changes, missing documents, upcoming document expiries, officer corrections, and desk reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleMarkAllRead()}
          disabled={unreadCount === 0}
          className="px-4 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <CheckCheck className="w-4 h-4" />
          <span>Mark All as Read ({unreadCount})</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeFilter === tab.id
                ? 'bg-[#101C35] text-white'
                : 'text-slate-600 hover:text-[#101C35]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Loading notification history...</div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#101C35]">No notifications in this category.</p>
            <p className="text-xs text-slate-500">
              Alerts appear automatically when documents near expiry, applications need corrections, or appointments are scheduled.
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                item.isRead ? 'bg-white' : 'bg-[#F4F7FA]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {renderCategoryIcon(item.category)}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0D8A7C]">
                      {CATEGORY_LABEL[item.category] || 'Alert'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.isRead ? 'Read' : 'Unread'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{formatDateTime(item.createdAt)}</span>
                  </div>
                  <div className="text-sm font-bold text-[#101C35]">{item.title}</div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.message}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                <button
                  type="button"
                  onClick={() => void handleToggleRead(item.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  {item.isRead ? 'Mark Unread' : 'Mark Read'}
                </button>
                {item.actionRoute && (
                  <button
                    type="button"
                    onClick={() => navigate(item.actionRoute!)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Take Action</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
