import { router } from 'expo-router';
import { Bot, Droplet, HandCoins, HandHeart, House, Landmark, Lightbulb, ListChecks, Megaphone, Siren, UserRoundCheck, Vote, type LucideIcon } from 'lucide-react-native';

import { Card, Header, Row, Screen, type Tint } from '@/components/ui';
import { useT, type TKey } from '@/i18n';

const items: { t: TKey; s: TKey; icon: LucideIcon; tint: Tint; go: string }[] = [
  { t: 'hub.support', s: 'hub.supportSub', icon: HandHeart, tint: 'green', go: '/community/support' },
  { t: 'hub.household', s: 'hub.householdSub', icon: House, tint: 'amber', go: '/community/soon?k=household' },
  { t: 'hub.fund', s: 'hub.fundSub', icon: HandCoins, tint: 'blue', go: '/community/soon?k=fund' },
  { t: 'hub.ideas', s: 'hub.ideasSub', icon: Lightbulb, tint: 'amber', go: '/community/soon?k=ideas' },
  { t: 'hub.promises', s: 'hub.promisesSub', icon: ListChecks, tint: 'green', go: '/community/soon?k=promises' },
  { t: 'hub.townhall', s: 'hub.townhallSub', icon: Megaphone, tint: 'pink', go: '/community/soon?k=townhall' },
  { t: 'hub.budget', s: 'hub.budgetSub', icon: Vote, tint: 'blue', go: '/community/soon?k=budget' },
  { t: 'hub.welfare', s: 'hub.welfareSub', icon: Landmark, tint: 'amber', go: '/community/soon?k=welfare' },
  { t: 'hub.reps', s: 'hub.repsSub', icon: UserRoundCheck, tint: 'green', go: '/community/soon?k=reps' },
  { t: 'hub.blood', s: 'hub.bloodSub', icon: Droplet, tint: 'pink', go: '/community/soon?k=blood' },
  { t: 'hub.alerts', s: 'hub.alertsSub', icon: Siren, tint: 'pink', go: '/community/soon?k=alerts' },
  { t: 'hub.assistant', s: 'hub.assistantSub', icon: Bot, tint: 'blue', go: '/community/soon?k=assistant' },
];

/** H04 Community hub — entry point to the community services (most arrive in Phase 2/3). */
export default function Hub() {
  const { t } = useT();
  return (
    <Screen padTop={28} header={<Header back title={t('hub.title')} subtitle={t('home.communityHint')} />}>
      <Card>
        {items.map((i, n) => (
          <Row key={i.t} icon={i.icon} tint={i.tint} title={t(i.t)} sub={t(i.s)} onPress={() => router.push(i.go as never)} last={n === items.length - 1} />
        ))}
      </Card>
    </Screen>
  );
}
