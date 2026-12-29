import '../legal.css';
import '../legal-premium.css';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy | Allvia',
  description: 'Learn how Allvia collects, uses and protects your information.',
  alternates: { canonical: '/privacy' },
};

const sections = [
  {
    number: '01',
    title: 'Information we collect',
    body: 'When you use Allvia, we may collect the information you provide directly, such as your name, mobile number, email address, service address, booking details and account credentials. We also collect service preferences and feedback that you choose to share with us.',
  },
  {
    number: '02',
    title: 'Location information',
    body: 'With your permission, we use your device location to identify your current area, show nearby professionals and make service availability more accurate. You can turn location access off from your browser or device settings. If you deny access, you can still choose a location manually where the feature is available.',
  },
  {
    number: '03',
    title: 'How we use information',
    body: 'We use information to create and secure your account, process bookings, connect you with service professionals, provide support, improve our services, prevent misuse and send important service communications. Promotional messages are sent only where permitted and can be stopped at any time.',
  },
  {
    number: '04',
    title: 'Sharing with service partners',
    body: 'To fulfil a booking, we may share the minimum necessary details with the relevant verified professional, such as your name, service address, contact details and booking instructions. We do not sell your personal information. We may also use trusted technology, payment, hosting and communication providers to operate Allvia.',
  },
  {
    number: '05',
    title: 'Security and retention',
    body: 'We use reasonable technical and organisational safeguards to protect your information. Passwords are stored using secure one-way hashing. We retain information only for as long as needed for bookings, support, legal requirements, dispute resolution and legitimate business purposes, after which it is deleted or anonymised where practical.',
  },
  {
    number: '06',
    title: 'Your choices and rights',
    body: 'You may ask us to access, correct or delete personal information associated with your account, subject to applicable requirements. You can also withdraw location permission, update communication preferences or request help with your account by contacting our support team.',
  },
  {
    number: '07',
    title: 'Cookies and similar technologies',
    body: 'Allvia may use essential cookies or local storage to keep the website working, remember your selected location and improve the experience. You can manage cookies through your browser settings, although some features may not work as intended when they are disabled.',
  },
  {
    number: '08',
    title: 'Children’s privacy',
    body: 'Allvia is intended for adults and is not knowingly designed for children. If you believe a child has shared personal information with us, please contact support so that we can review and remove it where appropriate.',
  },
];

export default function PrivacyPage() {
  return <main className="legalPage">
    <div className="legalNav"><Link href="/" className="legalBrand"><b>A</b><span>Allvia</span></Link><Link href="/" className="legalBack">Back to home <span>→</span></Link></div>
    <header className="legalHero"><div className="legalKicker">ALLVIA · TRUST CENTRE</div><h1>Privacy, made <i>clear.</i></h1><p>Your trust matters to us. This policy explains what information we collect, why we use it and the choices you have when you use Allvia.</p><div className="legalMeta"><span><b>Last updated</b> 21 December 2026</span><span><b>Applies to</b> Allvia website and services</span></div></header>
    <div className="legalLayout"><aside className="legalAside"><div className="legalAsideCard"><span className="legalKicker">ON THIS PAGE</span>{sections.slice(0, 5).map(section => <a href={`#privacy-${section.number}`} key={section.number}>{section.number} <span>{section.title}</span></a>)}</div><div className="legalHelp"><span>Have a question?</span><a href="mailto:careallvia@gmail.com">careallvia@gmail.com</a></div></aside><article className="legalContent"><div className="legalNotice"><span>✦</span><p>This is the privacy policy for the current Allvia website experience. We will update this page if our services or data practices change.</p></div>{sections.map(section => <section id={`privacy-${section.number}`} className="legalSection" key={section.number}><span className="legalNumber">{section.number}</span><div><h2>{section.title}</h2><p>{section.body}</p></div></section>)}<section className="legalContact"><div><span className="legalKicker">NEED MORE HELP?</span><h2>We are here to listen.</h2><p>For privacy questions or requests, contact our support team and mention “Privacy” in the subject line.</p></div><a href="mailto:careallvia@gmail.com">Contact support <span>→</span></a></section></article></div>
    <footer className="legalFooter"><span>© 2026 Allvia</span><span>Thoughtful services for real life.</span><Link href="/">Return home</Link></footer>
  </main>;
}
