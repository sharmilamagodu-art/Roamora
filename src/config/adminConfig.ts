/**
 * ROAMORA Admin Access Configuration
 * ----------------------------------
 * Update ADMIN_EMAIL below to your own Google account email address.
 * Only the Google account matching this email can open the Admin Console (/admin).
 * Note: Also update the matching email check in /firestore.rules and redeploy rules
 * if you want cross-user Firestore admin writes for a different account.
 */
export const ADMIN_EMAIL = 'sharmila_ms@klesnc.edu.in';

/**
 * Add any additional administrator Google email addresses to this list.
 * Remember to add the same email(s) in /firestore.rules and redeploy rules
 * so Firestore allows admin reads/writes from those accounts too.
 */
export const ADMIN_EMAIL_WHITELIST: readonly string[] = [
  ADMIN_EMAIL,
];

export function isAuthorizedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAIL_WHITELIST.some((allowed) => allowed.trim().toLowerCase() === normalized);
}

/**
 * Placeholder demo payment transfer details (no real payment is taken).
 */
export const DEMO_UPI_CONFIG = {
  upiId: 'roamora@demo',
  payeeName: 'ROAMORA Demo Travels',
  notePrefix: 'ROAMORA Trip Booking',
};

export const DEMO_BANK_CONFIG = {
  label: 'DEMO',
  accountName: 'ROAMORA Travel & Tourism (DEMO)',
  bankName: 'Demo State Bank of India',
  accountNumber: '0000 1234 5678 9012',
  ifscCode: 'DEMO0001234',
  branch: 'Bengaluru Demo Branch',
  accountType: 'Current Account (DEMO)',
};
