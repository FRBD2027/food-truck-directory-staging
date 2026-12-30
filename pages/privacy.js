import SeoHead from '../lib/seo-head';

export default function PrivacyPage() {
  return <>
    <SeoHead
      title="Privacy Policy | Food Truck Builder Directory"
      description="How Food Truck Builder Directory collects, uses, and shares information from visitors and builders."
      path="/privacy"
    />
    <article className="legal-page">
      <h1>Privacy Policy</h1>
      <p>Effective date: December 30, 2026</p>
      <p>This policy describes how Food Truck Builder Directory (“FTBD,” “we,” or “us”) handles information on foodtruckbuilderdirectory.com. The site is operated by Daniel Fletcher, doing business as Food Truck Builder Directory, in Kentucky, USA.</p>

      <h2>Information we collect</h2>
      <p>We collect information you choose to give us, information needed to run builder accounts, and basic technical information created when you use the site.</p>
      <h3>Builder accounts</h3>
      <p>Builders can create an account with an email address and password. Sign-in is handled by Supabase Auth. We store the account email and the records tied to that account, such as claims, listings you own, edit history, and account notices. Passwords are handled by Supabase and are not stored in readable form on this site.</p>
      <h3>Listing claims and listing content</h3>
      <p>To claim a listing, a signed-in builder submits a name, role, business email, phone number, and an optional note. A new or edited listing can include the business name, listing link, city, state, street address, phone, email, website, build types, service area, shipping details, description, short summary, source links, social links, and the date those details were checked. Listing owners, or the site admin, can upload a logo and up to three project photos. Approved listing details and images are shown on the public site.</p>
      <h3>Quote requests</h3>
      <p>The quote form collects a name, email, city and state, build type, and project details. Those requests are saved in our database and emailed to the site owner at foodtruckbuilderdirectory@gmail.com so we can follow up. We may share relevant details from a request with builders who may be able to help with that project.</p>
      <h3>Contact form</h3>
      <p>The contact form collects a name, email, whether you are a visitor, builder, or other, and your message. That message is emailed to the site owner. The contact form does not save a copy in the directory database. You can also email us directly at the same address.</p>
      <h3>Cookies and sign-in</h3>
      <p>If a builder signs in, the site uses cookies from Supabase to keep that session active. Those cookies are needed for account pages, claims, and listing edits. We do not use advertising cookies, and we do not run a separate analytics product such as Google Analytics. Our host, Vercel, and our other service providers may keep standard server logs, such as IP address, browser type, and pages requested, to operate and secure the site.</p>

      <h2>How we use information</h2>
      <ul>
        <li>To show the public directory and listing pages.</li>
        <li>To create and secure builder accounts, review claims, and publish approved listings.</li>
        <li>To respond to quote requests and contact messages.</li>
        <li>To send account email, such as sign-up confirmation and password reset, through Supabase.</li>
        <li>To send directory email, such as quote, claim, listing, contact, and owner-change notices, through Resend.</li>
        <li>To keep the site working, prevent abuse, and fix problems.</li>
      </ul>

      <h2>Who we share information with</h2>
      <p>Public listing content is visible to anyone who visits the site. We share information with service providers that help run the directory:</p>
      <ul>
        <li>Supabase, for the database, builder sign-in, and uploaded listing images.</li>
        <li>Vercel, for hosting.</li>
        <li>Resend, for sending directory email from our verified address.</li>
      </ul>
      <p>Quote requests and contact messages go to the site owner. Quote details may be shared with builders when that is needed to help with a project. We do not sell personal information. We may disclose information if required by law or to protect the site, our users, or others.</p>

      <h2>How long we keep information</h2>
      <p>Builder accounts, claims, listings, uploaded images, edit history, and quote requests are kept while they are needed to run the directory, review a request, or meet a legal obligation. Contact messages stay in the site owner’s email inbox. If you ask us to delete an account or a submission, we will do so unless we need to keep a record for security, a dispute, or the law. Public listing information may remain if it is still accurate directory content that we compiled or that a current owner maintains.</p>

      <h2>Your choices</h2>
      <p>You can ask to access, correct, or delete personal information we hold about you by emailing <a href="mailto:foodtruckbuilderdirectory@gmail.com">foodtruckbuilderdirectory@gmail.com</a>. Builders can update listing content they own from their account. You can also ask us to close a builder account.</p>

      <h2>Children</h2>
      <p>This site is meant for adults looking at commercial kitchen builds and for businesses that build those units. It is not directed to children under 13, and we do not knowingly collect personal information from children under 13. If you believe a child has sent us information, contact us and we will delete it.</p>

      <h2>Changes</h2>
      <p>We may update this policy as the site changes. The effective date at the top will change when we do. Continued use of the site after an update means you accept the revised policy.</p>

      <h2>Contact</h2>
      <p>Daniel Fletcher, doing business as Food Truck Builder Directory<br />
      Kentucky, USA<br />
      <a href="mailto:foodtruckbuilderdirectory@gmail.com">foodtruckbuilderdirectory@gmail.com</a></p>
    </article>
  </>;
}
