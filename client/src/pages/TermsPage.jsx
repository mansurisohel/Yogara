import LegalPage from '../components/legal/LegalPage';

const sections = [
  {
    heading: '1. Using Yogara',
    body: [
      'Yogara is available to anyone who creates an account and agrees to these terms. You\u2019re responsible for the accuracy of the information you provide and for keeping your login credentials secure.',
    ],
  },
  {
    heading: '2. Not a medical service',
    body: [
      'Yogara is a wellness and fitness companion, not a medical product. It does not diagnose conditions, prescribe treatment, or replace professional medical advice. If you are pregnant, recovering from injury, or managing a health condition, consult a healthcare professional before beginning a new practice.',
      'You practise at your own pace and within your own limits. Stop any pose or session that causes pain and seek medical attention if needed.',
    ],
  },
  {
    heading: '3. Your content',
    body: [
      'Journal notes, mood check-ins and any other content you add remain yours. By using Yogara you grant us a limited license to store and process that content solely to provide the service to you.',
    ],
  },
  {
    heading: '4. Acceptable use',
    body: [
      'Please don\u2019t attempt to disrupt the service, scrape content at scale, or use Yogara for any unlawful purpose. Accounts found doing so may be suspended.',
    ],
  },
  {
    heading: '5. Changes to the service',
    body: [
      'We may update, add to, or remove features over time as the product evolves. We\u2019ll do our best to communicate meaningful changes in advance.',
    ],
  },
  {
    heading: '6. Contact',
    body: [
      'Questions about these terms can be sent to legal@yogara.app or through our Contact page.',
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="September 2026"
      intro="These terms govern your use of Yogara. By creating an account or using the app, you agree to them."
      sections={sections}
    />
  );
}
