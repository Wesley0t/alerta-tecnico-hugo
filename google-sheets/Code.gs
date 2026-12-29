/**
 * AlertaTécnico — Laser Internet (ISP)
 * Script de sincronização automática para Planilhas Google (Google Drive)
 *
 * Como instalar:
 * 1. Abra sua planilha no Google Drive (ou crie uma nova em sheets.new).
 * 2. Vá em: Extensões -> Apps Script.
 * 3. Apague o conteúdo padrão e cole TODO este código.
 * 4. (Opcional) Defina um segredo em WEBHOOK_SECRET abaixo (mesmo valor de GOOGLE_SHEETS_WEBHOOK_SECRET no .env/Vercel).
 * 5. Clique em: Implantar -> Nova implantação -> Tipo: App da Web.
 *    - Executar como: Eu (sua conta Google)
 *    - Quem pode acessar: Qualquer pessoa
 * 6. Copie a URL gerada (https://script.google.com/macros/s/.../exec) e cole em
 *    GOOGLE_SHEETS_WEBHOOK_URL no seu arquivo .env e nas Environment Variables da Vercel.
 */

var WEBHOOK_SECRET = ''; // Opcional: se preencher aqui, informe o mesmo valor em GOOGLE_SHEETS_WEBHOOK_SECRET

var SHEET_ALERTS = 'Alertas';
var SHEET_TECHS = 'Resumo por Técnico';

var ALERTS_HEADERS = [
  'ID',
  'Data do Ocorrido',
  'Data da Notificação',
  'Profissional',
  'Cargo',
  'Alerta Nº',
  'Total Acumulado',
  'ID da OS',
  'Descrição do Ocorrido',
  'Registrado Por',
  'E-mail Operador',
  'Criado Em',
];

var TECHS_HEADERS = [
  'ID',
  'Profissional',
  'Cargo',
  'Status',
  'Total de Alertas',
  'Nível',
  'Última Notificação',
];

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    formatHeaderRow(sheet, headers.length);
  }
  return sheet;
}

function formatHeaderRow(sheet, colCount) {
  var range = sheet.getRange(1, 1, 1, colCount);
  range.setBackground('#0F2942');
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  range.setVerticalAlignment('middle');
  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);
}

function notificationToRow(n) {
  return [
    Number(n.id || 0),
    n.incident_date_br || n.incident_date || '',
    n.notification_date_br || n.notification_date || '',
    n.technician_name || '',
    n.technician_role || 'Técnico',
    Number(n.alert_sequence || 0),
    Number(n.technician_total_alerts || 0),
    n.service_order_id || '',
    n.description || '',
    n.created_by_name || '',
    n.created_by_email || '',
    n.created_at || '',
  ];
}

function technicianToRow(t) {
  return [
    Number(t.id || 0),
    t.name || '',
    t.role || 'Técnico',
    t.status_label || (t.active ? 'Ativo' : 'Inativo'),
    Number(t.notification_count || 0),
    t.alert_level || 'Regular',
    t.last_notification_date_br || '—',
  ];
}

function writeTechniciansSummary(ss, technicians) {
  if (!Array.isArray(technicians)) return;
  var sheet = getOrCreateSheet(ss, SHEET_TECHS, TECHS_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, TECHS_HEADERS.length).clearContent();
  }
  if (technicians.length > 0) {
    var rows = technicians.map(technicianToRow);
    sheet.getRange(2, 1, rows.length, TECHS_HEADERS.length).setValues(rows);
  }
}

function upsertNotification(ss, n, technicians) {
  var sheet = getOrCreateSheet(ss, SHEET_ALERTS, ALERTS_HEADERS);
  var targetId = Number(n.id || 0);
  var rowValues = notificationToRow(n);

  var lastRow = sheet.getLastRow();
  var foundRowIndex = -1;

  if (lastRow > 1 && targetId > 0) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (Number(ids[i][0]) === targetId) {
        foundRowIndex = i + 2;
        break;
      }
    }
  }

  if (foundRowIndex > 0) {
    sheet.getRange(foundRowIndex, 1, 1, ALERTS_HEADERS.length).setValues([rowValues]);
  } else {
    // Insere no topo (linha 2) para manter os alertas mais recentes sempre primeiro
    sheet.insertRowAfter(1);
    sheet.getRange(2, 1, 1, ALERTS_HEADERS.length).setValues([rowValues]);
  }

  // Atualiza total acumulado das linhas existentes do mesmo profissional
  var updatedLastRow = sheet.getLastRow();
  if (updatedLastRow > 1 && n.technician_name && Number(n.technician_total_alerts || 0) > 0) {
    var dataRange = sheet.getRange(2, 1, updatedLastRow - 1, 7);
    var vals = dataRange.getValues();
    var changed = false;
    for (var r = 0; r < vals.length; r++) {
      if (String(vals[r][3]) === String(n.technician_name)) {
        if (Number(vals[r][6]) !== Number(n.technician_total_alerts)) {
          vals[r][6] = Number(n.technician_total_alerts);
          changed = true;
        }
      }
    }
    if (changed) {
      dataRange.setValues(vals);
    }
  }

  if (Array.isArray(technicians) && technicians.length > 0) {
    writeTechniciansSummary(ss, technicians);
  }
}

function fullSync(ss, notifications, technicians) {
  var alertSheet = getOrCreateSheet(ss, SHEET_ALERTS, ALERTS_HEADERS);
  var lastRow = alertSheet.getLastRow();
  if (lastRow > 1) {
    alertSheet.getRange(2, 1, lastRow - 1, ALERTS_HEADERS.length).clearContent();
  }
  if (Array.isArray(notifications) && notifications.length > 0) {
    var rows = notifications.map(notificationToRow);
    alertSheet.getRange(2, 1, rows.length, ALERTS_HEADERS.length).setValues(rows);
  }
  writeTechniciansSummary(ss, technicians || []);
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'AlertaTécnico — Google Sheets Sync',
    sheets: [SHEET_ALERTS, SHEET_TECHS],
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var expectedSecret =
      WEBHOOK_SECRET || PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET') || '';

    if (expectedSecret && String(body.secret || '') !== String(expectedSecret)) {
      return jsonResponse({ ok: false, error: 'Segredo do webhook inválido.' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = String(body.action || '');

    if (action === 'upsert_notification' && body.notification) {
      upsertNotification(ss, body.notification, body.technicians);
      return jsonResponse({ ok: true, action: action, id: body.notification.id });
    }

    if (action === 'sync_technicians') {
      writeTechniciansSummary(ss, body.technicians || []);
      return jsonResponse({
        ok: true,
        action: action,
        technicians: (body.technicians || []).length,
      });
    }

    if (action === 'full_sync') {
      fullSync(ss, body.notifications || [], body.technicians || []);
      return jsonResponse({
        ok: true,
        action: action,
        notifications: (body.notifications || []).length,
        technicians: (body.technicians || []).length,
      });
    }

    return jsonResponse({ ok: false, error: 'Ação não reconhecida: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}
