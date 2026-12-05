import { RecoverAccess } from '@/features/auth/RecoverAccess';

/** A16 opened on its assisted-recovery tab (FR-AUTH-017), for links that ask for it directly. */
export default function AssistedRecoveryScreen() {
  return <RecoverAccess initialTab="assisted" />;
}
