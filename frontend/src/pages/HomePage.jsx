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
        <h1>See waste.<br /><span>Say something.</span><br />Get it cleared.</h1>
        <p className="hero-description">A simple way to report uncollected waste, keep up with the response, and help make every street a better place to live.</p>
        <div className="hero-actions"><Link className="button button-primary button-large" to={reportLink}>Report a waste issue <span>↗</span></Link><Link className="button button-soft button-large" to={trackLink}>Track a report <span>→</span></Link></div>
        <div className="hero-note"><span className="avatar-stack"><i>R</i><i>M</i><i>A</i></span><span>Good neighborhoods grow when everyone pitches in.</span></div>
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

    <section className="section-wrap how-section"><div className="section-heading"><span className="eyebrow">A small step makes a difference</span><h2>Three steps to a cleaner street.</h2><p>Getting an issue to the right people should be easy.</p></div>
      <div className="steps-grid">{[['01', 'Spot it', 'Found an overflowing bin or a pile left behind? Take a quick photo.'], ['02', 'Pin it', 'Add a few details and mark the location on the map.'], ['03', 'Follow it', 'Track updates while your local team works on a fix.']].map(([number, title, copy]) => <article className="step-card" key={number}><span className="step-number">{number}</span><div className="step-line" /><h3>{title}</h3><p>{copy}</p></article>)}</div>
    </section>

    <section className="feature-band"><div className="section-wrap"><div className="feature-heading"><div><span className="eyebrow">One shared goal</span><h2>Make the good work<br />visible.</h2></div><p>Bring citizens and municipal teams onto the same page, with useful information from the street to the service desk.</p></div><div className="feature-grid">{features.map(([icon, title, copy]) => <article className="feature-card" key={title}><span className="feature-icon">{icon}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></div></section>

    <section className="closing-cta"><div><span className="eyebrow">Your block, your voice</span><h2>Let’s look after the places we share.</h2><p>One clear report can help a whole neighborhood breathe easier.</p></div><Link to={reportLink} className="button button-light button-large">Make a report <span>↗</span></Link></section>
  </>;
}
