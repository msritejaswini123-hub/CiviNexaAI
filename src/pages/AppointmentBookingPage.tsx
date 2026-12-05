import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CalendarClock, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { AppointmentRecord, GovernmentService } from '../types';

export function AppointmentBookingPage() {
  const { user, token, navigate, demoSignIn, refreshUser } = useAuth();
  const [departments, setDepartments] = useState<string[]>([]);
  const [services, setServices] = useState<GovernmentService[]>([]);
  const [department, setDepartment] = useState('District Revenue & Civic Certificates Unit (Sample)');
  const [serviceId, setServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState('2026-12-10');
  const [slots, setSlots] = useState<Array<{ timeSlot: string; available: boolean }>>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [purpose, setPurpose] = useState('Document verification and Citizen Passport desk review.');

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('2026-12-11');
  const [rescheduleSlots, setRescheduleSlots] = useState<Array<{ timeSlot: string; available: boolean }>>([]);
  const [rescheduleSlotChoice, setRescheduleSlotChoice] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadSlots = useCallback(async (dept: string, date: string) => {
    try {
      const qs = new URLSearchParams({ department: dept, date });
      const res = await apiRequest<{
        departments: string[];
        slots: Array<{ timeSlot: string; available: boolean }>;
      }>(`/appointments/slots?${qs.toString()}`);
      setDepartments(res.departments);
      setSlots(res.slots);
      const firstOpen = res.slots.find((s) => s.available);
      setSelectedSlot(firstOpen ? firstOpen.timeSlot : '');
    } catch {
      setSlots([]);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    if (!token) {
      setAppointments([]);
      return;
    }
    try {
      const res = await apiRequest<{ appointments: AppointmentRecord[] }>('/appointments', { token });
      setAppointments(res.appointments);
    } catch {
      setAppointments([]);
    }
  }, [token]);

  useEffect(() => {
    void loadSlots(department, selectedDate);
  }, [department, selectedDate, loadSlots]);

  useEffect(() => {
    void loadAppointments();
    apiRequest<{ services: GovernmentService[] }>('/services')
      .then((res) => setServices(res.services))
      .catch(() => null);
  }, [loadAppointments]);

  const openRescheduleFor = async (apt: AppointmentRecord) => {
    setRescheduleId(apt.id);
    setRescheduleDate(apt.appointmentDate);
    const qs = new URLSearchParams({ department: apt.department, date: apt.appointmentDate });
    const res = await apiRequest<{ slots: Array<{ timeSlot: string; available: boolean }> }>(
      `/appointments/slots?${qs.toString()}`,
    );
    setRescheduleSlots(res.slots);
    const open = res.slots.find((s) => s.available);
    setRescheduleSlotChoice(open ? open.timeSlot : '');
  };

  const refreshRescheduleSlots = async (dept: string, date: string) => {
    setRescheduleDate(date);
    const qs = new URLSearchParams({ department: dept, date });
    const res = await apiRequest<{ slots: Array<{ timeSlot: string; available: boolean }> }>(
      `/appointments/slots?${qs.toString()}`,
    );
    setRescheduleSlots(res.slots);
    const open = res.slots.find((s) => s.available);
    setRescheduleSlotChoice(open ? open.timeSlot : '');
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('/citizen/login');
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ appointment: AppointmentRecord }>('/appointments', {
        method: 'POST',
        token,
        body: {
          department,
          serviceId: serviceId || undefined,
          appointmentDate: selectedDate,
          timeSlot: selectedSlot,
          purpose,
        },
      });
      setNotice(
        `Booking Confirmed (${res.appointment.bookingCode}): ${res.appointment.department} on ${res.appointment.appointmentDate} at ${res.appointment.timeSlot}.`,
      );
      await Promise.all([loadAppointments(), loadSlots(department, selectedDate), refreshUser()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book slot.');
    } finally {
      setBusy(false);
    }
  };

  const handleRescheduleSave = async (apt: AppointmentRecord) => {
    if (!token || !rescheduleSlotChoice) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ appointment: AppointmentRecord }>(`/appointments/${apt.id}/reschedule`, {
        method: 'PATCH',
        token,
        body: { appointmentDate: rescheduleDate, timeSlot: rescheduleSlotChoice },
      });
      setRescheduleId(null);
      setNotice(`Rescheduled ${res.appointment.bookingCode} to ${res.appointment.appointmentDate} (${res.appointment.timeSlot}).`);
      await Promise.all([loadAppointments(), loadSlots(department, selectedDate), refreshUser()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reschedule appointment.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (apt: AppointmentRecord) => {
    if (!token) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/appointments/${apt.id}/cancel`, { method: 'POST', token });
      setNotice(`Cancelled ${apt.bookingCode} and released the slot.`);
      await Promise.all([loadAppointments(), loadSlots(department, selectedDate)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusy(false);
    }
  };

  const upcomingReminders = appointments.filter((a) => a.status !== 'cancelled');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <CalendarClock className="w-4 h-4" />
            <span>Smart Appointment Booking · Sample Civic Verification Desks</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Schedule &amp; Manage Desk Appointments
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
            Select a sample government department, view live available demo slots, receive automated reminders, and reschedule or cancel bookings anytime.
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={() => void demoSignIn('ravi')}
            className="px-4 py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer whitespace-nowrap shrink-0"
          >
            Sign In as Ravi (Demo)
          </button>
        )}
      </div>

      {/* Upcoming Appointment Reminders Strip */}
      {upcomingReminders.length > 0 && (
        <div className="bg-[#101C35] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[#E6B85C] shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm">Upcoming Appointment Reminder ({upcomingReminders[0].bookingCode})</div>
              <p className="text-slate-200">
                {upcomingReminders[0].department} ·{' '}
                <span className="font-mono font-semibold text-[#12B8A6]">
                  {upcomingReminders[0].appointmentDate} ({upcomingReminders[0].timeSlot})
                </span>
              </p>
              <p className="text-slate-300">{upcomingReminders[0].reminderMessage}</p>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-[#0D8A7C] font-medium">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Booking Form & Slot Picker */}
        <form
          onSubmit={handleBook}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
            Book a Demo Verification Slot
          </h2>

          <div>
            <label htmlFor="apt-dept" className="block text-xs font-semibold text-slate-700 mb-1">
              Select Sample Department
            </label>
            <select
              id="apt-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {(departments.length > 0 ? departments : [department]).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="apt-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Appointment Date
              </label>
              <input
                id="apt-date"
                type="date"
                required
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="apt-service" className="block text-xs font-semibold text-slate-700 mb-1">
                Related Service (Optional)
              </label>
              <select
                id="apt-service"
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">General Civic Desk</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Available Demo Time Slots ({selectedDate})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {slots.map((slot) => (
                <button
                  key={slot.timeSlot}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => setSelectedSlot(slot.timeSlot)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-mono font-semibold text-left flex items-center justify-between transition-colors ${
                    !slot.available
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through'
                      : selectedSlot === slot.timeSlot
                        ? 'bg-[#101C35] text-white border-[#101C35] cursor-pointer'
                        : 'bg-white text-[#101C35] border-slate-300 hover:border-[#12B8A6] cursor-pointer'
                  }`}
                >
                  <span>{slot.timeSlot}</span>
                  <span className="font-sans text-[11px]">
                    {slot.available ? (selectedSlot === slot.timeSlot ? 'Selected' : 'Open') : 'Booked'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="apt-purpose" className="block text-xs font-semibold text-slate-700 mb-1">
              Visit Purpose
            </label>
            <input
              id="apt-purpose"
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !selectedSlot}
            className="w-full py-2.5 px-4 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{busy ? 'Confirming Slot...' : 'Confirm Demo Appointment'}</span>
          </button>
        </form>

        {/* Bookings List with Reschedule & Cancel */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
            Scheduled Appointments ({appointments.length})
          </h2>

          {!user ? (
            <p className="text-xs text-slate-500 py-6">
              Sign in as a citizen or officer to view bookings, reschedule times, or cancel confirmed demo slots.
            </p>
          ) : appointments.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">No demo appointments scheduled yet.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {appointments.map((apt) => (
                <div key={apt.id} className="py-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#101C35]">{apt.bookingCode}</span>
                    <span
                      className={`font-semibold capitalize ${
                        apt.status === 'cancelled'
                          ? 'text-red-600'
                          : apt.status === 'rescheduled'
                            ? 'text-amber-700'
                            : 'text-[#0D8A7C]'
                      }`}
                    >
                      {apt.status}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-[#101C35]">{apt.department}</div>
                  {apt.serviceName && <div className="text-xs text-[#0D8A7C]">{apt.serviceName}</div>}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-mono">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0D8A7C]" />
                      {apt.appointmentDate} · {apt.timeSlot}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{apt.purpose}</p>

                  {apt.status !== 'cancelled' && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void openRescheduleFor(apt)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleCancel(apt)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Booking</span>
                      </button>
                    </div>
                  )}

                  {rescheduleId === apt.id && (
                    <div className="mt-2 p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
                      <div className="text-xs font-bold text-[#101C35]">Choose New Date &amp; Open Slot</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => void refreshRescheduleSlots(apt.department, e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <select
                          value={rescheduleSlotChoice}
                          onChange={(e) => setRescheduleSlotChoice(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono"
                        >
                          {rescheduleSlots
                            .filter((s) => s.available)
                            .map((s) => (
                              <option key={s.timeSlot} value={s.timeSlot}>
                                {s.timeSlot}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy || !rescheduleSlotChoice}
                          onClick={() => void handleRescheduleSave(apt)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm New Slot
                        </button>
                        <button
                          type="button"
                          onClick={() => setRescheduleId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
