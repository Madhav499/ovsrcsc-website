/**
 * Starter experiments for the Science Lab, one for each interactive bench.
 *
 *   npm run experiments:seed               # creates missing experiments as DRAFTS
 *   npm run experiments:seed -- --publish  # local testing only: publish them
 *
 * Never overwrites an experiment that already exists (matched by slug), so
 * editors' changes are safe. The texts are general science written for the
 * site; staff should review them in Admin → Science Lab before publishing.
 * Gujarati and Hindi versions are produced by the translation service from
 * the admin (Translations → translate all) once it is configured.
 */
import { PrismaClient, type ContentStatus } from '@prisma/client';

const db = new PrismaClient();
const publish = process.argv.includes('--publish');

interface Seed {
  slug: string;
  category: string;
  simulation: string;
  level: string;
  durationMinutes: number;
  sortOrder: number;
  featured?: boolean;
  related: string[];
  title: string;
  summary: string;
  overview: string;
  principle: string;
  materials: string[];
  safety: string;
  procedure: string[];
  observations: string;
  explanation: string;
  conclusion: string;
}

const SEEDS: Seed[] = [
  {
    slug: 'simple-pendulum',
    category: 'physics',
    simulation: 'pendulum',
    level: 'introductory',
    durationMinutes: 30,
    sortOrder: 10,
    featured: true,
    related: ['zero-shadow-day', 'refraction-of-light'],
    title: 'What sets the rhythm of a pendulum?',
    summary:
      'Time a simple pendulum and discover that its swing depends on its length and on gravity — not on the weight of the bob.',
    overview:
      'A pendulum is a weight hung from a fixed point that swings back and forth. Galileo noticed that each swing takes the same time, an observation that later made accurate pendulum clocks possible.\n\nIn this experiment you change one thing at a time — the length of the thread, the size of the swing and the mass of the bob — and measure how long one complete swing, the period, takes.',
    principle:
      'For small swings, the period T of a simple pendulum depends only on its length L and the acceleration due to gravity g:\n\nT = 2π √(L / g)\n\nThe mass of the bob does not appear in the formula. Making the pendulum four times longer doubles its period, and a pendulum of the same length swings more slowly on the Moon, where gravity is weaker.',
    materials: [
      'A stand with a clamp, or a fixed hook',
      'Thin, strong thread about 1.5 m long',
      'Two bobs of different mass, for example a small metal ball and a heavier one',
      'A stopwatch or phone timer',
      'A metre scale',
      'A protractor',
    ],
    safety:
      'Make sure the stand is stable and the bob cannot hit anyone. Keep the swing small and clear the space around the pendulum before releasing it.',
    procedure: [
      'Tie the bob to the thread and fix the thread in the clamp. Measure from the point of suspension to the centre of the bob and set this length to 100 cm.',
      'Pull the bob aside to about 10°, checking with the protractor, and release it gently without pushing.',
      'Start the stopwatch as the bob passes its lowest point and count 20 complete swings (there and back). Stop the watch.',
      'Divide the time by 20 to find the period. Repeat twice more and take the average.',
      'Repeat with lengths of 25 cm, 50 cm and 150 cm, keeping the starting angle at about 10°.',
      'Set the length back to 100 cm, change to the heavier bob and measure the period again.',
      'Record the results in a table: length, time for 20 swings, period.',
    ],
    observations:
      'Longer pendulums swing more slowly, but not in proportion to their length: a pendulum four times as long takes about twice as long for each swing.\n\nChanging the mass of the bob leaves the period practically unchanged. A 100 cm pendulum has a period close to 2 seconds.',
    explanation:
      'Gravity pulls the bob back towards its lowest point. A heavier bob feels a larger pull, but it also needs a larger force to speed up by the same amount; the two effects cancel, so the mass does not change the period.\n\nWith a longer thread the bob travels along a wider arc while the restoring pull is gentler, so each swing takes longer. The formula T = 2π√(L/g) holds well for swings smaller than about 15°; larger swings take slightly longer.',
    conclusion:
      'The period of a simple pendulum depends on its length and on gravity, not on the mass of the bob. Measuring T and L even lets you calculate gravity: g = 4π²L / T².',
  },
  {
    slug: 'zero-shadow-day',
    category: 'astronomy',
    simulation: 'zero-shadow',
    level: 'introductory',
    durationMinutes: 20,
    sortOrder: 20,
    related: ['simple-pendulum'],
    title: 'The day your shadow disappears',
    summary:
      'Twice a year the noon Sun passes directly overhead in Rajkot and upright objects cast no shadow. Find out why — and when.',
    overview:
      'Places between the Tropic of Cancer (about 23.4° N) and the Tropic of Capricorn see the Sun exactly overhead at noon on two days each year: their Zero Shadow Days. Rajkot, at about 22.3° N, lies just inside the Tropic of Cancer.\n\nYou will predict the dates with the interactive bench and then check them outdoors with a vertical stick.',
    principle:
      "The Sun's declination — its angle north or south of the celestial equator — changes through the year, from about +23.4° in June to about −23.4° in December. At local noon, the Sun's angle from the vertical (its zenith distance) equals the difference between your latitude and the Sun's declination.\n\nWhen the declination equals the latitude, the zenith distance is zero: the Sun is directly overhead and a vertical object casts no shadow.",
    materials: [
      'A straight stick, pipe or pencil',
      'A plumb line or spirit level to set the stick exactly upright',
      'A flat, sunny spot',
      'A clock and the time of local noon for your town',
      'Chalk to mark the shadow',
    ],
    safety: 'Never look directly at the Sun, even briefly. Watch the shadow on the ground, not the Sun.',
    procedure: [
      'Use the bench below to find the two dates on which the noon Sun is overhead at Rajkot.',
      'On a sunny day, stand the stick upright on level ground and check it with the plumb line.',
      'Find the time of local noon, when the Sun is highest. In Rajkot this is later than 12:00 Indian Standard Time, because Rajkot lies well west of the meridian that sets IST.',
      "Around local noon, mark the end of the stick's shadow every few minutes and note the shortest shadow.",
      'Repeat on several days before and after the predicted date and compare the shortest shadow of each day.',
    ],
    observations:
      'For most of the year the noon shadow in Rajkot points north, because the Sun stays south of overhead. Near the Zero Shadow Days the shadow shrinks almost to nothing. Between the two days, in late June, it points slightly south.',
    explanation:
      "Earth's axis is tilted by about 23.4° to the plane of its orbit. As Earth travels around the Sun, the latitude at which the noon Sun is overhead moves between the two tropics. It crosses Rajkot's latitude once while moving north, in early June, and once while moving south, in early July.",
    conclusion:
      "Zero Shadow Days happen only between the tropics, on dates set by the latitude. The shadow of a vertical stick turns a simple observation into a measurement of the Sun's position.",
  },
  {
    slug: 'refraction-of-light',
    category: 'physics',
    simulation: 'refraction',
    level: 'intermediate',
    durationMinutes: 40,
    sortOrder: 30,
    related: ['simple-pendulum', 'ohms-law'],
    title: 'Bending light: refraction and total internal reflection',
    summary:
      'Send a ray of light into glass, measure how much it bends — then find the angle at which light can no longer escape.',
    overview:
      'A pencil standing in a glass of water looks broken at the surface. The pencil is straight; the light coming from it changes direction as it leaves the water.\n\nIn this experiment you trace rays of light through a glass block, measure the angles and test Snell’s law. Then you look for total internal reflection, the effect that makes optical fibres work.',
    principle:
      "Light travels more slowly in glass or water than in air. When it crosses a boundary at an angle, it changes direction. Angles are measured from the normal — a line at right angles to the surface — and follow Snell's law:\n\nn₁ sin θ₁ = n₂ sin θ₂\n\nwhere n is the refractive index of each medium (air ≈ 1.00, water ≈ 1.33, glass ≈ 1.5). Going from a denser to a less dense medium there is a critical angle beyond which no light leaves: all of it is reflected back inside.",
    materials: [
      'A rectangular glass block, and a semicircular block if available',
      'A ray box, or a low-power laser pointer (class 1 or 2)',
      'White paper on a drawing board',
      'Pins',
      'A protractor and ruler',
      'A sharp pencil',
    ],
    safety:
      "Never shine a laser into anyone's eyes and do not look along the beam. Use only a low-power laser pointer, under supervision. Handle glass blocks carefully: chipped edges can be sharp.",
    procedure: [
      'Place the glass block on the white paper and trace its outline.',
      'Draw a normal at a point on one long side, then draw incident rays at 20°, 30°, 40°, 50° and 60° to it.',
      'Shine the ray along each incident line in turn and mark where it leaves the far side of the block with two pins or dots.',
      'Remove the block, join the points to draw the ray inside the glass, and measure the angle of refraction for each angle of incidence.',
      'Calculate sin θ₁ ÷ sin θ₂ for each pair of angles. It should be nearly the same every time: the refractive index of the glass.',
      'With a semicircular block, aim the ray through the curved side at the centre of the flat face. Increase the angle until the ray no longer comes out, and measure this critical angle.',
    ],
    observations:
      'Light bends towards the normal as it enters the glass and away from the normal as it leaves. The ratio sin θ₁ ÷ sin θ₂ stays almost constant, at about 1.5 for ordinary glass.\n\nInside the semicircular block, beyond about 42° the ray no longer leaves the flat face: it is reflected back as brightly as from a mirror.',
    explanation:
      'The ratio of the sines equals the ratio of the speeds of light in the two materials, so it is constant for a given pair. Some light is always reflected at the boundary, and the reflected share grows as the angle increases. Beyond the critical angle, Snell’s law would need sin θ₂ to be greater than 1, which is impossible — so all the light is reflected. This total internal reflection keeps light inside optical fibres and gives cut diamonds their sparkle.',
    conclusion:
      'Refraction follows Snell’s law, n₁ sin θ₁ = n₂ sin θ₂. When light tries to leave a denser medium at more than the critical angle, it is totally internally reflected.',
  },
  {
    slug: 'ohms-law',
    category: 'electronics',
    simulation: 'ohms-law',
    level: 'intermediate',
    durationMinutes: 40,
    sortOrder: 40,
    related: ['refraction-of-light'],
    title: "Ohm's law: how current depends on voltage",
    summary:
      'Build a simple circuit, change the voltage and measure the current to discover the rule behind every electrical circuit.',
    overview:
      'Every electrical device draws a current that depends on the voltage across it and on its resistance. In 1827 Georg Simon Ohm showed that, for many conductors, these three quantities are linked by a simple rule.\n\nYou will measure the current through a resistor at several voltages, plot a graph and work out the resistance.',
    principle:
      'For a metal conductor at constant temperature, the current I through it is proportional to the voltage V across it. The constant of proportionality defines its resistance R:\n\nV = I × R\n\nVoltage is measured in volts (V), current in amperes (A) and resistance in ohms (Ω). A graph of current against voltage for such a conductor is a straight line through the origin; the steeper the line, the smaller the resistance.',
    materials: [
      'A battery holder with four 1.5 V cells, or a low-voltage DC supply (up to 6 V)',
      'Resistors of 220 Ω, 470 Ω and 1 kΩ (¼ W)',
      'An ammeter, or a multimeter set to measure current (mA)',
      'A voltmeter, or a second multimeter',
      'Connecting wires with crocodile clips',
      'A switch',
    ],
    safety:
      'Use only cells or a low-voltage supply — never mains electricity. Open the switch between readings. Connect the ammeter in series and the voltmeter in parallel: an ammeter connected straight across the supply can be damaged.',
    procedure: [
      'Connect the cells, switch, ammeter and 220 Ω resistor in a single loop (in series).',
      'Connect the voltmeter across the resistor (in parallel with it).',
      'Start with one cell. Close the switch, read the voltmeter and the ammeter, then open the switch.',
      'Add the cells one at a time and take readings at each voltage.',
      'Plot current (up the side) against voltage (along the bottom) and draw the best straight line through the points.',
      'Calculate R = V ÷ I for each reading and compare it with the value marked on the resistor.',
      'Repeat with the 470 Ω and 1 kΩ resistors and compare the slopes of the lines.',
    ],
    observations:
      'The points lie close to a straight line through the origin: doubling the voltage doubles the current. A larger resistance gives a flatter line — less current for the same voltage. The calculated resistance agrees with the marked value within the resistor’s tolerance, often ±5%.',
    explanation:
      'The voltage pushes electric charge around the circuit and the resistor opposes the flow. For a metal at a steady temperature this opposition is the same at every voltage, so current and voltage rise together in proportion. The electrical energy becomes heat in the resistor at a rate P = V × I; that is why resistors have a power rating. Some components, such as a filament lamp (whose resistance rises as it heats up) or a diode, do not obey Ohm’s law, and their graphs are curved.',
    conclusion:
      'For a resistor at constant temperature, current is proportional to voltage: V = I × R. The slope of the current–voltage graph is 1 ÷ R.',
  },
];

