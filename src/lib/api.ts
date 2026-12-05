export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    isFormData?: boolean;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (!options.isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`/api${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.isFormData
      ? (options.body as FormData)
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatStageLabel(stage: string): string {
  const map: Record<string, string> = {
    application_created: 'Application Created',
    documents_checked: 'Documents Checked',
    readiness_assessment: 'Readiness Assessment',
    submitted: 'Submitted Successfully',
    officer_review: 'Officer Review',
    correction_required: 'Correction Required',
    final_decision_approved: 'Decision Recorded: Approved (Demo)',
    final_decision_rejected: 'Decision Recorded: Rejected (Demo)',
  };
  return map[stage] || stage;
}
