import { RecoverAccess } from '@/features/auth/RecoverAccess';

/** A16: recovery code first; assisted recovery is the other tab. */
export default function RecoverScreen() {
  return <RecoverAccess initialTab="code" />;
}
