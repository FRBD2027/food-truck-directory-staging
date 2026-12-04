import Head from 'next/head';

const sections = [
  ['plan', 'Plan your mobile kitchen'],
  ['choose', 'Choose a truck, trailer, conversion, or used unit'],
  ['find', 'Find the right type of builder'],
  ['quotes', 'Compare builder quotes'],
  ['evaluate', 'Evaluate builders and visit their shops'],
  ['timeline', 'Build a realistic timeline'],
  ['sign', 'Know what to get in writing before you sign'],
];

function GuideSection({ index, children }) {
  const [id, title] = sections[index];
  return <section id={id} aria-labelledby={id + '-title'}>
    <h2 id={id + '-title'}>{title}</h2>
    {children}
  </section>;
}

function Comparison({ title, columns, rows, emphasizeLast = false }) {
  return <div className="guide-table" tabIndex={0} role="region" aria-label={title}>
    <table aria-label={title}>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(([label, ...values], index) =>
        <tr key={label} className={emphasizeLast && index === rows.length - 1 ? 'guide-total' : undefined}>
          <th scope="row">{label}</th>
          {values.map((value, i) => <td key={columns[i + 1]}>{value}</td>)}
        </tr>
      )}</tbody>
    </table>
  </div>;
}

export default function BuyerGuide() {
  return <>
    <Head>
      <title>How to Choose a Food Truck or Trailer Builder | Food Truck Builder Directory</title>
      <meta name="description" content="A free buyer’s guide to planning a mobile kitchen, comparing food truck and trailer builder quotes, and knowing what to get in writing before you sign." />
    </Head>
    <article className="buyer-guide">
      <a href="/">← Back to the directory</a>
      <h1>How to Choose a Food Truck or Trailer Builder</h1>
      <p>Two builders can quote the same food truck and assume very different things about who supplies the vehicle, what equipment comes installed, and what happens if something needs fixing after delivery. Those details are easy to miss when you’re looking at two totals and trying to make a decision.</p>
      <p>This free guide walks you through what to figure out before you request a quote, what to look for when you visit a shop, and what to get in writing before you put down a deposit.</p>
      <nav aria-label="Guide sections">
        <h2>Jump to a section</h2>
        <ul>{sections.map(([id, title]) => <li key={id}><a href={'#' + id}>{title}</a></li>)}</ul>
      </nav>

      <GuideSection index={0}>
        <p>Picture your busiest hour. How many people are working inside? What are they cooking at the same time? Where do orders come in, where do finished meals go, and what happens when someone needs to reach the refrigerator while another person is working the line?</p>
        <p>Walk a builder through that hour. It gives them a better starting point for equipment, storage, and layout than a list of appliances alone.</p>
        <p>Before requesting quotes, put together a short brief you can send to every builder.</p>
        <Comparison title="What to share with builders" columns={['What to share', 'What to include']} rows={[
          ['Menu', 'Your core items, what you’ll prep elsewhere, and what you’ll cook or finish on board.'],
          ['Service', 'Your busiest expected shift, how many people will work inside, and how orders and pickups will flow.'],
          ['Location', 'Where you plan to operate and whether you expect reliable access to power and water at those sites.'],
          ['Vehicle', 'Whether you want a truck or trailer, already own a unit, or need help finding one.'],
          ['Budget and timing', 'Your budget for getting open, your target opening date, and any dates you’ve already committed to.'],
        ]} />
        <p>Contact the agencies responsible for approving your operation where you plan to serve. Ask what they require for plan review and inspection, then share that information with bidders before they finalize the layout. If you expect to work in multiple jurisdictions, ask each one what applies to your operation.</p>
        <p>Leave room in your budget for the costs that come with opening, such as permits, insurance, a wrap, opening inventory, and any vehicle or equipment purchases outside the builder’s quote.</p>
        <blockquote><strong>Ask your builder</strong><br />“Based on my menu and how I plan to serve, what would you change about the layout or equipment I have in mind?”</blockquote>
      </GuideSection>

      <GuideSection index={1}>
        <p>Start with how often you’ll move and what each move involves. A kitchen that stays at one site most of the week has different needs from one that serves lunch downtown and sets up at an event that evening.</p>
        <Comparison title="Mobile kitchen options" columns={['Option', 'When it may fit', 'What to check early']} rows={[
          ['Food truck', 'You move frequently and want the kitchen and vehicle together.', 'Chassis condition, usable payload after the build, and where you can get vehicle service.'],
          ['Food trailer', 'You have a suitable tow vehicle and enough room to maneuver, park, and set up.', 'Loaded trailer weight, tow vehicle ratings, and how much space you’ll need at your sites.'],
          ['Conversion of a vehicle you supply', 'You already own a step van or have found one that could suit your kitchen.', 'Whether the builder accepts that specific vehicle and what they need to inspect before committing to the job.'],
          ['Used food truck or trailer', 'You find a unit whose existing layout and equipment fit your operation.', 'Vehicle and kitchen condition, what needs to be replaced, and what changes your local reviewers may require.'],
        ]} />
        <p>If you’re shopping for a step van, involve the builder before you buy it. Share the year, mileage, cargo dimensions, and photos. With a used unit, ask what condition the builder will accept and who handles any repairs needed before fabrication begins.</p>
        <p>With an already outfitted unit, look at the vehicle and the kitchen separately. A kitchen walkthrough tells you how the layout works. A vehicle inspection helps you understand what you’re buying underneath it.</p>
      </GuideSection>

      <GuideSection index={2}>
        <p>A shop that builds a similar layout every week may be a good fit for a straightforward menu. A custom fabricator may be a better fit when the equipment, workflow, or vehicle calls for more design work. Ask each shop to show you a completed project close to yours.</p>
        <Comparison title="Types of builders" columns={['Builder type', 'Why you might choose them', 'What to ask']} rows={[
          ['Production builder', 'You like an established layout and want to work from a defined set of options.', '“Which parts of the layout can I change, and what happens to the price and schedule if I do?”'],
          ['Custom fabricator', 'Your menu, equipment, or vehicle calls for a more tailored design.', '“How do we approve the layout, and when do design changes start affecting cost?”'],
          ['Regional builder', 'You want to visit the shop easily or have a nearby point of contact after delivery.', '“What can you service here, and how do you handle repairs in the field?”'],
          ['Nationwide builder', 'You find a shop farther away with relevant experience and a build that suits you.', '“What does delivery include, and how would I get warranty work handled back home?”'],
          ['Specialty builder', 'You need experience with a particular setup, such as a high-output pizza trailer or a compact coffee truck.', '“Can you show me a similar unit in use and put me in touch with the operator?”'],
        ]} />
        <p>A builder can fit more than one of these descriptions. Use the categories to decide what to ask and which projects to look at.</p>
      </GuideSection>

      <GuideSection index={3}>
        <p>Before you compare prices, check whether both builders are quoting the same job. Start with three things that can change what you actually pay: <strong>the vehicle, the kitchen equipment, and delivery</strong>.</p>
        <p>Say you already own a step van and ask two builders to outfit it. One quotes <strong>$78,000</strong> and the other quotes <strong>$86,000</strong>. Here’s how the comparison changes once you put the same items on both sides.</p>
        <p><em>Fictional prices for illustration.</em></p>
        <Comparison title="Example quote comparison" columns={['What you need', 'Builder A', 'Builder B']} emphasizeLast rows={[
          ['Quoted build on your step van', '$78,000', '$86,000'],
          ['Generator and installation', 'Add $6,000', 'Included'],
          ['Delivery to your location', 'Add $2,500', 'Included'],
          ['Total with those items included', '$86,500', '$86,000'],
        ]} />
        <p>The $8,000 difference on the first page becomes $500 once you include the generator and delivery. Now you can ask whether both builders are quoting a generator that can handle your equipment running together and how each builder would handle a repair after delivery.</p>
        <p>When you line up your own quotes, compare these items side by side.</p>
        <ul>
          <li><strong>Vehicle or trailer.</strong> Who supplies it, and what preparation or repairs are included?</li>
          <li><strong>Equipment.</strong> Which makes and models are quoted? Who buys, installs, and warrants anything you supply?</li>
          <li><strong>Kitchen systems.</strong> What does the quote include for power, plumbing, ventilation, fire suppression, and fuel systems relevant to your build?</li>
          <li><strong>Delivery and handoff.</strong> Are freight, pickup, testing, walk-through, or training included?</li>
          <li><strong>Changes and exclusions.</strong> Which costs are firm, which are allowances, and what could change after you sign?</li>
          <li><strong>Warranty and service.</strong> Who handles the workmanship, equipment, and vehicle warranties? Who pays for labor or travel if something needs fixing away from the shop?</li>
        </ul>
        <p>If a quote says <strong>“turnkey,”</strong> ask the builder to list what will be installed and tested at handoff, what you’ll still need to arrange, and who’s responsible for each approval or inspection.</p>
        <blockquote><strong>Ask your builder</strong><br />“Can you walk me through what’s included, what I need to supply, and what could change the price after I put down a deposit?”</blockquote>
      </GuideSection>

      <GuideSection index={4}>
        <p>Ask to see a recent build similar to yours. If you can visit in person, stand inside and walk through a typical order, from taking payment to handing out food. Look at where people will stand, which doors or drawers will open into the aisle, and how someone will restock during a rush.</p>
        <p>A shop visit is also a chance to see how a builder makes the unit easy to operate and service. Ask them to show you where shutoffs are, how equipment can be reached for maintenance, and what they test before handing a unit over. If a visit is impractical, request a live video walkthrough.</p>
        <p>Ask to speak with an operator who has had time to work in their unit. A few questions can tell you a lot.</p>
        <ul>
          <li>How close were the final cost and delivery date to what you expected?</li>
          <li>What would you change about the layout after working in it?</li>
          <li>Did anything come up during inspection or after opening? How did the builder respond?</li>
          <li>Would you use the same shop again for a similar build?</li>
        </ul>
        <p>Pause before making a deposit if you’re getting vague answers about exclusions, verbal promises that never make it into the quote, or shifting completion dates without an explanation. Give the builder a chance to clarify in writing and use the response to assess how they’ll communicate once the project is underway.</p>
        <blockquote><strong>Ask your builder</strong><br />“If something stops working after I get home, who do I call and what happens next?”</blockquote>
      </GuideSection>

      <GuideSection index={5}>
        <p>When a builder says “12 weeks,” ask when the clock starts and what’s supposed to happen at the end. A shop may count from the day it has the vehicle, approved drawings, and equipment on hand. You may be counting from the day you send the deposit.</p>
        <Comparison title="Build milestones" columns={['Milestone', 'What to confirm']} rows={[
          ['Production slot', 'What reserves your place, and when can the shop actually start?'],
          ['Design approval', 'When do you need to approve the layout, equipment, and any required plan submissions?'],
          ['Vehicle and equipment arrival', 'Who orders each item, and which items could hold up fabrication?'],
          ['Build and testing', 'Who sends updates, and when will you see photos or review the work?'],
          ['Handoff', 'When can you pick up or receive the unit, and what testing, training, and paperwork are included?'],
          ['Opening', 'What inspections, permits, practice runs, and other tasks still have to happen before you serve?'],
        ]} />
        <p>Pick one person to approve decisions on your side. Confirm equipment and layout early, and ask for the cost and schedule impact of any change before authorizing it. Keep room between expected delivery and your first event so you have time to complete inspections, train staff, and work through any issues you find on a practice run.</p>
      </GuideSection>

      <GuideSection index={6}>
        <p>Once the quotes cover the same scope, compare what matters most to your business. If you have a firm event deadline, pay close attention to how each shop explains its schedule and dependencies. If you’ll be operating far from the builder, make sure you understand how service will work. If your menu depends on equipment running simultaneously, ask how that setup will be tested.</p>
        <p>Before you put down a deposit, make sure your agreement covers:</p>
        <ul className="guide-checklist">
          {[
            'The specific vehicle or trailer and who supplies it.',
            'The approved layout, equipment list, and installation scope.',
            'The price, allowances, exclusions, and payment milestones.',
            'How changes are priced and approved, including schedule changes.',
            'The expected start, completion, and delivery dates, plus what those dates depend on.',
            'Who handles plan submissions, inspections, and any corrections.',
            'What’s tested at handoff and how any open items will be documented.',
            'Warranty coverage, service contacts, and how to request repairs.',
            'Deposit, cancellation, and refund terms.',
          ].map(item => <li key={item}><span aria-hidden="true">□</span>{item}</li>)}
        </ul>
        <p><strong>Ready to talk to builders?</strong> Write your one-page brief, shortlist shops that have completed work like yours, and send each one the same brief. When the quotes come back, bring them to the same scope before deciding which shop you want to work with.</p>
        <p><a href="/#builder-results">Browse food truck and trailer builders</a></p>
      </GuideSection>
    </article>

    <style jsx global>{`
      .buyer-guide { max-width: 50rem; margin: 0 auto; line-height: 1.65; }
      .buyer-guide h1, .buyer-guide h2 { line-height: 1.2; }
      .buyer-guide h1 { font-size: clamp(2rem, 5vw, 3.25rem); }
      .buyer-guide section { margin-top: 2.75rem; scroll-margin-top: 6rem; }
      .buyer-guide nav, .buyer-guide blockquote {
        margin: 1.5rem 0; padding: 1rem 1.25rem; background: #edf6f4;
        color: #192e33; border-radius: .5rem;
      }
      .buyer-guide nav h2 { margin-top: 0; }
      .buyer-guide nav ul { margin-bottom: 0; }
      .buyer-guide a { text-decoration: underline; text-underline-offset: .2em; }
      .buyer-guide li + li { margin-top: .35rem; }
      .buyer-guide .guide-table {
        max-width: 100%; overflow-x: auto; margin: 1rem 0;
        border: 1px solid #c5d3d0; border-radius: .5rem;
      }
      .buyer-guide table { border-collapse: collapse; width: 100%; font-size: .95rem; }
      .buyer-guide th, .buyer-guide td {
        padding: .65rem; border-bottom: 1px solid #c5d3d0; text-align: left;
        vertical-align: top; overflow-wrap: anywhere;
      }
      .buyer-guide thead { background: #214448; color: white; }
      .buyer-guide tbody tr:last-child > * { border-bottom: 0; }
      .buyer-guide .guide-total { background: #edf6f4; color: #192e33; font-weight: 700; }
      .buyer-guide .guide-checklist { list-style: none; padding-left: 0; }
      .buyer-guide .guide-checklist li { display: flex; gap: .6rem; }
      @media (max-width: 440px) {
        .buyer-guide th, .buyer-guide td { padding: .45rem; }
        .buyer-guide table { font-size: .875rem; }
      }
    `}</style>
  </>;
}
