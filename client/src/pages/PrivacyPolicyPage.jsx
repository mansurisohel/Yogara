import LegalPage from '../components/legal/LegalPage';

const sections = [
  {
    heading: '1. What we collect',
    body: [
      'When you create an account, we collect your name, email address, and the preferences you set during onboarding — experience level, goals, and preferred session length.',
      'As you practise, we store the sessions you complete, the poses within them, and the optional mood check-ins you provide before and after each session. This is what lets Yogara adapt future recommendations to you.',
    ],
  },
  {
    heading: '2. How we use your data',
    body: [
      'Your practice history is used exclusively to improve your own recommendations — it is never used to build advertising profiles, and we do not sell personal data to third parties.',
      'We may use aggregated, de-identified usage patterns (for example, "which poses are most held past their timer") to improve the product for everyone. This data cannot be traced back to an individual account.',
    ],
  },
  {
    heading: '3. Camera and pose detection',
    body: [
      'If you enable camera-based form feedback, video is processed for pose landmarks in your session and is not stored or transmitted beyond what is needed to give you real-time feedback. This feature is entirely optional and off by default.',
    ],
  },
  {
    heading: '4. Data retention and deletion',
    body: [
      'You can request a full export or deletion of your account data at any time from your Profile page or by contacting us. Deletion requests are processed within 30 days.',
    ],
  },
  {
    heading: '5. Cookies and local storage',
    body: [
      'We use local storage to remember your theme preference and keep you signed in. We do not use third-party advertising cookies or tracking pixels.',
    ],
  },
  {
    heading: '6. Contact',
    body: [
      'Questions about this policy or your data can be sent to privacy@yogara.app or through our Contact page.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="September 2026"
      intro="This page explains what information Yogara collects, how it's used, and the choices you have. We've tried to keep it in plain language rather than dense legal text."
      sections={sections}
    />
  );
}
