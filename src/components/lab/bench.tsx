import dynamic from 'next/dynamic';
import type { Dictionary } from '@/i18n';
import type { LocaleCode } from '@/lib/constants';
import type { SimulationKey } from '@/lib/simulations';

// Each bench is its own chunk: an experiment page loads only the bench it uses.
const PendulumLab = dynamic(() => import('@/components/meridian/story/pendulum-lab').then((m) => m.PendulumLab));
const ZeroShadowLab = dynamic(() => import('@/components/meridian/story/zero-shadow-lab').then((m) => m.ZeroShadowLab));
const RefractionBench = dynamic(() => import('./benches/refraction-bench').then((m) => m.RefractionBench));
const OhmBench = dynamic(() => import('./benches/ohm-bench').then((m) => m.OhmBench));

/** Renders the developer-maintained bench registered under `simulation` with localised labels. */
export function Bench({ simulation, locale, dict }: { simulation: SimulationKey; locale: LocaleCode; dict: Dictionary }) {
  switch (simulation) {
    case 'pendulum':
      return (
        <PendulumLab
          locale={locale}
          labels={{
            figure: dict['mx.story.pendulum.figure'],
            length: dict['mx.story.pendulum.length'],
            angle: dict['mx.story.pendulum.angle'],
            gravity: dict['mx.story.pendulum.gravity'],
            mass: dict['mx.story.pendulum.mass'],
            bodies: {
              earth: dict['mx.story.pendulum.earth'],
              moon: dict['mx.story.pendulum.moon'],
              mars: dict['mx.story.pendulum.mars'],
              jupiter: dict['mx.story.pendulum.jupiter'],
            },
            light: dict['mx.story.pendulum.light'],
            heavy: dict['mx.story.pendulum.heavy'],
            play: dict['mx.story.pendulum.play'],
            pause: dict['mx.story.pendulum.pause'],
            period: dict['mx.story.pendulum.period'],
            periodHelp: dict['mx.story.pendulum.periodHelp'],
            perMinute: dict['mx.story.pendulum.perMinute'],
            massNote: dict['mx.story.pendulum.massNote'],
            formula: dict['mx.story.pendulum.formula'],
            dragHint: dict['mx.story.pendulum.dragHint'],
            largeAngle: dict['mx.story.pendulum.largeAngle'],
            seconds: dict['mx.story.pendulum.seconds'],
            metres: dict['mx.story.pendulum.metres'],
          }}
        />
      );
    case 'zero-shadow':
      return (
        <ZeroShadowLab
          locale={locale}
          labels={{
            figure: dict['mx.story.shadow.figure'],
            date: dict['mx.story.shadow.date'],
            elevation: dict['mx.story.shadow.elevation'],
            length: dict['mx.story.shadow.length'],
            declination: dict['mx.story.shadow.declination'],
            north: dict['mx.story.shadow.north'],
            south: dict['mx.story.shadow.south'],
            none: dict['mx.story.shadow.none'],
            first: dict['mx.story.shadow.first'],
            second: dict['mx.story.shadow.second'],
            june: dict['mx.story.shadow.june'],
            december: dict['mx.story.shadow.december'],
            jumpTo: dict['mx.story.shadow.jumpTo'],
            note: dict['mx.story.shadow.note'],
            metres: dict['mx.story.pendulum.metres'],
            northShort: dict['mx.story.shadow.northShort'],
            southShort: dict['mx.story.shadow.southShort'],
          }}
        />
      );
    case 'refraction':
      return (
        <RefractionBench
          locale={locale}
          labels={{
            figure: dict['lab.bench.refraction.figure'],
            incidence: dict['lab.bench.refraction.incidence'],
            upper: dict['lab.bench.refraction.upper'],
            lower: dict['lab.bench.refraction.lower'],
            swap: dict['lab.bench.refraction.swap'],
            refracted: dict['lab.bench.refraction.refracted'],
            critical: dict['lab.bench.refraction.critical'],
            noCritical: dict['lab.bench.refraction.noCritical'],
            reflected: dict['lab.bench.refraction.reflected'],
            tir: dict['lab.bench.refraction.tir'],
            tirNote: dict['lab.bench.refraction.tirNote'],
            normal: dict['lab.bench.refraction.normal'],
            note: dict['lab.bench.refraction.note'],
            media: {
              air: dict['lab.bench.refraction.air'],
              water: dict['lab.bench.refraction.water'],
              glass: dict['lab.bench.refraction.glass'],
              diamond: dict['lab.bench.refraction.diamond'],
            },
          }}
        />
      );
    case 'ohms-law':
      return (
        <OhmBench
          locale={locale}
          labels={{
            figure: dict['lab.bench.ohm.figure'],
            graph: dict['lab.bench.ohm.graph'],
            voltage: dict['lab.bench.ohm.voltage'],
            resistance: dict['lab.bench.ohm.resistance'],
            current: dict['lab.bench.ohm.current'],
            power: dict['lab.bench.ohm.power'],
            overheat: dict['lab.bench.ohm.overheat'],
            note: dict['lab.bench.ohm.note'],
            battery: dict['lab.bench.ohm.battery'],
            resistor: dict['lab.bench.ohm.resistor'],
            ammeter: dict['lab.bench.ohm.ammeter'],
          }}
        />
      );
  }
}
