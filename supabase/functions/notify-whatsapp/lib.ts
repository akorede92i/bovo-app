/**
 * Helpers purs de l'edge function notify-whatsapp.
 *
 * AUCUN import spécifique à Deno : ce module est importé par `index.ts` (Deno)
 * ET par Vitest/Node (cf. `tests/unit/notify-whatsapp.test.ts`).
 */

export interface ReservationRecord {
  id: string;
  service_type: string;
  estimated_total_xof: number | null;
  scheduled_at: string | null;
  deposit_status: string;
}

export const SERVICE_LABELS: Record<string, string> = {
  menage: 'Ménage',
  airbnb: 'Airbnb (host)',
  demenagement: 'Déménagement',
  chef: 'Chef à domicile',
  plombier: 'Plombier',
};

/** Le runtime Edge tourne en UTC : sans fuseau explicite, l'heure aurait 1 h de retard. */
const TIME_ZONE = 'Africa/Porto-Novo';

/**
 * Message envoyé à l'admin. Il transite par un service tiers (CallMeBot/Twilio) :
 * NE PAS y mettre de données personnelles du client (nom, téléphone, email, adresse).
 * Elles se consultent dans l'admin, derrière le lien.
 */
export function formatMessage(rec: ReservationRecord): string {
  const label = SERVICE_LABELS[rec.service_type] ?? rec.service_type;
  const date = rec.scheduled_at
    ? new Date(rec.scheduled_at).toLocaleString('fr-FR', {
        timeZone: TIME_ZONE,
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : null;
  const lines = [
    `🔔 *Nouvelle réservation Bovo — ${label}*`,
    date ? `Prévu le : ${date}` : 'Date : à définir',
    rec.estimated_total_xof
      ? `Estimation : ${new Intl.NumberFormat('fr-FR').format(rec.estimated_total_xof)} FCFA`
      : '',
    rec.deposit_status === 'pending' ? '⏳ Acompte demandé (à vérifier)' : '',
    `📱 Voir : https://app.bovo.bj/admin/reservations/?id=${rec.id}`,
  ];
  return lines.filter(Boolean).join('\n');
}