async function main() {
  const categories = new Map((await db.experimentCategory.findMany()).map((category) => [category.slug, category.id]));
  const created: string[] = [];
  for (const seed of SEEDS) {
    if (await db.experiment.findUnique({ where: { slug: seed.slug }, select: { id: true } })) {
      console.log(`skip   ${seed.slug} (already exists)`);
      continue;
    }
    const categoryId = categories.get(seed.category);
    if (!categoryId) throw new Error(`Missing subject "${seed.category}" — run the migrations first.`);
    const status: ContentStatus = publish ? 'PUBLISHED' : 'DRAFT';
    await db.experiment.create({
      data: {
        slug: seed.slug,
        status,
        categoryId,
        simulation: seed.simulation,
        level: seed.level,
        durationMinutes: seed.durationMinutes,
        sortOrder: seed.sortOrder,
        featured: Boolean(seed.featured),
        publishedAt: publish ? new Date() : null,
        translations: {
          create: {
            locale: 'EN',
            title: seed.title,
            summary: seed.summary,
            overview: seed.overview,
            principle: seed.principle,
            materials: seed.materials.join('\n'),
            safety: seed.safety,
            procedure: seed.procedure.join('\n'),
            observations: seed.observations,
            explanation: seed.explanation,
            conclusion: seed.conclusion,
          },
        },
      },
    });
    created.push(seed.slug);
    console.log(`create ${seed.slug} (${status})`);
  }
  // Related links, once all exist (only for experiments created by this run).
  for (const seed of SEEDS.filter((item) => created.includes(item.slug))) {
    const related = await db.experiment.findMany({ where: { slug: { in: seed.related } }, select: { id: true } });
    await db.experiment.update({ where: { slug: seed.slug }, data: { related: { connect: related } } });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
