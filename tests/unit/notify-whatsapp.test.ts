import { describe, it, expect } from 'vitest';
import { formatMessage, SERVICE_LABELS } from '../../supabase/functions/notify-whatsapp/lib';

const rec = {
  id: '11111111-2222-4333-8444-555555555555',
  service_type: 'menage',
  estimated_total_xof: 15000,
  scheduled_at: '2026-07-01T08:00:00+00:00',
  deposit_status: 'none',
};

describe('notify-whatsapp — formatMessage', () => {
  it("affiche l'heure du Bénin (UTC+1), pas l'heure UTC du serveur", () => {
    expect(formatMessage(rec)).toContain('01/07/2026 09:00');
    expect(formatMessage({ ...rec, scheduled_at: '2026-07-01T23:30:00Z' })).toContain('02/07/2026 00:30');
  });

  it('pointe vers la page admin existante (?id=), pas vers une route 404', () => {
    expect(formatMessage(rec)).toContain(`https://app.bovo.bj/admin/reservations/?id=${rec.id}`);
  });

  it('ne transmet aucune donnée personnelle du client au service tiers', () => {
    const row = {
      ...rec,
      guest_name: 'Client Test',
      guest_phone: '+229 00 00 00 00',
      guest_email: 'client@example.com',
      payload: { address: { street: 'Rue Test' } },
    };
    const msg = formatMessage(row);
    for (const pii of ['Client Test', '00 00 00 00', 'client@example.com', 'Rue Test']) {
      expect(msg).not.toContain(pii);
    }
  });

  it('a un libellé pour chaque service réservable', () => {
    for (const s of ['menage', 'airbnb', 'demenagement', 'chef', 'plombier']) {
      expect(SERVICE_LABELS[s]).toBeTruthy();
    }
    expect(formatMessage({ ...rec, service_type: 'plombier' })).toContain('Plombier');
  });

  it('gère une réservation sans date ni estimation', () => {
    const msg = formatMessage({ ...rec, scheduled_at: null, estimated_total_xof: null });
    expect(msg).toContain('Date : à définir');
    expect(msg).not.toContain('Estimation');
  });

  it("signale un acompte demandé", () => {
    expect(formatMessage({ ...rec, deposit_status: 'pending' })).toContain('Acompte demandé');
    expect(formatMessage(rec)).not.toContain('Acompte');
  });
});
