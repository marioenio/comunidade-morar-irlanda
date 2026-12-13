/**
 * Google Apps Script: scheduled pull into the spreadsheet bound to this script.
 * Script properties: MI_SUPABASE_URL, MI_SUPABASE_SERVICE_KEY.
 * Keep the script and key restricted to the spreadsheet administrator.
 * Run setupMi once manually; set an installable time trigger for syncMiLeads.
 */
const MI_TAB = 'Cadastros MI';
function setupMi() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(MI_TAB) || book.insertSheet(MI_TAB);
  if (sheet.getLastRow() === 0) sheet.appendRow(['ID do cadastro', 'Nome', 'E-mail', 'Telefone', 'Data do cadastro']);
}
function syncMiLeads() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const base = props.getProperty('MI_SUPABASE_URL');
    const key = props.getProperty('MI_SUPABASE_SERVICE_KEY');
    if (!base || !key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)) throw new Error('Configure MI_SUPABASE_URL e MI_SUPABASE_SERVICE_KEY.');
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(MI_TAB);
    if (!sheet) throw new Error('Execute setupMi antes da sincronização.');
    const existing = new Set(sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow()-1, 1).getValues().map(r => String(r[0])) : []);
    const escapeCell = v => { const s = String(v == null ? '' : v); return /^[\s\x00-\x1f]*[=+@\-]/.test(s) ? "'" + s : s; };
    const pageSize = 500;
    for (let offset = 0;; offset += pageSize) {
      const url = base + '/rest/v1/mi_registration_leads?select=user_id,full_name,email,phone,created_at&order=created_at.asc,user_id.asc&limit=' + pageSize + '&offset=' + offset;
      const response = UrlFetchApp.fetch(url, {headers: {apikey: key, Authorization: 'Bearer ' + key}, muteHttpExceptions: true});
      if (response.getResponseCode() !== 200) throw new Error('Falha ao consultar cadastros (HTTP ' + response.getResponseCode() + ').');
      const leads = JSON.parse(response.getContentText());
      const rows = [];
      for (const lead of leads) if (!existing.has(String(lead.user_id))) {
        rows.push([lead.user_id, escapeCell(lead.full_name), escapeCell(lead.email), escapeCell(lead.phone), lead.created_at]);
        existing.add(String(lead.user_id));
      }
      if (rows.length) sheet.getRange(sheet.getLastRow()+1, 1, rows.length, 5).setValues(rows);
      if (leads.length < pageSize) break;
    }
  } finally { lock.releaseLock(); }
}
