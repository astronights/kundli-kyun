import { Footer } from './Footer.tsx';
import { Toran } from './ornaments.tsx';
import { Why } from './Why.tsx';

export function Home() {
  return (
    <>
      <Toran />
      <main className="home">
        <h1>Kundli Kyun</h1>
        <p className="hindi" lang="hi">कुंडली क्यूँ?</p>
        <p className="pitch">Kundli matching that tells you why.</p>
        <div className="modes">
          <a className="button gold" href="/match">Match two kundlis</a>
          <a className="button plain" href="/kundli">See one kundli</a>
        </div>
        <a className="more" href="/sample">See a sample match</a>
        <section className="example" aria-labelledby="example">
          <h2 id="example">Every answer shows its reason</h2>
          <div className="statement">
            <p><strong>Bhakoot, 0 of 7.</strong> Ananya and Rohan lose all seven points here.</p>
            <Why about="Bhakoot, 0 of 7">
              <p>Ananya’s Moon is in Sagittarius and Rohan’s is in Cancer. Those signs are 6th and 8th from each other, a distance that scores nothing.</p>
            </Why>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
