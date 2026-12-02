// For YouTubers, streamers and TikTokers: what a creator code is and how to
// ask for one. Applying is an email (nothing is stored by the site); the owner
// makes each code by hand on the Sales page (server/creators.ts, Terms 5.12).
// Keep the numbers in step with Terms 5.12 and CREATOR_PERCENT / CREATOR_MONTHS.

import { Mascot } from '../components/Mascot';
import { Link } from '../router';
import { PLAY_URL } from '../config';
import { CREATOR_INVITE_COINS, INVITE_DAYS, INVITE_MATCHES } from '../../../src/shop/rewards';

const PERCENT = 10;
const MONTHS = 12;

const APPLY_SUBJECT = 'Creator code application';
const APPLY_BODY = [
  'Hi TardiGeddon team,',
  '',
  "I'd like a creator code.",
  '',
  'My name:',
  'Where I post (links to my channels):',
  'Roughly how many followers or subscribers:',
  'The code I would like (3 to 16 letters and numbers):',
  'My TardiGeddon account email (if I have one):',
  '',
  'Thanks!',
].join('\n');
const APPLY_HREF = `mailto:support@tardigeddon.com?subject=${encodeURIComponent(APPLY_SUBJECT)}&body=${encodeURIComponent(APPLY_BODY)}`;

export function Creators() {
  return (
    <div className="page promo-page">
      <h1 className="display section-title">Become a TardiGeddon creator</h1>
      <p className="lead">
        Make videos, streams or TikToks? Get your own creator code. Your audience gets free coins and looks nobody else can
        get, and you earn a share of what they spend.
      </p>

      <section className="promo-card paper" aria-labelledby="creator-what">
        <Mascot className="promo-mascot" color={0xe04848} hat="superfan" label="A tardigrade wearing the Superfan cap" />
        <div className="promo-body">
          <h2 id="creator-what" className="display">
            Your own creator code
          </h2>
          <ul>
            <li>
              <strong>Your viewers get {CREATOR_INVITE_COINS} free coins</strong> and the <strong>Superfan pack</strong>: the
              Superfan cap, the Spotlight aim and the Fanfare explosion. The pack is never sold.
            </li>
            <li>
              <strong>
                You get {PERCENT}% of what they spend on coins for {MONTHS} months
              </strong>{' '}
              after they join, counted on what reaches us after VAT and the app store’s or payment fees, and paid monthly.
              It comes out of our share, so it costs them nothing extra.
            </li>
            <li>
              <strong>A ⭐ creator badge</strong> beside your name, including in online games, and the creator medal emblem.
            </li>
            <li>Your account page shows how many players joined with your code and what you’ve earned.</li>
          </ul>
          <p className="page-cta" style={{ textAlign: 'left', marginTop: 8 }}>
            <a className="btn btn-play" href={APPLY_HREF}>
              Apply by email
            </a>
          </p>
        </div>
      </section>

      <section className="paper guide-section" aria-labelledby="creator-how">
        <h2 id="creator-how" className="display">
          How it works
        </h2>
        <ol className="steps">
          <li>
            <strong>Apply.</strong> Press <a href={APPLY_HREF}>Apply by email</a> (or write to{' '}
            <a href="mailto:support@tardigeddon.com">support@tardigeddon.com</a>) with links to your channels and the code
            you’d like.
          </li>
          <li>
            <strong>We get back to you.</strong> We look at every application. If it’s a fit, we send you our short creator
            agreement.
          </li>
          <li>
            <strong>Get your code.</strong> We make your code and link it to your TardiGeddon account, so your badge and
            earnings show up there.
          </li>
          <li>
            <strong>Share it.</strong> Viewers type your code where a friend’s code goes, within {INVITE_DAYS} days of making
            their account. Once they’ve confirmed their email and played {INVITE_MATCHES} matches, their reward arrives.
          </li>
        </ol>
      </section>

      <section className="paper guide-section" aria-labelledby="creator-ask">
        <h2 id="creator-ask" className="display">
          What we ask
        </h2>
        <ul>
          <li>Tell your audience you earn from your code (for example “#ad” or “I get a share if you use my code”).</li>
          <li>Don’t sell your code, and don’t use it with extra accounts or bots.</li>
          <li>
            Keep it friendly: our <Link to="/legal/community-guidelines">Community Guidelines</Link> apply to anything you
            make about the game.
          </li>
        </ul>
        <p>
          Channels of any size can apply. You’re welcome to stream and post TardiGeddon without a code too: screenshots,
          the trailer and logos are in the <Link to="/press">press kit</Link>. The full rules for creator codes are in our{' '}
          <Link to="/legal/terms-of-service">Terms of Service</Link> (Section 5.12).
        </p>
      </section>

      <p className="page-cta">
        <a className="btn btn-play btn-huge" href={APPLY_HREF}>
          Apply now
        </a>
      </p>
      <p style={{ textAlign: 'center' }}>
        Haven’t played yet? <a href={PLAY_URL}>Try the game</a>: it’s free.
      </p>
    </div>
  );
}
