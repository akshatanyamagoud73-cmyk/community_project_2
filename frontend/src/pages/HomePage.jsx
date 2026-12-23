import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const features = [
  ['⌖', 'Pinpoint the problem', 'Share a photo and location so the right team knows exactly where to go.'],
  ['↗', 'Follow every update', 'See your report move from submission to collection, with a response from your city.'],
  ['◎', 'See the bigger picture', 'Explore reports across the community and help spot areas that need attention.'],
];

export default function HomePage() {
  const { user } = useAuth();
  const reportLink = user ? '/report' : '/login';
  const trackLink = user ? (user.role === 'admin' ? '/admin' : '/track') : '/login';
  return <>
    <section className="hero-section"><div className="hero-inner">
      <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> A cleaner neighborhood starts here</span>
        <h1>Cleaner Streets<br /><span>Start With You.</span></h1>
        <p className="hero-tagline">Report. Track. Resolve.</p>
        <p className="hero-description">Report uncollected garbage in your neighbourhood, track complaint progress and help build a cleaner, healthier community.</p>
        <div className="hero-actions"><Link className="button button-primary button-large" to={reportLink}>Report uncollected waste <span>↗</span></Link><Link className="button button-soft button-large" to={trackLink}>Track a report <span>→</span></Link></div>
        <div className="hero-note"><span className="avatar-stack"><i>R</i><i>M</i><i>A</i></span><span>One clear report helps your local team respond.</span></div>
      </div>
      <div className="hero-art" aria-label="Illustration of a clean neighborhood">
        <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
        <div className="art-sun" /><div className="art-cloud cloud-one">☁</div><div className="art-cloud cloud-two">☁</div>
        <div className="art-hill hill-back" /><div className="art-hill hill-front" />
        <div className="art-house"><div className="house-roof" /><div className="house-body"><div className="house-window" /><div className="house-door" /></div></div>
        <div className="art-tree tree-one"><i /><b /></div><div className="art-tree tree-two"><i /><b /></div>
        <div className="art-bin"><i /><b /><span>✳</span></div><div className="art-leaf leaf-one">✦</div><div className="art-leaf leaf-two">✧</div>
        <div className="art-label"><span>✳</span><div><b>Cleaner streets</b><small>are a team effort</small></div></div>
        <div className="art-card"><span className="art-card-icon">✓</span><div><b>Report received</b><small>Your community is on it</small></div></div>
      </div>
    </div><div className="hero-bottom"><span>MADE FOR EVERY NEIGHBORHOOD</span><span>NOTICE <i>·</i> REPORT <i>·</i> RESOLVE</span></div></section>

    <section className="section-wrap how-section"><div className="section-heading"><span className="eyebrow">A small step makes a difference</span><h2>Report it, pin it, follow it.</h2><p>Every report includes the details a collection team needs to find the issue.</p></div>
      <div className="steps-grid">{[['01', 'Describe it', 'Give the waste a short title and choose the closest category.'], ['02', 'Add a photo and pin', 'Upload a clear photo, capture GPS, or choose the spot on the map.'], ['03', 'Follow the update', 'Use your report ID to see the status and any municipal response.']].map(([number, title, copy]) => <article className="step-card" key={number}><span className="step-number">{number}</span><div className="step-line" /><h3>{title}</h3><p>{copy}</p></article>)}</div>
    </section>

    <section className="feature-band"><div className="section-wrap"><div className="feature-heading"><div><span className="eyebrow">One shared goal</span><h2>Everything in one<br />clear place.</h2></div><p>Residents can send a report and follow it. Municipal teams can review the queue, post an update, and change its status.</p></div><div className="feature-grid">{features.map(([icon, title, copy]) => <article className="feature-card" key={title}><span className="feature-icon">{icon}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>

    <section className="audience-section"><div className="section-wrap"><div className="section-heading"><span className="eyebrow">Built for the whole community</span><h2>One shared map. Two useful views.</h2><p>Citizens and municipal teams can work from the same report details.</p></div><div className="audience-grid"><article className="audience-card"><span className="audience-icon">⌖</span><div><span className="form-kicker">FOR RESIDENTS</span><h3>Make a useful report.</h3><p>Share the photo, location, and a short description. Find your reports later by their ID.</p><Link to={reportLink} className="text-link">Report a waste issue <span>→</span></Link></div></article><article className="audience-card"><span className="audience-icon">▤</span><div><span className="form-kicker">FOR MUNICIPAL TEAMS</span><h3>Keep the response visible.</h3><p>Filter reports, view the location, set the status, and leave a response for the reporter.</p><Link to={trackLink} className="text-link">View report progress <span>→</span></Link></div></article></div></div></section>

    <section className="section-wrap faq-section"><div className="faq-heading"><span className="eyebrow">Good to know</span><h2>Questions about your report?</h2><p>Here’s what happens after you share an issue.</p></div><div className="faq-list"><details><summary>What if I can’t use GPS?</summary><p>Click the map to place the pin yourself, then enter a recognizable area or street address.</p></details><details><summary>Who can see the photo and location?</summary><p>Report details, the photo, and the location are shown on the community map. Your name, email, and phone number are kept off that public view.</p></details><details><summary>How do I follow the collection update?</summary><p>Sign in, open My reports, and select a report to see its status timeline and any response from the municipal team.</p></details><details><summary>What does each status mean?</summary><p>Submitted and Pending reports are waiting for review. In Progress means the team is working on it. Resolved means it was marked complete. Rejected reports include a response when one is available.</p></details></div></section>

    <section className="closing-cta"><div><span className="eyebrow">Your block, your voice</span><h2>Let’s look after the places we share.</h2><p>One clear report can help a whole neighborhood breathe easier.</p></div><Link to={reportLink} className="button button-light button-large">Make a report <span>↗</span></Link></section>
  </>;
}
