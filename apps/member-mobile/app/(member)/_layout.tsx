import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { headerOptions, useLanguage } from '@my-people/mobile-ui';
import { api } from '@/lib/api';

export const unstable_settings = { initialRouteName: '(tabs)' };

/**
 * Signed-in screens: the five tabs, and the screens they open on top. "staff" is the Staff
 * section (OD-26: one app for members and staff); it has its own code check, tabs and headers.
 */
export default function MemberLayout() {
  const { t } = useTranslation();
  const language = useLanguage();
  useEffect(() => {
    // A18: progress comes from the API, so a stale device can never choose a
    // completed step or bypass consent locally. Setup opens on top of the tabs
    // (an index route is "/setup", never "/setup/index"), so Back always leads
    // home instead of leaving the member on a screen with nowhere to go.
    void api().getMyRegistrationProgress().then((progress) => {
      if (progress.nextStep || progress.reviewState === 'needs_update') router.push('/setup');
    }).catch(() => {
      // The destination remains usable when the network is temporarily down.
    });
  }, []);
  return (
    <Stack screenOptions={headerOptions(language, 'comfortable')}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="verify" options={{ title: t('m.verify.title'), headerShown: false }} />
      <Stack.Screen name="verify/appeal" options={{ title: t('m.verify.appealTitle') }} />
      <Stack.Screen name="verify/details" options={{ title: t('m.verify.detailsTitle'), headerShown: false }} />
      <Stack.Screen name="verify/assisted" options={{ title: t('m.verify.assistedTitle') }} />
      <Stack.Screen name="card/code" options={{ presentation: 'fullScreenModal', headerShown: false }} />
      <Stack.Screen name="card/progress" options={{ title: t('m.card.progressTitle'), headerShown: false }} />
      <Stack.Screen name="card/share" options={{ title: t('m.card.shareTitle'), headerShown: false }} />
      <Stack.Screen name="card/photo" options={{ title: t('m.card.photoTitle') }} />
      <Stack.Screen name="card/sign" options={{ title: t('m.card.signTitle') }} />
      <Stack.Screen name="card/full" options={{ presentation: 'fullScreenModal', headerShown: false }} />
      {/* Resume setup and the optional questions draw their own Figma headers (A18, A15). */}
      <Stack.Screen name="setup/index" options={{ title: t('m.setup.title'), headerShown: false }} />
      <Stack.Screen name="setup/survey" options={{ title: t('m.setup.surveyTitle'), headerShown: false }} />
      {/* H01's search button: a Figma-style header of its own. */}
      <Stack.Screen name="search" options={{ title: t('m.search.title'), headerShown: false }} />
      <Stack.Screen name="notifications" options={{ title: t('m.inbox.title'), headerShown: false }} />
      <Stack.Screen name="assistant/index" options={{ title: t('m.assistant.title'), headerShown: false }} />
      <Stack.Screen name="assistant/help" options={{ title: t('m.assistant.helpTitle') }} />
      <Stack.Screen name="events/[id]" options={{ title: t('m.events.details'), headerShown: false }} />
      <Stack.Screen name="events/[id]/rsvp" options={{ title: t('m.events.rsvpTitle'), headerShown: false }} />
      <Stack.Screen name="events/[id]/pass" options={{ title: t('m.events.passTitle'), headerShown: false }} />
      <Stack.Screen name="gallery/[id]" options={{ title: t('m.gallery.title'), headerShown: false }} />
      <Stack.Screen name="gallery/photo" options={{ title: t('m.gallery.title'), headerShown: false }} />
      <Stack.Screen name="profile/edit" options={{ title: t('m.profile.editProfile'), headerShown: false }} />
      <Stack.Screen name="profile/activity" options={{ title: t('m.profile.myActivity'), headerShown: false }} />
      <Stack.Screen name="profile/area" options={{ title: t('m.profile.myArea') }} />
      <Stack.Screen name="profile/settings" options={{ title: t('m.profile.settings'), headerShown: false }} />
      <Stack.Screen name="profile/accessibility" options={{ title: t('m.accessibility.title'), headerShown: false }} />
      <Stack.Screen name="profile/security" options={{ title: t('m.profile.devicesSessions'), headerShown: false }} />
      <Stack.Screen name="profile/security-alerts" options={{ title: t('m.profile.securityAlerts'), headerShown: false }} />
      <Stack.Screen name="profile/password" options={{ title: t('m.profile.changePassword'), headerShown: false }} />
      <Stack.Screen name="profile/privacy" options={{ title: t('m.profile.privacy'), headerShown: false }} />
      <Stack.Screen name="profile/notifications" options={{ title: t('m.profile.channelsTitle'), headerShown: false }} />
      <Stack.Screen name="profile/consents" options={{ title: t('m.profile.privacyNotice') }} />
      <Stack.Screen name="profile/data" options={{ title: t('m.profile.whatWeKeep') }} />
      <Stack.Screen name="profile/recovery-number" options={{ title: t('m.profile.recoveryNumber') }} />
      <Stack.Screen name="household/index" options={{ title: t('m.household.title'), headerShown: false }} />
      <Stack.Screen name="household/add" options={{ title: t('m.household.addMember'), headerShown: false }} />
      <Stack.Screen name="household/invite" options={{ title: t('m.household.inviteAdult'), headerShown: false }} />
      <Stack.Screen name="household/invitations" options={{ title: t('m.household.pendingInvitations'), headerShown: false }} />
      <Stack.Screen name="household/privacy" options={{ title: t('m.household.privacyConsent'), headerShown: false }} />
      {/* The fund screens draw their own header, as in the payment design. */}
      <Stack.Screen name="fund/index" options={{ title: t('m.fund.title'), headerShown: false }} />
      <Stack.Screen name="fund/receipt/[id]" options={{ title: t('m.fund.receiptTitle'), headerShown: false }} />
      <Stack.Screen name="issues/index" options={{ title: t('m.issues.title'), headerShown: false }} />
      <Stack.Screen name="issues/report" options={{ title: t('m.issues.reportTitle'), headerShown: false }} />
      <Stack.Screen name="issues/review" options={{ title: t('m.issues.reviewTitle'), headerShown: false }} />
      <Stack.Screen name="issues/mine" options={{ title: t('m.issues.mineTitle') }} />
      <Stack.Screen name="issues/[id]" options={{ title: t('m.issues.detailTitle'), headerShown: false }} />
      <Stack.Screen name="volunteer/index" options={{ title: t('m.volunteer.title') }} />
      <Stack.Screen name="volunteer/[id]" options={{ title: t('m.volunteer.briefingTitle'), headerShown: false }} />
      <Stack.Screen name="volunteer/skills" options={{ title: t('m.volunteer.mySkills'), headerShown: false }} />
      <Stack.Screen name="volunteer/assignments" options={{ title: t('m.volunteer.myAssignments') }} />
      <Stack.Screen name="volunteer/roster" options={{ title: t('m.election.dutyRoster'), headerShown: false }} />
      <Stack.Screen name="volunteer/assignment/[id]" options={{ title: t('m.volunteer.myAssignments'), headerShown: false }} />
      <Stack.Screen name="ideas/index" options={{ title: t('m.ideas.title'), headerShown: false }} />
      <Stack.Screen name="ideas/proposals" options={{ title: t('m.ideas.tabProposals'), headerShown: false }} />
      <Stack.Screen name="ideas/new" options={{ title: t('m.ideas.newTitle') }} />
      <Stack.Screen name="ideas/proposals/new" options={{ title: t('m.proposals.newTitle'), headerShown: false }} />
      <Stack.Screen name="ideas/proposals/[id]" options={{ title: t('m.proposals.detailTitle'), headerShown: false }} />
      <Stack.Screen name="surveys/index" options={{ title: t('m.surveys.title') }} />
      <Stack.Screen name="surveys/[id]" options={{ title: t('m.surveys.surveyTitle'), headerShown: false }} />
      <Stack.Screen name="surveys/[id]/done" options={{ title: t('m.surveys.doneTitle'), headerShown: false }} />
      <Stack.Screen name="learning/index" options={{ title: t('m.learning.title'), headerShown: false }} />
      <Stack.Screen name="learning/[course]" options={{ title: t('m.learning.courseTitle') }} />
      <Stack.Screen name="learning/[course]/[lesson]" options={{ title: t('m.learning.lessonTitle'), headerShown: false }} />
      <Stack.Screen name="referrals/invite" options={{ title: t('m.referrals.inviteTitle'), headerShown: false }} />
      <Stack.Screen name="referrals/index" options={{ title: t('m.referrals.title'), headerShown: false }} />
      <Stack.Screen name="promises/index" options={{ title: t('m.promises.title'), headerShown: false }} />
      <Stack.Screen name="promises/[id]" options={{ title: t('m.promises.detailTitle'), headerShown: false }} />
      <Stack.Screen name="promises/scorecard" options={{ title: t('m.scorecards.title'), headerShown: false }} />
      <Stack.Screen name="support/index" options={{ title: t('m.support.title'), headerShown: false }} />
      <Stack.Screen name="support/request" options={{ title: t('m.support.requestTitle'), headerShown: false }} />
      <Stack.Screen name="support/cases" options={{ title: t('m.support.myCases'), headerShown: false }} />
      <Stack.Screen name="support/[id]" options={{ title: t('m.support.detailTitle'), headerShown: false }} />
      <Stack.Screen name="support/appeal" options={{ title: t('m.support.appealTitle'), headerShown: false }} />
      <Stack.Screen name="alerts/index" options={{ title: t('m.safety.title'), headerShown: false }} />
      <Stack.Screen name="alerts/[id]" options={{ title: t('m.safety.alertTitle') }} />
      <Stack.Screen name="alerts/history" options={{ title: t('m.safety.historyTitle') }} />
      <Stack.Screen name="alerts/help" options={{ title: t('m.safety.helpTitle'), headerShown: false }} />
      <Stack.Screen name="alerts/volunteer" options={{ title: t('m.safety.reliefTitle') }} />
      <Stack.Screen name="blood-donors/index" options={{ title: t('m.bloodDonors.title'), headerShown: false }} />
      <Stack.Screen name="blood-donors/enrol" options={{ title: t('m.bloodDonors.enrolTitle'), headerShown: false }} />
      <Stack.Screen name="blood-donors/requests/[id]" options={{ title: t('m.bloodDonors.requestTitle'), headerShown: false }} />
      <Stack.Screen name="town-halls/index" options={{ title: t('m.townHalls.title'), headerShown: false }} />
      <Stack.Screen name="town-halls/[id]" options={{ title: t('m.townHalls.sessionTitle'), headerShown: false }} />
      <Stack.Screen name="town-halls/questions" options={{ title: t('m.townHalls.questions'), headerShown: false }} />
      <Stack.Screen name="official/index" options={{ title: t('m.official.title'), headerShown: false }} />
      <Stack.Screen name="official/report" options={{ title: t('m.official.reportTitle') }} />
      <Stack.Screen name="budgeting/index" options={{ title: t('m.budgeting.title'), headerShown: false }} />
      <Stack.Screen name="budgeting/[id]" options={{ title: t('m.budgeting.cycleTitle'), headerShown: false }} />
      <Stack.Screen name="budgeting/[id]/ballot" options={{ title: t('m.budgeting.ballotTitle'), headerShown: false }} />
      <Stack.Screen name="budgeting/[id]/results" options={{ title: t('m.budgeting.resultsTitle'), headerShown: false }} />
      <Stack.Screen name="budgeting/projects/[id]" options={{ title: t('m.budgeting.projectTitle'), headerShown: false }} />
      <Stack.Screen name="official/check" options={{ title: t('m.official.resultTitle'), headerShown: false }} />
      <Stack.Screen name="official/updates/index" options={{ title: t('m.official.updatesTitle'), headerShown: false }} />
      <Stack.Screen name="official/updates/[id]" options={{ title: t('m.official.updatesDetailTitle') }} />
      <Stack.Screen name="election" options={{ title: t('m.election.infoTitle'), headerShown: false }} />
      <Stack.Screen name="committees/index" options={{ title: t('m.committees.title'), headerShown: false }} />
      <Stack.Screen name="committees/[id]/index" options={{ title: t('m.committees.detailTitle'), headerShown: false }} />
      <Stack.Screen name="committees/[id]/thread/[threadId]" options={{ title: t('m.committees.threadTitle') }} />
      <Stack.Screen name="committees/[id]/coordinate" options={{ title: t('s.committees.toolsTitle') }} />
      <Stack.Screen name="diaspora/index" options={{ title: t('m.diaspora.title') }} />
      <Stack.Screen name="diaspora/register" options={{ title: t('m.diaspora.registerTitle'), headerShown: false }} />
      <Stack.Screen name="livelihood/index" options={{ title: t('m.livelihood.title'), headerShown: false }} />
      <Stack.Screen name="livelihood/[id]" options={{ title: t('m.livelihood.entryTitle'), headerShown: false }} />
      <Stack.Screen name="representatives/index" options={{ title: t('m.representatives.title'), headerShown: false }} />
      <Stack.Screen name="representatives/[id]" options={{ title: t('m.representatives.profileTitle'), headerShown: false }} />
      <Stack.Screen name="representatives/book" options={{ title: t('m.representatives.bookScreenTitle'), headerShown: false }} />
      <Stack.Screen name="representatives/appointments/index" options={{ title: t('m.representatives.myAppointments') }} />
      <Stack.Screen name="representatives/appointments/[id]" options={{ title: t('m.representatives.appointmentTitle') }} />
      <Stack.Screen name="renewal/index" options={{ title: t('m.renewal.title'), headerShown: false }} />
      <Stack.Screen name="renewal/certificates" options={{ title: t('m.renewal.certificatesTitle'), headerShown: false }} />
      <Stack.Screen name="renewal/certificate/[id]" options={{ title: t('m.renewal.certificateTitle'), headerShown: false }} />
      <Stack.Screen name="staff" options={{ headerShown: false }} />
    </Stack>
  );
}
