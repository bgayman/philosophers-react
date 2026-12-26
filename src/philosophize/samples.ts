import type { Mode } from './requests';

// Starting points, for a visitor who doesn't know what to type.
// The same inputs the model evaluation set uses (PhilosophersServer scripts/distill/build_eval.py), less its
// prompt-injection case, so each is known to rewrite well.
export const samples: Record<Mode, string[]> = {
  rewrite: [
    'I forgot my charger at home and my phone is at 4%.',
    'Should I return the shopping cart even though it is raining?',
    'The Wi-Fi went out right as I joined the Zoom call.',
    'I hit snooze three times and skipped the gym.',
    'This iced coffee costs eight dollars.',
    'The burger looked much better in the menu photo.',
    'I ate half a pizza at midnight and now I regret it.',
    'I’m pretty sure I locked the front door, but I want to check again.',
    'She left me on read for six hours.',
    'I told my boss I was stuck in traffic when I was still in bed.',
    'I folded all the laundry and somehow the hamper is full again.',
    'My friend says ‘literally’ when he means ‘figuratively.’',
    'Someone cut me off in traffic and didn’t even wave.',
    'This minimalist luxury hotel charges forty dollars for valet parking.',
    'Everyone at dinner asked me when I’m planning to settle down.',
    'My smartwatch just scolded me for sitting too long.',
    'My flight got delayed three hours because of a thunderstorm.',
    'The weather app said 0% chance of rain, so I left my umbrella.',
    'I bought the new gadget and stopped caring about it two days later.',
    'Nobody read the policy; everyone just clicked ‘I Agree.’',
    'The harder I try to fall asleep, the more awake I feel.',
    'My roommate never washes his dishes until someone asks.',
    'Everyone at the concert watched the band through their phone screens.',
    'I keep editing my email to sound polite enough to be taken seriously.',
    'The office gave us a pizza party instead of a raise.',
    'I stayed up late trying to debug a stubborn formula in my spreadsheet.',
    'Monday again.',
    'Lowkey this brunch spot is mid ngl.',
    'I spent forty minutes scrolling through streaming menus trying to pick a movie, got overwhelmed by all the choices, and ended up rewatching the same sitcom episode I’ve already seen twelve times while half-looking at my phone.',
  ],
  symposium: [
    'Is it ever right to tell a comforting lie?',
    'Can AI truly create art, or only imitate it?',
    'Does a meaningless universe make us freer or lonelier?',
    'How do we know the sun will rise tomorrow?',
    'What does it actually mean to live a good life?',
    'Does society make humans better or corrupt them?',
    'Should automation eliminate human work?',
    'Does history move toward progress, or only repeat human folly?',
    'Is self-discipline liberation or internalized control?',
    'Is human nature discovered or invented?',
    'Should we plan our lives carefully or yield to the simplicity of the moment?',
    'Is social media just a new shadow on the cave wall?',
    'Can politics ever remain honest and still succeed?',
    'Is anxiety a mistake of reason or the price of freedom?',
    'Are the deepest philosophical problems real, or just traps of language?',
    'Should morality protect the vulnerable or celebrate strength?',
    'Is hope a virtue or a distraction?',
    'Do manners civilize us or turn us into hypocrites?',
    'Can someone truly free themselves using the language of their oppressor?',
  ],
};

/** Another sample for the mode: any but the one already in the box, so a second tap always changes it. */
export function another(mode: Mode, current: string, random = Math.random) {
  const rest = samples[mode].filter(sample => sample !== current);
  return rest[Math.min(rest.length - 1, Math.floor(random() * rest.length))];
}
