import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/blocks";

export const metadata: Metadata = { title: "Size guide", description: "How to measure yourself for native wear, and what each size covers." };

const HOW = [
  ["Neck", "Around the base of the neck, with one finger under the tape."],
  ["Chest", "Around the fullest part, under the arms, with the tape level at the back."],
  ["Waist", "Around the point where you wear your trousers."],
  ["Hips", "Around the fullest part, with your feet together."],
  ["Shoulder", "Across the back, from the edge of one shoulder to the other."],
  ["Sleeve", "From the edge of the shoulder to where you want the sleeve to end."],
  ["Top length", "From the highest point of the shoulder down to where the top should stop."],
  ["Trouser length", "From the waist, down the outside of the leg, to the top of the shoe."],
  ["Thigh", "Around the fullest part of one thigh."],
  ["Height", "Barefoot against a wall, from the floor to the top of the head."],
];
// Body measurements in inches. Starting values: confirm against the tailor's own chart.
const SIZES = [["S", "36–38", "30–32", "37–39"], ["M", "39–41", "33–35", "40–42"], ["L", "42–44", "36–38", "43–45"], ["XL", "45–47", "39–41", "46–48"], ["2XL", "48–50", "42–44", "49–51"], ["3XL", "51–53", "45–47", "52–54"]];
const cm = (range: string) => range.split("–").map((n) => Math.round(Number(n) * 2.54)).join("–");

export default function SizeGuide() {
  return (
    <>
      <PageHero title="Size guide" text="Find your standard size, or take your own measurements and we will sew to them.">
        <Link href="/booking" className="btn">Book a fitting</Link>
      </PageHero>
      <div className="wrap guide">
        <section>
          <h2>Standard sizes</h2>
          <p className="muted">These are body measurements, not the garment. Between two sizes, take the larger one.</p>
          <div className="table"><table>
            <thead><tr><th scope="col">Size</th><th scope="col">Chest</th><th scope="col">Waist</th><th scope="col">Hips</th></tr></thead>
            <tbody>{SIZES.map(([size, ...m]) => <tr key={size}><th scope="row">{size}</th>{m.map((v, i) => <td key={i}>{v}″ <small>({cm(v)} cm)</small></td>)}</tr>)}</tbody>
          </table></div>
        </section>
        <section className="section">
          <h2>How to measure</h2>
          <p className="muted">Measure over light clothing. Keep the tape snug, not tight. It is easier with someone helping.</p>
          <dl className="measure-list">{HOW.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        </section>
      </div>
    </>
  );
}
