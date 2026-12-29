function formatDateBR(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = String(isoDate).split('-');
  if (!y || !m || !d) return String(isoDate);
  return `${d}/${m}/${y}`;
}

function alertLevelLabel(count) {
  const n = Number(count || 0);
  if (n >= 3) return 'Crítico';
  if (n >= 1) return 'Atenção';
  return 'Regular';
}

function serializeNotificationRow(n) {
  return {
    id: Number(n.id),
    incident_date: n.incident_date || n.notification_date || '',
    incident_date_br: formatDateBR(n.incident_date || n.notification_date),
    notification_date: n.notification_date || '',
    notification_date_br: formatDateBR(n.notification_date),
    technician_id: Number(n.technician_id),
    technician_name: String(n.technician_name || ''),
    technician_role: String(n.technician_role || 'Técnico'),
    alert_sequence: Number(n.alert_sequence || 0),
    technician_total_alerts: Number(n.technician_total_alerts || 0),
    severity: n.severity === 'grave' ? 'grave' : 'moderado',
    severity_label: n.severity === 'grave' ? 'Grave' : 'Moderado',
    service_order_id: String(n.service_order_id || ''),
    description: String(n.description || ''),
    created_by_name: String(n.created_by_name || ''),
    created_by_email: String(n.created_by_email || ''),
    created_at: String(n.created_at || ''),
  };
}

function serializeTechnicianSummaryRow(t) {
  const count = Number(t.notification_count || 0);
  return {
    id: Number(t.id),
    name: String(t.name || ''),
    role: String(t.role || 'Técnico'),
    active: Boolean(t.active),
    status_label: t.active ? 'Ativo' : 'Inativo',
    notification_count: count,
    alert_level: alertLevelLabel(count),
    last_notification_date: t.last_notification_date || '',
    last_notification_date_br: t.last_notification_date ? formatDateBR(t.last_notification_date) : '—',
  };
}

function createGoogleSheetsSync({ webhookUrl, webhookSecret, timeoutMs = 8000 } = {}) {
  const resolvedUrl = String(
    webhookUrl !== undefined ? webhookUrl : process.env.GOOGLE_SHEETS_WEBHOOK_URL || ''
  ).trim();
  const resolvedSecret = String(
    webhookSecret !== undefined ? webhookSecret : process.env.GOOGLE_SHEETS_WEBHOOK_SECRET || ''
  ).trim();

  const status = {
    configured: Boolean(resolvedUrl),
    last_sync_at: null,
    last_action: null,
    last_error: null,
  };

  async function postPayload(action, data = {}) {
    if (!resolvedUrl) {
      return { configured: false, synced: false };
    }

    const payload = {
      action,
      secret: resolvedSecret || undefined,
      sent_at: new Date().toISOString(),
      ...data,
    };

    try {
      const res = await fetch(resolvedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const text = await res.text().catch(() => '');
      let parsed = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = null;
      }

      if (!res.ok || (parsed && parsed.ok === false)) {
        const msg =
          (parsed && parsed.error) ||
          `Google Sheets retornou HTTP ${res.status}.`;
        status.last_error = msg;
        return { configured: true, synced: false, error: msg };
      }

      status.last_sync_at = new Date().toISOString();
      status.last_action = action;
      status.last_error = null;
      return { configured: true, synced: true, response: parsed };
    } catch (err) {
      const msg = err && err.message ? err.message : 'Falha ao conectar com a planilha no Google Drive.';
      status.last_error = msg;
      return { configured: true, synced: false, error: msg };
    }
  }

  async function syncUpsertNotification(notification, technicians = []) {
    if (!resolvedUrl || !notification) {
      return { configured: Boolean(resolvedUrl), synced: false };
    }
    return postPayload('upsert_notification', {
      notification: serializeNotificationRow(notification),
      technicians: technicians.map(serializeTechnicianSummaryRow),
    });
  }

  async function syncFullSnapshot(notifications = [], technicians = []) {
    if (!resolvedUrl) {
      return { configured: false, synced: false };
    }
    return postPayload('full_sync', {
      notifications: notifications.map(serializeNotificationRow),
      technicians: technicians.map(serializeTechnicianSummaryRow),
    });
  }

  async function syncTechniciansSummary(technicians = []) {
    if (!resolvedUrl) {
      return { configured: false, synced: false };
    }
    return postPayload('sync_technicians', {
      technicians: technicians.map(serializeTechnicianSummaryRow),
    });
  }

  function getStatus() {
    return {
      configured: status.configured,
      last_sync_at: status.last_sync_at,
      last_action: status.last_action,
      last_error: status.last_error,
    };
  }

  return {
    isConfigured: () => status.configured,
    getStatus,
    syncUpsertNotification,
    syncFullSnapshot,
    syncTechniciansSummary,
  };
}

module.exports = {
  createGoogleSheetsSync,
  serializeNotificationRow,
  serializeTechnicianSummaryRow,
};
