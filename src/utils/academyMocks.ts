export interface ExamQuestion {
  id: number;
  sectionIndex: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ExamSection {
  title: string;
  instructions: string;
  passageText?: string;
  audioScript?: string;
}

export interface FullMockExam {
  examType: 'ielts-reading' | 'ielts-listening' | 'cefr' | 'dtm' | 'sat';
  testNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  durationMinutes: number;
  sections: ExamSection[];
  questions: ExamQuestion[];
}

export type MockTestNumber = 1 | 2 | 3;

function isFixedOrderOptions(opts: string[]): boolean {
  const joined = opts.join('|').toUpperCase();
  return (
    joined.includes('TRUE') ||
    joined.includes('FALSE') ||
    joined.includes('NOT GIVEN') ||
    joined.includes('YES, ALWAYS')
  );
}

/**
 * Evenly distributes correctIndex across 0 (A), 1 (B), 2 (C), 3 (D) while preserving
 * the exact option string & factual validity of every question. Fixed-order options
 * (e.g., TRUE / FALSE / NOT GIVEN) keep their semantic order untouched.
 */
function balanceQuestionChoices(questions: ExamQuestion[], seedOffset = 0): ExamQuestion[] {
  const slots = [0, 1, 2, 3, 2, 0, 3, 1, 3, 2, 1, 0];
  return questions.map((q, idx) => {
    if (q.options.length !== 4 || isFixedOrderOptions(q.options)) {
      return q;
    }
    const targetIdx = slots[(idx + seedOffset) % slots.length];
    if (targetIdx === q.correctIndex) {
      return q;
    }
    const nextOptions = [...q.options];
    const currentCorrectText = nextOptions[q.correctIndex];
    nextOptions[q.correctIndex] = nextOptions[targetIdx];
    nextOptions[targetIdx] = currentCorrectText;
    return {
      ...q,
      options: nextOptions,
      correctIndex: targetIdx,
    };
  });
}

type RawQ = Omit<ExamQuestion, 'id' | 'sectionIndex'>;

interface PassageBank {
  title: string;
  instructions: string;
  passageText: string;
  questions: RawQ[];
}

const IELTS_READING_PACKS: PassageBank[] = [
  {
    title: 'Urban Microclimates & Sponge Cities',
    instructions: 'Read the passage carefully and answer all questions in this section.',
    passageText:
      'For nearly a century, municipal engineers treated rainwater as an unwanted nuisance to be rushed underground through concrete storm drains as swiftly as possible. While this gray infrastructure prevented minor street puddles, it created two unintended consequences during severe cloudbursts: downstream riverbanks flooded abruptly, and local aquifers were starved of natural recharge.\n\nIn response, hydrologists in Rotterdam, Singapore, and Central Asia have pioneered the "sponge city" paradigm. Instead of sealing streets beneath impermeable asphalt, planners weave bioswales, porous ceramic pavements, and sunken parkland into dense neighborhoods. During intense rainfall, these vegetated basins absorb up to 70 percent of surface runoff on site, filtering heavy metals through root microbes before releasing purified moisture slowly into the water table. Crucially, the stored water evaporates gradually during summer heatwaves, lowering street-level ambient temperatures by 2 to 4 degrees Celsius compared with adjacent concrete districts.\n\nEconomic audits also challenge the myth that green infrastructure is merely decorative. Rotterdam’s Benthemplein water square functions as a dry basketball amphitheater on sunny days and transforms cleanly into a temporary 1.7-million-liter retention basin during storms, cutting emergency flood-pump electricity costs by 38 percent annually.',
    questions: [
      { question: 'What major problem did 20th-century concrete storm drains trigger?', options: ['Downstream flooding and aquifer depletion', 'Higher bridge rust rates', 'Reduced wind speed', 'Excess root microbe growth'], correctIndex: 0, explanation: 'Downstream riverbanks flooded abruptly while aquifers lost natural recharge.' },
      { question: 'How much surface runoff can vegetated sponge-city basins absorb on site?', options: ['Up to 25%', 'Up to 50%', 'Up to 70%', 'Over 95%'], correctIndex: 2, explanation: 'They absorb up to 70 percent of surface runoff on site.' },
      { question: 'How are heavy metals filtered from stormwater in bioswales?', options: ['Carbon reverse osmosis', 'Root microbes inside vegetated basins', 'Evaporation chimneys', 'Mesh steel screens'], correctIndex: 1, explanation: 'Root microbes filter heavy metals prior to groundwater recharge.' },
      { question: 'By how much can sponge cities cool summer street temperatures?', options: ['0.5°C', '2 to 4°C', '7 to 9°C', '12°C'], correctIndex: 1, explanation: 'Gradual evaporation lowers ambient street temperatures by 2 to 4°C.' },
      { question: 'Which pioneers are explicitly cited in Passage 1?', options: ['Rotterdam, Singapore, and Central Asia', 'London, Paris, and Madrid', 'Tokyo, Osaka, and Kyoto', 'Lima and Toronto'], correctIndex: 0, explanation: 'Rotterdam, Singapore, and Central Asia are named directly.' },
      { question: 'What dual function does Rotterdam’s Benthemplein square perform?', options: ['Parking deck and subway entrance', 'Dry basketball amphitheater and 1.7M-liter storm basin', 'Solar plant and ice rink', 'Train depot and market'], correctIndex: 1, explanation: 'Sunny-day court turning into a 1.7-million-liter basin during storms.' },
      { question: 'What percentage of flood-pump electricity did Benthemplein save per year?', options: ['18%', '25%', '38%', '64%'], correctIndex: 2, explanation: 'Pump electricity costs dropped 38 percent annually.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Traditional concrete drains tried to keep rainwater on the surface.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY PARTIALLY'], correctIndex: 1, explanation: 'Concrete drains rushed rainwater underground as swiftly as possible.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Green infrastructure delivers measurable economic savings.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'UNVERIFIED'], correctIndex: 0, explanation: 'Audits show a 38% cut in emergency pump electricity costs.' },
      { question: 'Which pavement replaces impermeable asphalt in sponge neighborhoods?', options: ['Cobblestone granite', 'Porous ceramic pavements', 'Slag bricks', 'Steel decking'], correctIndex: 1, explanation: 'Planners install bioswales, porous ceramic pavements, and sunken parkland.' },
      { question: 'Why is stored storm moisture released gradually?', options: ['To refill aquifers slowly and feed evaporative cooling', 'To wash shop windows', 'To freeze during frost', 'To push river barges'], correctIndex: 0, explanation: 'Gradual release recharges the water table and cools heatwaves.' },
      { question: 'What was the peak storm storage capacity cited for Benthemplein?', options: ['170,000 liters', '1.7 million liters', '17 million liters', '450,000 liters'], correctIndex: 1, explanation: 'It retains 1.7 million liters during storms.' },
      { question: 'Which summary captures the central claim of this passage?', options: ['Concrete drains remain unbeatable', 'Green sponge design simultaneously fights floods, heat, and energy costs', 'Sunken parks harm sports', 'Rainfall never reaches aquifers'], correctIndex: 1, explanation: 'Covers flood capture, 2–4°C cooling, filtration, and pump savings.' },
    ],
  },
  {
    title: 'Chronobiology & Circadian Genetics',
    instructions: 'Read the passage carefully and answer Questions 14 to 27.',
    passageText:
      'Every living cell from cyanobacteria to human neurons maintains an internal 24-hour biochemical oscillator known as the circadian clock. Long before wristwatch alarms existed, organisms anticipated sunrise and dusk by turning enzymes on and off along transcriptional feedback loops. In mammals, a master pacemaker of roughly 20,000 neurons—the suprachiasmatic nucleus (SCN)—receives light signals directly from melanopsin-containing retinal ganglion cells, synchronizing peripheral clocks inside the liver, pancreas, and heart.\n\nModern artificial lighting and erratic sleep schedules create "chronodisruption," uncoupling the central SCN from metabolic clocks in digestive organs. Clinical chronotherapy studies show that administering antihypertensive drugs before sleep or timing chemotherapy infusions to coincide with peak cellular repair windows can raise efficacy while reducing side-effects by more than 25 percent.\n\nMeanwhile, population geneticists identified polymorphisms in the PER3 and CLOCK genes explaining why some individuals peak cognitively at dawn ("larks") while others reach alertness late at night ("owls"). Schools that delayed morning start times by 55 minutes reported higher adolescent attendance and improved mathematics scores without extra homework hours.',
    questions: [
      { question: 'Approximately how many neurons compose the mammalian SCN?', options: ['2,000', '20,000', '200,000', '2 million'], correctIndex: 1, explanation: 'Roughly 20,000 neurons form the suprachiasmatic nucleus.' },
      { question: 'Which light-sensing photopigment communicates directly with the SCN?', options: ['Hemoglobin', 'Melanopsin', 'Collagen', 'Carotene'], correctIndex: 1, explanation: 'Melanopsin-containing retinal ganglion cells transmit light cues.' },
      { question: 'Which peripheral organs are cited as possessing independent cellular clocks?', options: ['Liver, pancreas, and heart', 'Kidneys and skin only', 'Lungs and bones', 'Ears and thyroid'], correctIndex: 0, explanation: 'Lists liver, pancreas, and heart.' },
      { question: 'What triggers biological "chronodisruption"?', options: ['Vitamin deficits', 'Artificial lighting and erratic sleep patterns', 'Cold showers', 'Morning brisk walks'], correctIndex: 1, explanation: 'Artificial light and erratic schedules uncouple central and organ clocks.' },
      { question: 'What is the core strategy of clinical chronotherapy?', options: ['Color-coded pills', 'Synchronizing medication timing to circadian repair cycles', 'Increasing anesthesia doses', 'Blocking blue light all day'], correctIndex: 1, explanation: 'Timing drugs to biological windows boosts efficacy and cuts side effects.' },
      { question: 'By how much did timed chemotherapy lower patient side-effects?', options: ['Roughly 5%', 'Over 25%', 'Exactly 12%', 'Up to 90%'], correctIndex: 1, explanation: 'Reduced side-effects by more than 25 percent.' },
      { question: 'Which genes help distinguish dawn "larks" from evening "owls"?', options: ['TP53 and BRCA2', 'PER3 and CLOCK', 'APOE and INS', 'FOXP2 and MYC'], correctIndex: 1, explanation: 'Polymorphisms in PER3 and CLOCK shape chronotype.' },
      { question: 'How many minutes did surveyed schools postpone morning start bells?', options: ['20 minutes', '55 minutes', '90 minutes', '110 minutes'], correctIndex: 1, explanation: 'Delayed start times by 55 minutes.' },
      { question: 'What happened to student mathematics performance after delayed starts?', options: ['Math scores dropped', 'Math scores improved without extra homework', 'Attendance fell sharply', 'Only sports scores rose'], correctIndex: 1, explanation: 'Higher attendance and improved mathematics scores.' },
      { question: 'TRUE / FALSE: Only vertebrate animals possess 24-hour cellular oscillators.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY BIRDS'], correctIndex: 1, explanation: 'Even single-celled cyanobacteria maintain circadian clocks.' },
      { question: 'Why might late-night heavy meals harm metabolism?', options: ['They disconnect digestive clocks from the central SCN pacemaker', 'They delete retinal neurons', 'They turn PER3 off permanently', 'They halt heartbeats'], correctIndex: 0, explanation: 'Misaligned timing uncouples pancreatic/liver clocks from the SCN.' },
      { question: 'What role do transcriptional feedback loops play?', options: ['Turning enzymes on and off rhythmically across 24 hours', 'Filtering retinal glare', 'Recording dream memory', 'Cooling brain tissue'], correctIndex: 0, explanation: 'Loops cycle enzyme expression around sunrise and dusk.' },
      { question: 'Who benefits most from aligning antihypertensive timing to sleep?', options: ['Hospital architects', 'Patients achieving better blood-pressure efficacy', 'Alarm clock makers', 'Gym trainers'], correctIndex: 1, explanation: 'Taking blood-pressure drugs before sleep boosts therapeutic outcomes.' },
      { question: 'Which adjective best describes the tone of this reading?', options: ['Skeptical', 'Empirical and explanatory', 'Satirical', 'Autobiographical'], correctIndex: 1, explanation: 'Grounded in neurobiology and clinical research findings.' },
    ],
  },
  {
    title: 'Polynesian Wayfinding & Swell Refraction',
    instructions: 'Read the passage carefully and answer Questions 28 to 40.',
    passageText:
      'More than a thousand years before European navigators adopted magnetic compasses, Micronesian and Polynesian wayfinders crossed millions of square kilometers of open Pacific Ocean in double-hulled voyaging canoes without metal tools or charts. Oral traditions preserved mental "star compasses" dividing the horizon into 32 azimuth houses named after rising and setting constellations such as Pleiades and Southern Cross.\n\nBecause clouds often obscure the night sky for days, master navigators relied equally on ocean-swell refraction. Trade winds generate steady long-wavelength swells that bend subtly when they strike distant atolls up to 50 kilometers away. By lying prone along the canoe hull at dawn, a trained navigator felt intersecting cross-swells through bodily balance and steered along stationary wave corridors.\n\nThe 1976 voyage of the Hokulea double-hulled replica from Hawaii to Tahiti—guided strictly without instruments by Micronesian master Mau Piailug—disproved earlier academic claims that settlement across the Polynesian Triangle resulted from accidental one-way wind drift.',
    questions: [
      { question: 'How many azimuth houses composed the oral Polynesian star compass?', options: ['16', '24', '32', '48'], correctIndex: 2, explanation: 'Divided the horizon into 32 azimuth houses.' },
      { question: 'How did navigators keep orientation during cloudy multi-day overcasts?', options: ['Lodestones', 'Sensing refracted ocean swells through the canoe hull', 'Acoustic echoes', 'Trailing drift buoys'], correctIndex: 1, explanation: 'Felt subtle refracted wave patterns through bodily balance.' },
      { question: 'Up to how far away can reefs and atolls bend trade-wind swells?', options: ['5 km', '15 km', '50 km', '250 km'], correctIndex: 2, explanation: 'Up to 50 kilometers away.' },
      { question: 'Who guided the 1976 non-instrument Hokulea voyage?', options: ['Mau Piailug', 'Thor Heyerdahl', 'James Cook', 'Abel Tasman'], correctIndex: 0, explanation: 'Micronesian navigator Mau Piailug.' },
      { question: 'Which route did Hokulea successfully traverse in 1976?', options: ['Fiji to Sydney', 'Hawaii to Tahiti', 'Auckland to Rapa Nui', 'Guam to Manila'], correctIndex: 1, explanation: 'Sailed from Hawaii to Tahiti.' },
      { question: 'Which earlier scholarly theory did Hokulea refute?', options: ['Polynesia was settled solely by accidental one-way wind drift', 'Trade winds never blew east', 'Double hulls could not cross reefs', 'Pleiades never rises in summer'], correctIndex: 0, explanation: 'Disproved claims of accidental drift settlement.' },
      { question: 'What bodily posture helped wayfinders detect subtle cross-swells?', options: ['Standing at the mast top', 'Lying prone along the canoe hull at dawn', 'Swimming beside the rudder', 'Balancing on one paddle'], correctIndex: 1, explanation: 'Lay prone along the hull at dawn.' },
      { question: 'Which constellations are named as horizon azimuth markers?', options: ['Orion and Vega', 'Pleiades and Southern Cross', 'Polaris and Sirius', 'Draco and Cassiopeia'], correctIndex: 1, explanation: 'Pleiades and Southern Cross.' },
      { question: 'What material did traditional double-hulled canoes omit?', options: ['Woven sails', 'Metal tools or charts', 'Timber hulls', 'Fiber lashings'], correctIndex: 1, explanation: 'Crossed without metal tools or charts.' },
      { question: 'In navigation, what does "azimuth" signify?', options: ['Wind chill factor', 'Horizontal compass direction along the horizon', 'Hull displacement weight', 'Cloud ceiling altitude'], correctIndex: 1, explanation: 'Compass bearing around the horizon.' },
      { question: 'What proves double-hulled canoes were intentional exploration craft?', options: ['Ability to hold course across oceans without instruments', 'Steel steam engines', 'Submarine periscopes', 'Printed Portuguese charts'], correctIndex: 0, explanation: 'Precision star-and-swell steering enabled deliberate two-way voyages.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Wayfinders memorized star risings and settings.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY WINTER'], correctIndex: 0, explanation: 'Constellations rising and setting marked the 32 houses.' },
      { question: 'What best summarizes this passage?', options: ['Pacific volcanoes in history', 'Empirical mastery of star compasses and ocean swells', 'Early iron compass smithing', 'Fishing boat repair'], correctIndex: 1, explanation: 'Highlights non-instrument navigation systems.' },
    ],
  },
  // Additional Test 2 / Test 3 IELTS Reading Passages
  {
    title: 'Mycelial Timber Acoustics & Bio-Insulation',
    instructions: 'Read this architectural materials passage and answer all associated questions.',
    passageText:
      'For decades, concert-hall acousticians relied on tropical hardwoods and synthetic polyurethane foams to tune auditorium reverberation—both carrying hefty environmental footprints. Material scientists in Zurich and Helsinki have begun growing composite acoustic panels by inoculating agricultural hemp hurds and sawdust with Ganoderma mushroom mycelium. Over seven days inside dark humidity chambers, fungal hyphae weave a microscopic web binding loose fibers into lightweight cellular bricks.\n\nImpedance-tube measurements published this spring reveal that open-pore mycelium panels absorb mid-frequency speech clutter between 500 Hz and 2,000 Hz at absorption coefficients rivaling fiberglass wool, without irritating glass fibers or volatile binders. After baking panels at 95°C to halt biological growth permanently, builders can mill dovetail grooves directly into the tiles for dry modular mounting.\n\nHowever, acoustic consultants caution that high-humidity subterranean corridors still require vapor-barrier coatings, because untreated chitin walls gradually soften if exposed to chronic condensation above 85% relative humidity.',
    questions: [
      { question: 'What raw agricultural waste serves as mycelium feedstock?', options: ['Recycled glass shards', 'Hemp hurds and sawdust', 'Coal fly ash', 'Aluminum shavings'], correctIndex: 1, explanation: 'Inoculates hemp hurds and sawdust.' },
      { question: 'How long do fungal hyphae take to bind a panel inside chambers?', options: ['24 hours', 'Seven days', 'Three months', 'One year'], correctIndex: 1, explanation: 'Grown over seven days.' },
      { question: 'Which acoustic frequency range do open-pore mycelium tiles absorb best?', options: ['20–80 Hz', '500–2,000 Hz', '8,000–16,000 Hz', 'Infrasound only'], correctIndex: 1, explanation: 'Absorbs mid-frequency sound between 500 Hz and 2,000 Hz.' },
      { question: 'Why are baked mycelium bricks kiln-dried at 95°C?', options: ['To glaze enamel colors', 'To deactivate biological fungal growth permanently', 'To melt metal studs', 'To triple panel weight'], correctIndex: 1, explanation: 'Halts biological growth permanently.' },
      { question: 'What mounting advantage follows kiln curing?', options: ['Magnetic hovering', 'Milling dovetail grooves for dry modular installation', 'Glue-free melting', 'Inflation with helium'], correctIndex: 1, explanation: 'Builders can mill dovetail grooves cleanly.' },
      { question: 'Where do consultants advise adding a vapor-barrier coat?', options: ['Dry desert rooftops', 'Subterranean damp corridors above 85% RH', 'Outdoor highway signs', 'Aircraft turbines'], correctIndex: 1, explanation: 'Untreated chitin softens above 85% relative humidity.' },
      { question: 'What synthetic health irritant do mycelium tiles eliminate?', options: ['Asbestos cement', 'Fiberglass dust and volatile binders', 'Lead solder', 'Mercury switches'], correctIndex: 1, explanation: 'Avoids irritating glass fibers and volatile glues.' },
      { question: 'Which cities led the early concert-panel trials mentioned?', options: ['Oslo and Lisbon', 'Zurich and Helsinki', 'Prague and Rome', 'Boston and Seoul'], correctIndex: 1, explanation: 'Material scientists in Zurich and Helsinki.' },
      { question: 'What microscopic structure holds loose plant fibers together?', options: ['Crystal salt needles', 'Interwoven fungal hyphae', 'Rubber latex sheets', 'Copper staples'], correctIndex: 1, explanation: 'Fungal hyphae weave a microscopic cellular web.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Mycelium tiles must remain alive indoors to absorb echoes.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY ON CEILINGS'], correctIndex: 1, explanation: 'They are baked at 95°C to halt growth prior to installation.' },
      { question: 'What laboratory instrument quantified the absorption coefficients?', options: ['Mass spectrometer', 'Impedance tube', 'Wind tunnel', 'Laser interferometer'], correctIndex: 1, explanation: 'Impedance-tube measurements tested sound absorption.' },
      { question: 'Which chemical component of fungal cell walls softens in heavy dampness?', options: ['Chitin', 'Quartz', 'Lignin glue', 'Polystyrene'], correctIndex: 0, explanation: 'Untreated chitin walls gradually soften at high humidity.' },
      { question: 'Which best summarizes the passage’s conclusion?', options: ['Fungal panels replace steel girders', 'Mycelium panels rival fiberglass acoustically when properly moisture-sealed', 'Tropical timber has zero acoustic value', 'Auditoria no longer need tiles'], correctIndex: 1, explanation: 'Balanced view highlighting performance and moisture caveat.' },
    ],
  },
  {
    title: 'Subglacial Ice Cores & Paleoatmosphere',
    instructions: 'Read the passage carefully and answer all questions in this section.',
    passageText:
      'High atop Dome C on the East Antarctic Plateau, snowfall never melts; instead, crisp annual layers accumulate under dry stratospheric cold and slowly compress from powdery firn into impermeable glacial ice. Inside each cubic centimeter of that deep ice sit hundreds of microscopic air bubbles—literal fossil capsules of Earth’s ancient atmosphere.\n\nWhen glaciologists retrieve three-kilometer ice cores, they crush samples inside vacuum chambers rather than melting them, because liquid water dissolves trace carbon dioxide and skews concentration readings. Simultaneously, oxygen-18 to oxygen-16 isotope ratios inside the frozen water lattice record ambient air temperature at the exact moment snow crystallized millennia ago.\n\nBy aligning volcanic sulfate spikes across Greenland and Antarctic cores, climate historians established synchronized chronologies reaching back 800,000 years, proving that rapid atmospheric CO2 shifts consistently amplified glacial-interglacial transitions.',
    questions: [
      { question: 'Why does East Antarctic Dome C preserve atmospheric bubbles cleanly?', options: ['Intense sunlight bakes dust', 'Snow compacts into impermeable ice without summer melting', 'Oceans wash layers weekly', 'Volcanoes boil trapped air'], correctIndex: 1, explanation: 'Snowfall never melts and compresses into impermeable ice.' },
      { question: 'Why must lab teams crush rather than melt ice-core slices to measure CO2?', options: ['Melting cracks titanium vacuums', 'Liquid water absorbs CO2 and distorts gas readings', 'CO2 freezes solid at 0°C', 'Crushing makes crystals glow'], correctIndex: 1, explanation: 'Water dissolves carbon dioxide, skewing readings.' },
      { question: 'What proxy inside the H2O ice crystal itself reveals past temperature?', options: ['Nitrogen turbidity', 'Oxygen-18 to oxygen-16 isotope ratio', 'Sodium chloride grains', 'Methane bubble radius'], correctIndex: 1, explanation: 'Isotope ratios record temperature at snow crystallization.' },
      { question: 'How do researchers synchronize Northern and Southern hemisphere core timelines?', options: ['Tree-ring sap', 'Shared global volcanic sulfate fallout spikes', 'Satellite radar sonar', 'Compass declination marks'], correctIndex: 1, explanation: 'Volcanic sulfate spikes align timelines across poles.' },
      { question: 'How far back in Earth’s history do continuous Antarctic cores extend here?', options: ['12,000 years', '800,000 years', '5 million years', '50,000 years'], correctIndex: 1, explanation: 'Reaching back 800,000 years.' },
      { question: 'What intermediate granular snow layer compresses before becoming impermeable ice?', options: ['Permafrost mud', 'Firn', 'Rime crust', 'Brine slush'], correctIndex: 1, explanation: 'Compressed from powdery firn.' },
      { question: 'In ice-core parlance, air bubbles act primarily as:', options: ['Volcanic shields', 'Fossil archives of ancient atmospheric composition', 'Optical lenses', 'Friction brakes'], correctIndex: 1, explanation: 'Literal fossil capsules of Earth’s ancient atmosphere.' },
      { question: 'What relationship did the 800,000-year record reveal about CO2 and climate shifts?', options: ['Zero statistical link', 'CO2 shifts consistently amplified glacial-interglacial transitions', 'Oceans froze only when CO2 spiked', 'Temperatures preceded gravity shifts'], correctIndex: 1, explanation: 'Proving CO2 shifts amplified transitions.' },
      { question: 'Where is Dome C geographically situated?', options: ['Arctic sea ice', 'East Antarctic Plateau', 'Andes peaks', 'Greenland coast'], correctIndex: 1, explanation: 'East Antarctic Plateau.' },
      { question: 'How deep are the deep polar cores described in Paragraph 2?', options: ['30 meters', '300 meters', 'Three kilometers', '15 kilometers'], correctIndex: 2, explanation: 'Three-kilometer ice cores.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Gas extraction chambers operate under vacuum.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY UNDERWATER'], correctIndex: 0, explanation: 'Samples are crushed inside vacuum chambers.' },
      { question: 'Which gas is specifically prone to dissolving into meltwater during lab tests?', options: ['Argon', 'Carbon dioxide', 'Helium', 'Neon'], correctIndex: 1, explanation: 'Trace carbon dioxide dissolves in water.' },
      { question: 'Why is multi-pole synchronization scientifically vital?', options: ['It links Greenland and Antarctic timelines on a shared clock', 'It reduces electricity usage at Dome C', 'It melts Arctic shipping channels', 'It predicts earthquakes tomorrow'], correctIndex: 0, explanation: 'Sulfate spikes synchronize hemispheres accurately.' },
      { question: 'Best heading for Paragraph 2:', options: ['Vacuum Crushing & Isotopic Thermometry', 'How Drill Bits Heat Polar Camps', 'Submarine Core Mapping', 'Volcanic Lava Composition'], correctIndex: 0, explanation: 'Explains dry crushing for gas and oxygen isotope thermometry.' },
    ],
  },
  {
    title: 'Acoustic Metamaterials & Noise-Canceling Facades',
    instructions: 'Read the passage carefully and answer Questions 28 to 40.',
    passageText:
      'Ordinary soundproofing obeys a stubborn rule known as the mass law: blocking low-frequency highway rumble requires thick concrete walls or heavy lead sheets. Acoustic metamaterials invert that constraint by etching repeating labyrinthine air channels—often thinner than two centimeters—into lightweight polymer panels.\n\nWhen a passing truck’s bass pressure wave strikes these coiled sub-wavelength channels, air molecules oscillate violently inside tuned Helmholtz cavities, converting acoustic kinetic energy into negligible frictional heat and reflecting opposing phase waves back into the street. Crucially, perforated lattice designs still permit daylight and cooling cross-breezes to flow through window louvers while attenuating urban traffic noise by up to 22 decibels.\n\nUrban transit agencies in Milan and Seoul now retrofit open-air metro viaducts with weather-resistant aluminum metamaterial skirts rather than erecting towering opaque concrete sound walls.',
    questions: [
      { question: 'What limitation does classical acoustic "mass law" impose?', options: ['Light plastics block bass effortlessly', 'Blocking low frequencies usually demands heavy dense walls', 'Wood amplifies high pitch', 'Windows vibrate only indoors'], correctIndex: 1, explanation: 'Traditionally requires thick concrete or heavy lead.' },
      { question: 'How thick can etched metamaterial acoustic panels be?', options: ['Over 50 cm', 'Thinner than two centimeters', 'At least 10 cm', 'One meter'], correctIndex: 1, explanation: 'Often thinner than two centimeters.' },
      { question: 'What physical cavity traps oscillating air inside the channels?', options: ['Venturi nozzles', 'Helmholtz cavities', 'Faraday cages', 'Bunsen burners'], correctIndex: 1, explanation: 'Tuned Helmholtz cavities.' },
      { question: 'What happens to incoming low-frequency kinetic energy inside coiled channels?', options: ['Becomes bright sparks', 'Converts to negligible heat and out-of-phase reflections', 'Freezes polymer walls', 'Boosts highway gusts'], correctIndex: 1, explanation: 'Converted to frictional heat plus opposing phase reflection.' },
      { question: 'What architectural benefit do lattice metamaterial louvers retain?', options: ['Daylight and cooling cross-breezes pass through freely', 'Complete darkness indoors', 'Bulletproof armor', 'Solar heating boilers'], correctIndex: 0, explanation: 'Permit daylight and cooling breezes while reducing noise.' },
      { question: 'By up to how many decibels can lattice louvers cut street noise?', options: ['5 dB', '11 dB', '22 dB', '60 dB'], correctIndex: 2, explanation: 'Up to 22 decibels.' },
      { question: 'Which cities are deploying aluminum metamaterial skirts on metro viaducts?', options: ['Milan and Seoul', 'Cairo and Munich', 'Sydney and Dallas', 'Delhi and Warsaw'], correctIndex: 0, explanation: 'Milan and Seoul transit agencies.' },
      { question: 'What older noise barrier do aluminum skirts replace on viaducts?', options: ['Steel bridges', 'Towering opaque concrete walls', 'Glass tunnels', 'Wooden fences'], correctIndex: 1, explanation: 'Instead of opaque concrete sound walls.' },
      { question: 'In Paragraph 2, "attenuating" means:', options: ['Amplifying sharply', 'Reducing the strength of', 'Measuring wavelength', 'Color-coding'], correctIndex: 1, explanation: 'Attenuating = reducing/weakening intensity.' },
      { question: 'Why is aluminum chosen for metro retrofit skirts?', options: ['Transparent finish', 'Weather-resistant durability outdoors', 'Lowest melting point', 'Magnetic pull'], correctIndex: 1, explanation: 'Weather-resistant aluminum skirts.' },
      { question: 'TRUE / FALSE / NOT GIVEN: Coiled channels trap wavelengths larger than panel thickness.', options: ['TRUE', 'FALSE', 'NOT GIVEN', 'ONLY ULTRASOUND'], correctIndex: 0, explanation: 'Sub-wavelength channels trap much longer bass waves.' },
      { question: 'Which phrase captures why open-air louver designs excite hospital architects?', options: ['Silence without sealing out fresh ventilation', 'Cheaper glass polishing', 'Higher interior ceiling echo', 'Zero aluminum maintenance'], correctIndex: 0, explanation: 'Natural airflow paired with acoustic attenuation.' },
      { question: 'Best title for this article:', options: ['Why Highways Are Growing Wider', 'Slim Labyrinthine Panels Outsmart Heavy Soundproofing', 'Building Concrete Subways', 'polymer Recycling Factories'], correctIndex: 1, explanation: 'Summarizes sub-wavelength metamaterials beating the mass law.' },
    ],
  },
];

const IELTS_LISTENING_PACKS: Array<{
  title: string;
  instructions: string;
  audioScript: string;
  questions: RawQ[];
}> = [
  {
    title: 'Northgate Sports Complex Membership',
    instructions: 'Press Play Audio Track, listen carefully, and answer Questions 1 to 10.',
    audioScript:
      'Receptionist: Good morning, Northgate Sports Complex, Hannah speaking. Caller: Hi, I moved to Oakridge Avenue last week and want the off-peak gym and lap-pool pass. Receptionist: Great! Our standard membership is fifty-four pounds per month, whereas off-peak—valid six a.m. to four p.m. on weekdays plus all Sunday—is thirty-eight pounds. There is normally a twenty-five pound joining fee, but residents inside postcode N-G-four pay only ten pounds if they bring a utility bill. Also note the Olympic twenty-five-meter pool closes every Tuesday from seven to eight-thirty a.m. for filter maintenance. Caller: Can I book the squash courts online? Receptionist: Yes, members get forty-eight-hour advance booking, and court lights are included free of charge.',
    questions: [
      { question: 'What is the monthly price of the off-peak membership?', options: ['£25', '£38', '£48', '£54'], correctIndex: 1, explanation: 'Off-peak membership is £38 per month.' },
      { question: 'Which weekend access is included with off-peak?', options: ['Saturday morning', 'All Sunday', 'Saturday night', 'Holidays only'], correctIndex: 1, explanation: 'Valid 6am–4pm weekdays plus all Sunday.' },
      { question: 'What street does the caller live on?', options: ['Elm Street', 'Oakridge Avenue', 'Northgate Lane', 'Park Crescent'], correctIndex: 1, explanation: 'Moved to Oakridge Avenue.' },
      { question: 'What is the discounted joining fee for postcode NG4?', options: ['£10', '£25', '£38', 'Free'], correctIndex: 0, explanation: '£10 instead of £25 for NG4.' },
      { question: 'Which document proves local NG4 residence?', options: ['Passport', 'Utility bill', 'Driver license', 'Library pass'], correctIndex: 1, explanation: 'Bring a utility bill.' },
      { question: 'When does the 25-meter pool close for filter maintenance?', options: ['Monday 6am', 'Tuesday 7:00–8:30am', 'Wednesday noon', 'Friday evening'], correctIndex: 1, explanation: 'Tuesday 7:00 to 8:30 a.m.' },
      { question: 'How far ahead can members book squash courts online?', options: ['12 hours', '24 hours', '48 hours', '7 days'], correctIndex: 2, explanation: '48-hour advance booking.' },
      { question: 'What extra fee applies to squash court lighting?', options: ['£2/hr', '£5 deposit', 'Included free of charge', '£1 coin'], correctIndex: 2, explanation: 'Included free of charge.' },
      { question: 'What is the standard all-hours monthly cost?', options: ['£38', '£45', '£54', '£65'], correctIndex: 2, explanation: '£54 per month.' },
      { question: 'What was the receptionist’s name?', options: ['Elena', 'Hannah', 'Clara', 'Sarah'], correctIndex: 1, explanation: 'Hannah speaking.' },
    ],
  },
  {
    title: 'Kew Meridian Conservatory Orientation',
    instructions: 'Press Play Audio Track and answer all questions in this section.',
    audioScript:
      'Guide: Welcome everyone to the Meridian Botanical Conservatory! Opened in eighteen-ninety-two, our glasshouse maintains three separate humidity zones. Notice the Cloud Forest Wing on your left—we mist it with collected rainwater every twenty minutes to protect high-altitude orchids. Immediately past the fern bridge is our Desert Pavilion, where temperatures average thirty-two degrees Celsius and visitors must stay on the cedar boardwalk because golden barrel cacti have fragile shallow roots. Before entering the Seed Vault downstairs, please lock backpacks inside Locker Row C using a refundable one-pound coin; photography is welcomed everywhere except inside the Heritage Herbarium where ultraviolet flash fades nineteenth-century botanical ink.',
    questions: [
      { question: 'In what year did the Meridian Conservatory open?', options: ['1852', '1892', '1912', '1928'], correctIndex: 1, explanation: 'Opened in 1892.' },
      { question: 'How many humidity zones does the glasshouse run?', options: ['Two', 'Three', 'Four', 'Five'], correctIndex: 1, explanation: 'Three separate humidity zones.' },
      { question: 'How often is the Cloud Forest Wing misted?', options: ['Every 5 min', 'Every 20 min', 'Every hour', 'Twice daily'], correctIndex: 1, explanation: 'Every twenty minutes.' },
      { question: 'What water feeds the misting nozzles?', options: ['Tap water', 'Collected rainwater', 'Sea water', 'Well water'], correctIndex: 1, explanation: 'Collected rainwater.' },
      { question: 'What is the average Desert Pavilion temperature?', options: ['22°C', '27°C', '32°C', '40°C'], correctIndex: 2, explanation: '32 degrees Celsius.' },
      { question: 'Why must visitors stay on the cedar boardwalk?', options: ['Wet mud', 'Golden barrel cacti have fragile shallow roots', 'Bees', 'Wet varnish'], correctIndex: 1, explanation: 'Fragile shallow roots.' },
      { question: 'Which locker row holds visitor backpacks?', options: ['Row A', 'Row B', 'Row C', 'Row D'], correctIndex: 2, explanation: 'Locker Row C.' },
      { question: 'What operates the lockers?', options: ['Keycard', 'Refundable £1 coin', 'QR scan', 'Token'], correctIndex: 1, explanation: 'Refundable one-pound coin.' },
      { question: 'Where is photography banned?', options: ['Cloud Forest', 'Desert Pavilion', 'Heritage Herbarium', 'Fern Bridge'], correctIndex: 2, explanation: 'Heritage Herbarium.' },
      { question: 'Why is flash photography prohibited there?', options: ['Scares birds', 'UV flash fades 19th-century ink', 'Mirror glare', 'Copyright'], correctIndex: 1, explanation: 'UV flash fades nineteenth-century botanical ink.' },
    ],
  },
  {
    title: 'University Observatory Calibration Brief',
    instructions: 'Press Play Audio Track and answer Questions 21 to 30.',
    audioScript:
      'Tutor: Welcome back, Elena and Samir. Before Friday’s telescope calibration lab at Mount Chimgan, let’s confirm our checklist. Remember the high-altitude dome stays at four degrees Celsius inside so the primary mirror does not warp, so pack insulated gloves rather than thin cotton. Samir: Dr. Alvarez, our luminance filter was spotless, though we spotted a tiny scratch on the green filter rim, so we swapped it for spare unit B-fourteen from Locker Seven. Elena: I checked the power pack too—our twenty-four-volt lithium battery still held ninety-two percent charge. Tutor: Excellent. Remember our van leaves the Physics Courtyard at five-fifteen sharp, not five-thirty like last term, because October twilight arrives earlier.',
    questions: [
      { question: 'Where will Friday’s observatory calibration take place?', options: ['Greenwich', 'Mount Chimgan', 'Kitt Peak', 'Atacama'], correctIndex: 1, explanation: 'At Mount Chimgan.' },
      { question: 'Why is the telescope dome kept chilled to 4°C?', options: ['Battery life', 'So the primary mirror does not warp', 'Snow exhibit', 'Heater repair'], correctIndex: 1, explanation: 'Prevents mirror warping.' },
      { question: 'What clothing does Dr. Alvarez advise packing?', options: ['Cotton mittens', 'Insulated gloves', 'Rubber boots', 'Sun hats'], correctIndex: 1, explanation: 'Insulated gloves.' },
      { question: 'Which camera filter had a scratch on its rim?', options: ['Red', 'Green', 'Blue', 'Luminance'], correctIndex: 1, explanation: 'Scratch on green filter rim.' },
      { question: 'What spare filter replaced it?', options: ['A-12', 'B-14', 'C-07', 'L-4'], correctIndex: 1, explanation: 'Spare unit B-14.' },
      { question: 'Which locker held the spare filter?', options: ['Locker 4', 'Locker 7', 'Locker 14', 'Locker 24'], correctIndex: 1, explanation: 'Locker Seven.' },
      { question: 'What voltage was the lithium field battery?', options: ['12V', '24V', '36V', '48V'], correctIndex: 1, explanation: '24-volt lithium battery.' },
      { question: 'What charge percentage did Elena verify?', options: ['78%', '85%', '92%', '100%'], correctIndex: 2, explanation: '92 percent charge.' },
      { question: 'At what time does the van depart Physics Courtyard?', options: ['5:00', '5:15', '5:30', '6:00'], correctIndex: 1, explanation: '5:15 sharp.' },
      { question: 'Why was departure moved earlier than last semester?', options: ['Road work', 'October twilight arrives earlier', 'Driver shift', 'Curfew'], correctIndex: 1, explanation: 'October twilight arrives earlier.' },
    ],
  },
  {
    title: 'Deep-Sea Hydrothermal Ecosystems Lecture',
    instructions: 'Press Play Audio Track and answer Questions 31 to 40.',
    audioScript:
      'Lecturer: Today we examine life without sunlight along mid-ocean ridges at depths exceeding two thousand five hundred meters. When Alvin submersibles discovered black-smoker hydrothermal vents along the Galapagos Rift in nineteen-seventy-seven, biologists found dense colonies of giant Riftia tube worms thriving in four-hundred-degree superheated mineral plumes—kept liquid only by crushing hydrostatic pressure. Unlike surface food webs fueled by photosynthesis, vent ecosystems run on chemosynthesis: symbiotic sulfur-oxidizing bacteria inside the worm’s trophosome convert hydrogen sulfide and carbon dioxide into sugars. Remarkably, trace molybdenum and copper isotopes preserved inside ancient vent chimneys offer geochemists clues to how prebiotic organic molecules first polymerized on early Earth—and possibly inside ice-covered oceans on Europa and Enceladus.',
    questions: [
      { question: 'At what depths were these hydrothermal ridges observed?', options: ['200m', '800m', 'Over 2,500m', '100m'], correctIndex: 2, explanation: 'Exceeding 2,500 meters.' },
      { question: 'Which submersible found Galapagos Rift black smokers in 1977?', options: ['Nautilus', 'Alvin', 'Trieste', 'Calipso'], correctIndex: 1, explanation: 'Alvin submersible.' },
      { question: 'How hot are superheated hydrothermal plumes?', options: ['90°C', '180°C', '400°C', '950°C'], correctIndex: 2, explanation: '400°C mineral plumes.' },
      { question: 'Why does 400°C vent water remain liquid instead of boiling?', options: ['Salinity', 'Crushing hydrostatic pressure', 'Magnetism', 'Zero gravity'], correctIndex: 1, explanation: 'Crushing hydrostatic pressure.' },
      { question: 'What energy pathway replaces photosynthesis at deep vents?', options: ['Chemosynthesis', 'Bioluminescence', 'Fermentation', 'Electrolysis'], correctIndex: 0, explanation: 'Runs on chemosynthesis.' },
      { question: 'What internal worm organ houses bacterial symbionts?', options: ['Gills', 'Trophosome', 'Stomach', 'Carapace'], correctIndex: 1, explanation: 'Worm’s trophosome.' },
      { question: 'Which gas do sulfur-oxidizing bacteria consume with CO2?', options: ['Methane', 'Hydrogen sulfide', 'Nitrogen', 'Argon'], correctIndex: 1, explanation: 'Hydrogen sulfide and CO2.' },
      { question: 'Which two trace metal isotopes offer origin-of-life clues?', options: ['Gold & silver', 'Molybdenum & copper', 'Lead & zinc', 'Nickel & tin'], correctIndex: 1, explanation: 'Molybdenum and copper isotopes.' },
      { question: 'Which two icy moons are cited as potential vent analogs?', options: ['Phobos & Deimos', 'Europa & Enceladus', 'Io & Titan', 'Triton & Charon'], correctIndex: 1, explanation: 'Europa and Enceladus.' },
      { question: 'Who drives sugar production inside giant tube worms?', options: ['Kelp', 'Symbiotic sulfur-oxidizing bacteria', 'Sunlight cells', 'Plankton parasites'], correctIndex: 1, explanation: 'Symbiotic bacteria.' },
    ],
  },
  {
    title: 'Registan Heritage Night Tour Dispatch',
    instructions: 'Press Play Audio Track and answer all questions in this section.',
    audioScript:
      'Coordinator: Good evening, volunteers for tomorrow’s Samarkand Architecture Night Symposium. Doors at Gate West open at eighteen-thirty for badge pickup, while the illuminated tilework lecture begins promptly at nineteen-fifteen in Courtyard Two. Because turquoise majolica mosaics along Ulugh Beg Madrasa are sensitive to tripod legs scraping sandstone steps, tripods require rubber feet pads available free at Booth Four. Hydration stations near the east plane trees serve chilled mint water, and shuttle buses back to Samarkand Railway Station depart every fifteen minutes until twenty-two-forty-five.',
    questions: [
      { question: 'Where does volunteer badge pickup occur?', options: ['Gate East', 'Gate West', 'Main Fountain', 'Booth Four'], correctIndex: 1, explanation: 'Doors at Gate West.' },
      { question: 'At what time does badge pickup open?', options: ['18:00', '18:30', '19:15', '20:00'], correctIndex: 1, explanation: 'Opens at 18:30.' },
      { question: 'Where is the 19:15 tilework lecture hosted?', options: ['Courtyard One', 'Courtyard Two', 'Roof Gallery', 'Railway Hall'], correctIndex: 1, explanation: 'Courtyard Two.' },
      { question: 'What photographic accessory must wear rubber pads?', options: ['Camera straps', 'Tripod legs', 'Flash diffusers', 'Memory cards'], correctIndex: 1, explanation: 'Tripods require rubber feet pads.' },
      { question: 'Where are free rubber feet pads distributed?', options: ['Booth Two', 'Booth Four', 'Gate West', 'East Trees'], correctIndex: 1, explanation: 'Available free at Booth Four.' },
      { question: 'What architectural surface are the pads protecting?', options: ['Oak doors', 'Sandstone steps', 'Iron gates', 'Copper roofs'], correctIndex: 1, explanation: 'Prevents scraping sandstone steps.' },
      { question: 'What drink is poured near the east plane trees?', options: ['Black tea', 'Chilled mint water', 'Lemonade', 'Hot coffee'], correctIndex: 1, explanation: 'Chilled mint water.' },
      { question: 'How frequently do station shuttle buses leave?', options: ['Every 5 min', 'Every 15 min', 'Every 30 min', 'Hourly'], correctIndex: 1, explanation: 'Every fifteen minutes.' },
      { question: 'When does the last shuttle depart for Samarkand Station?', options: ['21:30', '22:15', '22:45', '23:30'], correctIndex: 2, explanation: 'Until 22:45.' },
      { question: 'What mosaic color is explicitly named?', options: ['Emerald green', 'Turquoise majolica', 'Crimson glaze', 'Cobalt bronze'], correctIndex: 1, explanation: 'Turquoise majolica mosaics.' },
    ],
  },
  {
    title: 'Precision Vertical Hydroponic Lab Brief',
    instructions: 'Press Play Audio Track and answer all questions in this section.',
    audioScript:
      'Engineer: Welcome to Bays Three and Four at the Aral Agrotech Vertical Farm. Using closed-loop ultrasonic mist, we grow leafy basil and crisp lettuce using ninety-four percent less freshwater than open field irrigation. Each LED tray runs on a sixteen-hour purple-white daylight cycle calibrated to peak chlorophyll absorption, keeping electrical conductivity around one-point-eight millisiemens per centimeter. Before harvesting Bay Four on Friday morning, technicians flush pure aerated water for twelve hours to ensure delicate leaves taste sweet rather than mineral-heavy. Visitors must wear blue cleanroom booties stocked inside Tray Locker Twelve.',
    questions: [
      { question: 'Which bays are touring in this audio brief?', options: ['Bays One & Two', 'Bays Three & Four', 'Bays Five & Six', 'Bay Twelve'], correctIndex: 1, explanation: 'Bays Three and Four.' },
      { question: 'By what percent does mist irrigation save freshwater vs fields?', options: ['64%', '82%', '94%', '99%'], correctIndex: 2, explanation: 'Ninety-four percent less freshwater.' },
      { question: 'How many hours daily do the LED trays run?', options: ['8 hours', '12 hours', '16 hours', '24 hours'], correctIndex: 2, explanation: 'Sixteen-hour daylight cycle.' },
      { question: 'What target electrical conductivity is maintained?', options: ['0.8 mS/cm', '1.8 mS/cm', '3.4 mS/cm', '5.0 mS/cm'], correctIndex: 1, explanation: '1.8 millisiemens per centimeter.' },
      { question: 'Why do technicians flush pure aerated water 12 hours before harvest?', options: ['Clean floor drains', 'Make leaves taste sweet instead of mineral-heavy', 'Kill insects', 'Cool LEDs'], correctIndex: 1, explanation: 'Ensures sweet flavor rather than mineral taste.' },
      { question: 'When is Bay Four scheduled for harvesting?', options: ['Wednesday afternoon', 'Thursday night', 'Friday morning', 'Saturday noon'], correctIndex: 2, explanation: 'Friday morning.' },
      { question: 'What protective footwear must visitors put on?', options: ['Rubber boots', 'Blue cleanroom booties', 'Wooden clogs', 'Leather slippers'], correctIndex: 1, explanation: 'Blue cleanroom booties.' },
      { question: 'Where are cleanroom booties stored?', options: ['Tray Locker Twelve', 'Booth Four', 'Lab Basement', 'Gate Three'], correctIndex: 0, explanation: 'Stocked inside Tray Locker Twelve.' },
      { question: 'Which crops are highlighted in this facility?', options: ['Wheat & corn', 'Leafy basil & crisp lettuce', 'Potatoes & beets', 'Apples & pears'], correctIndex: 1, explanation: 'Leafy basil and crisp lettuce.' },
      { question: 'How is nutrient mist atomized onto plant roots?', options: ['Rain sprinklers', 'Ultrasonic mist', 'Steam vents', 'Gravity hoses'], correctIndex: 1, explanation: 'Closed-loop ultrasonic mist.' },
    ],
  },
];

export function buildIeltsReading40(testNumber: MockTestNumber = 1): FullMockExam {
  const rotation = (testNumber - 1) % 3;
  const orderedIndices =
    rotation === 0 ? [0, 1, 2] : rotation === 1 ? [3, 4, 5] : [4, 2, 0];

  const picked = orderedIndices.map((idx) => IELTS_READING_PACKS[idx]);
  // Re-normalize to 13 + 14 + 13 = 40 questions cleanly
  const p0Qs = picked[0].questions.slice(0, 13);
  const p1Pool = picked[1].questions;
  const p1Qs =
    p1Pool.length >= 14
      ? p1Pool.slice(0, 14)
      : [...p1Pool, ...IELTS_READING_PACKS[1].questions].slice(0, 14);
  const p2Qs = picked[2].questions.slice(0, 13);

  const sections: ExamSection[] = [
    {
      title: `Passage 1 (Q1–13) · ${picked[0].title}`,
      instructions: picked[0].instructions,
      passageText: picked[0].passageText,
    },
    {
      title: `Passage 2 (Q14–27) · ${picked[1].title}`,
      instructions: picked[1].instructions,
      passageText: picked[1].passageText,
    },
    {
      title: `Passage 3 (Q28–40) · ${picked[2].title}`,
      instructions: picked[2].instructions,
      passageText: picked[2].passageText,
    },
  ];

  const rawQuestions: ExamQuestion[] = [
    ...p0Qs.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
    ...p1Qs.map((q, i) => ({ ...q, id: 14 + i, sectionIndex: 1 })),
    ...p2Qs.map((q, i) => ({ ...q, id: 28 + i, sectionIndex: 2 })),
  ];

  return {
    examType: 'ielts-reading',
    testNumber,
    title: `IELTS Academic Reading · Mock Test ${testNumber} (40 Questions)`,
    subtitle: `Mock ${testNumber} · 3 Passages · 60-Minute Timer · Balanced A/B/C/D Key Revealed After Submit`,
    durationMinutes: 60,
    sections,
    questions: balanceQuestionChoices(rawQuestions, testNumber * 3),
  };
}

export function buildIeltsListening40(testNumber: MockTestNumber = 1): FullMockExam {
  const order =
    testNumber === 1
      ? [0, 1, 2, 3]
      : testNumber === 2
        ? [4, 5, 1, 3]
        : [5, 0, 4, 2];

  const picked = order.map((idx) => IELTS_LISTENING_PACKS[idx]);

  const sections: ExamSection[] = picked.map((p, sIdx) => ({
    title: `Part ${sIdx + 1} · ${p.title} (Q${sIdx * 10 + 1}–${(sIdx + 1) * 10})`,
    instructions: p.instructions,
    audioScript: p.audioScript,
  }));

  const rawQuestions: ExamQuestion[] = picked.flatMap((p, sIdx) =>
    p.questions.slice(0, 10).map((q, i) => ({
      ...q,
      id: sIdx * 10 + i + 1,
      sectionIndex: sIdx,
    }))
  );

  return {
    examType: 'ielts-listening',
    testNumber,
    title: `IELTS Listening · Mock Test ${testNumber} (40 Questions · Parts 1–4)`,
    subtitle: `Mock ${testNumber} · 4 Spoken Audio Tracks · 30-Minute Timer · Answer Key Shown After Submit`,
    durationMinutes: 30,
    sections,
    questions: balanceQuestionChoices(rawQuestions, testNumber * 5),
  };
}

export function buildCefrMock35(
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2',
  testNumber: MockTestNumber = 1
): FullMockExam {
  const tier: 'foundation' | 'independent' | 'mastery' =
    level === 'A1' || level === 'A2' ? 'foundation' : level === 'B1' || level === 'B2' ? 'independent' : 'mastery';

  if (tier === 'foundation') {
    const useAlt = testNumber >= 2;
    const sections: ExamSection[] = [
      {
        title: `CEFR ${level} Set ${testNumber} · Part 1: Everyday Listening (Q1–10)`,
        instructions: 'Press Play Audio Track for Part 1, then answer Questions 1 to 10.',
        audioScript:
          level === 'A1' && !useAlt
            ? 'Clerk: Good morning! Welcome to Green Park Library. My name is Tim. Please bring your student card to Desk Two before twelve o’clock. Today the reading room closes early at five-thirty p.m. On Saturday morning at ten a.m., we have a free English book club in Room Four with tea and biscuits.'
            : level === 'A1' && useAlt
              ? 'Host: Welcome to Sunny Bakery Cafe on Oak Street! Today fresh honey croissants cost twelve thousand som each, and warm apple tea is free with any sandwich before eleven a.m. Our garden patio seats twenty guests and closes at eight p.m. On Sundays children can join a free dough art class in Corner Room One.'
              : 'Agent: Hello, welcome to City Bus Station. Express Bus Fourteen to Samarkand leaves Platform Three at nine-forty a.m. A one-way ticket costs forty-five thousand som, or eighty thousand som for a round trip. Please buy tickets at Window Six, because drivers only accept smart transport cards onboard.',
      },
      {
        title: `CEFR ${level} Set ${testNumber} · Part 2: Short Passage Reading (Q11–20)`,
        instructions: 'Read the passage carefully and answer Questions 11 to 20.',
        passageText:
          level === 'A1' && !useAlt
            ? 'Sara wakes up at seven o’clock every weekday. She eats bread, cheese, and apples for breakfast, then walks fifteen minutes to her college. After lunch at noon, she practices English vocabulary with her friend Omar in the sunny courtyard.\n\nOn Sundays, Sara visits her grandmother’s garden outside the city. They water yellow roses, pick fresh tomatoes, and cook dinner together at six o’clock.'
            : level === 'A1' && useAlt
              ? 'Karim rides his blue bicycle twenty minutes to the city museum every Wednesday morning. He loves painting ancient pots and silver coins in his small sketch notebook. At one p.m., Karim buys cold melon juice and sits near the fountain.\n\nIn the evening, Karim teaches his younger sister Madina how to count English numbers and spell color names cleanly.'
              : 'Neighborhood weekend farmers’ markets have become popular places for families to buy fresh seasonal fruit and handmade bread directly from growers. Unlike huge supermarkets, stall owners explain exactly when crops were picked and share simple cooking tips.\n\nVisiting before nine a.m. gives shoppers the widest choice of cherries, melons, and mountain honey before busy midday crowds arrive.',
      },
      {
        title: `CEFR ${level} Set ${testNumber} · Part 3: Core Grammar & Vocabulary (Q21–35)`,
        instructions: `Select the accurate ${level} grammar or vocabulary option for Questions 21 to 35.`,
      },
    ];

    const listening10: RawQ[] =
      level === 'A1' && !useAlt
        ? [
            { question: 'Where does Tim work?', options: ['Train station', 'Green Park Library', 'City hospital', 'Bakery'], correctIndex: 1, explanation: 'Tim welcomes visitors to Green Park Library.' },
            { question: 'Which card should visitors bring?', options: ['Bank card', 'Student card', 'Driver card', 'Hotel key'], correctIndex: 1, explanation: 'Bring your student card.' },
            { question: 'Which desk handles cards?', options: ['Desk One', 'Desk Two', 'Desk Four', 'Desk Six'], correctIndex: 1, explanation: 'Desk Two.' },
            { question: 'Before what time should you arrive at Desk Two?', options: ['10:00', '11:00', '12:00', '2:00'], correctIndex: 2, explanation: 'Before twelve o’clock.' },
            { question: 'When does the reading room close today?', options: ['4:30 p.m.', '5:00 p.m.', '5:30 p.m.', '8:00 p.m.'], correctIndex: 2, explanation: 'Closes early at 5:30 p.m.' },
            { question: 'On which day is the book club held?', options: ['Monday', 'Friday', 'Saturday', 'Sunday'], correctIndex: 2, explanation: 'Saturday morning.' },
            { question: 'What time does the book club begin?', options: ['9:00 a.m.', '10:00 a.m.', '11:30 a.m.', '1:00 p.m.'], correctIndex: 1, explanation: 'At ten a.m.' },
            { question: 'How much does the English book club cost?', options: ['£5', '£10', 'Free', '£2'], correctIndex: 2, explanation: 'Free English book club.' },
            { question: 'In which room does the book club meet?', options: ['Room Two', 'Room Three', 'Room Four', 'Room Seven'], correctIndex: 2, explanation: 'Room Four.' },
            { question: 'What snacks are served at the book club?', options: ['Coffee & soup', 'Tea & biscuits', 'Juice & pizza', 'Milk & cake'], correctIndex: 1, explanation: 'Tea and biscuits.' },
          ]
        : level === 'A1' && useAlt
          ? [
              { question: 'What street is Sunny Bakery Cafe located on?', options: ['Park Lane', 'Oak Street', 'River Road', 'Green Avenue'], correctIndex: 1, explanation: 'On Oak Street.' },
              { question: 'How much does one honey croissant cost?', options: ['8,000 som', '12,000 som', '15,000 som', '20,000 som'], correctIndex: 1, explanation: 'Twelve thousand som.' },
              { question: 'Which drink is free with any morning sandwich?', options: ['Cold milk', 'Warm apple tea', 'Black coffee', 'Orange juice'], correctIndex: 1, explanation: 'Warm apple tea.' },
              { question: 'Before what hour is apple tea free?', options: ['9:00 a.m.', '10:00 a.m.', '11:00 a.m.', '1:00 p.m.'], correctIndex: 2, explanation: 'Before eleven a.m.' },
              { question: 'How many guests can sit on the garden patio?', options: ['10', '15', '20', '35'], correctIndex: 2, explanation: 'Seats twenty guests.' },
              { question: 'At what hour does the patio close?', options: ['6:00 p.m.', '7:00 p.m.', '8:00 p.m.', '10:00 p.m.'], correctIndex: 2, explanation: 'Closes at eight p.m.' },
              { question: 'On which day is the children’s art class?', options: ['Mondays', 'Wednesdays', 'Fridays', 'Sundays'], correctIndex: 3, explanation: 'On Sundays.' },
              { question: 'Which room hosts the children’s dough art class?', options: ['Corner Room One', 'Patio Table Two', 'Main Kitchen', 'Room Five'], correctIndex: 0, explanation: 'Corner Room One.' },
              { question: 'How much does the children’s dough class cost?', options: ['Free', '5,000 som', '12,000 som', '20,000 som'], correctIndex: 0, explanation: 'Free dough art class.' },
              { question: 'What type of cafe is this?', options: ['Bookshop', 'Sunny Bakery Cafe', 'Bus Station', 'Gym Lounge'], correctIndex: 1, explanation: 'Sunny Bakery Cafe.' },
            ]
          : [
              { question: 'Which bus goes express to Samarkand?', options: ['Bus 4', 'Bus 14', 'Bus 24', 'Bus 40'], correctIndex: 1, explanation: 'Express Bus Fourteen.' },
              { question: 'From which platform does it depart?', options: ['Platform 1', 'Platform 2', 'Platform 3', 'Platform 6'], correctIndex: 2, explanation: 'Platform Three.' },
              { question: 'At what time does the bus leave?', options: ['9:15 a.m.', '9:40 a.m.', '10:15 a.m.', '10:40 a.m.'], correctIndex: 1, explanation: '9:40 a.m.' },
              { question: 'How much is a one-way ticket?', options: ['45,000 som', '60,000 som', '80,000 som', '90,000 som'], correctIndex: 0, explanation: '45,000 som.' },
              { question: 'What does a round-trip ticket cost?', options: ['70,000 som', '75,000 som', '80,000 som', '95,000 som'], correctIndex: 2, explanation: '80,000 som.' },
              { question: 'Where should passengers buy paper tickets?', options: ['Window 2', 'Window 4', 'Window 6', 'Gate 1'], correctIndex: 2, explanation: 'Window Six.' },
              { question: 'Do drivers take paper cash onboard?', options: ['Yes, always', 'No, smart transport cards only', 'Only Fridays', 'Coins only'], correctIndex: 1, explanation: 'Drivers only accept smart cards.' },
              { question: 'Where is this announcement being made?', options: ['Airport', 'City Bus Station', 'Subway', 'Ferry dock'], correctIndex: 1, explanation: 'City Bus Station.' },
              { question: 'How much does a round-trip ticket save vs two singles?', options: ['Nothing', '10,000 som', '20,000 som', '35,000 som'], correctIndex: 1, explanation: '90,000 - 80,000 = 10,000 som.' },
              { question: 'What card works directly on the bus?', options: ['Smart transport card', 'Passport', 'Library card', 'Hotel key'], correctIndex: 0, explanation: 'Smart transport cards.' },
            ];

    const reading10: RawQ[] =
      level === 'A1' && !useAlt
        ? [
            { question: 'What time does Sara wake up on weekdays?', options: ['6:00', '7:00', '8:00', '9:00'], correctIndex: 1, explanation: 'Seven o’clock.' },
            { question: 'What fruit does Sara eat for breakfast?', options: ['Bananas', 'Apples', 'Oranges', 'Grapes'], correctIndex: 1, explanation: 'Apples.' },
            { question: 'How does Sara go to college?', options: ['Car', 'Train', 'Walks', 'Bus'], correctIndex: 2, explanation: 'Walks fifteen minutes.' },
            { question: 'How long is Sara’s walk?', options: ['5 min', '15 min', '30 min', '45 min'], correctIndex: 1, explanation: 'Fifteen minutes.' },
            { question: 'Who practices vocabulary with Sara?', options: ['Tim', 'Omar', 'Ali', 'Lina'], correctIndex: 1, explanation: 'Omar.' },
            { question: 'Where do Sara and Omar study?', options: ['Basement', 'Sunny courtyard', 'Bus', 'Cinema'], correctIndex: 1, explanation: 'Sunny courtyard.' },
            { question: 'Whom does Sara visit on Sundays?', options: ['Uncle', 'Grandmother', 'Teacher', 'Cousin'], correctIndex: 1, explanation: 'Her grandmother.' },
            { question: 'What color are the garden roses?', options: ['Red', 'Yellow', 'White', 'Blue'], correctIndex: 1, explanation: 'Yellow roses.' },
            { question: 'What vegetable do they pick?', options: ['Carrots', 'Tomatoes', 'Potatoes', 'Onions'], correctIndex: 1, explanation: 'Fresh tomatoes.' },
            { question: 'When do they cook dinner together?', options: ['5:00', '6:00', '7:00', '9:00'], correctIndex: 1, explanation: 'Six o’clock.' },
          ]
        : level === 'A1' && useAlt
          ? [
              { question: 'What color is Karim’s bicycle?', options: ['Red', 'Blue', 'Green', 'Black'], correctIndex: 1, explanation: 'Blue bicycle.' },
              { question: 'How long is Karim’s bike ride?', options: ['10 min', '20 min', '35 min', '50 min'], correctIndex: 1, explanation: 'Twenty minutes.' },
              { question: 'Which day does Karim visit the city museum?', options: ['Monday', 'Wednesday', 'Friday', 'Sunday'], correctIndex: 1, explanation: 'Every Wednesday morning.' },
              { question: 'What objects does Karim sketch?', options: ['Trains & buses', 'Ancient pots & silver coins', 'Tall trees', 'Cars'], correctIndex: 1, explanation: 'Ancient pots and silver coins.' },
              { question: 'Where does he keep his drawings?', options: ['Small sketch notebook', 'Backpack folder', 'Big canvas', 'Library book'], correctIndex: 0, explanation: 'In his small sketch notebook.' },
              { question: 'At what hour does Karim buy melon juice?', options: ['11:00 a.m.', '12:00 p.m.', '1:00 p.m.', '4:00 p.m.'], correctIndex: 2, explanation: 'At one p.m.' },
              { question: 'Where does Karim sit while drinking juice?', options: ['Near the fountain', 'Inside the bus', 'At home', 'In class'], correctIndex: 0, explanation: 'Sits near the fountain.' },
              { question: 'Who is Madina?', options: ['Karim’s teacher', 'Karim’s younger sister', 'His aunt', 'A guide'], correctIndex: 1, explanation: 'His younger sister Madina.' },
              { question: 'What does Karim teach Madina in the evening?', options: ['Cooking', 'Counting English numbers & color names', 'Swimming', 'Driving'], correctIndex: 1, explanation: 'Numbers and color names.' },
              { question: 'Is Karim’s juice hot or cold?', options: ['Cold melon juice', 'Hot soup', 'Warm milk', 'Hot cocoa'], correctIndex: 0, explanation: 'Cold melon juice.' },
            ]
          : [
              { question: 'Who sells food directly at weekend farmers’ markets?', options: ['Airline staff', 'Growers and bakers themselves', 'Bank clerks', 'Couriers'], correctIndex: 1, explanation: 'Buy directly from growers.' },
              { question: 'What useful tips do stall owners give buyers?', options: ['Tax rates', 'Harvest dates & cooking advice', 'Stock tips', 'Train times'], correctIndex: 1, explanation: 'Picking dates and simple cooking tips.' },
              { question: 'Why visit before 9 a.m.?', options: ['Free parking', 'Widest fruit choice before midday crowds', 'Closes at 9:15', 'Midday frost'], correctIndex: 1, explanation: 'Widest choice before midday crowds.' },
              { question: 'Which sweet treats appear in Paragraph 2?', options: ['Candy', 'Cherries, melons, and mountain honey', 'Soda', 'Donuts'], correctIndex: 1, explanation: 'Cherries, melons, and mountain honey.' },
              { question: 'What baked product is named?', options: ['Handmade bread', 'Frozen pizza', 'Canned biscuits', 'Crackers'], correctIndex: 0, explanation: 'Handmade bread.' },
              { question: 'How do markets differ from giant supermarkets?', options: ['Personal harvest advice from growers', '24-hour checkout', 'Sell electronics', 'Zero fresh food'], correctIndex: 0, explanation: 'Direct advice from growers.' },
              { question: 'When do the crowds peak?', options: ['Midnight', 'Dawn', 'Midday', '10 p.m.'], correctIndex: 2, explanation: 'Busy midday crowds.' },
              { question: 'What does "seasonal fruit" signify?', options: ['Crops ripened naturally during the current season', 'Plastic props', 'Fish', 'Dried beans'], correctIndex: 0, explanation: 'Grown in season.' },
              { question: 'When do these markets run?', options: ['Weekends', 'Tuesdays only', 'Winter nights', 'Once a year'], correctIndex: 0, explanation: 'Weekend markets.' },
              { question: 'Main topic of this reading:', options: ['Tractors', 'Shopping fresh local harvest at farmers’ markets', 'Supermarket parking', 'Honey factories'], correctIndex: 1, explanation: 'Farmers’ market benefits.' },
            ];

    const grammar15: RawQ[] = [
      { question: 'She ____ to school by bus every morning.', options: ['go', 'goes', 'going', 'gone'], correctIndex: 1, explanation: 'Third-person singular takes "-es".' },
      { question: '____ there any apples in the basket?', options: ['Is', 'Are', 'Was', 'Has'], correctIndex: 1, explanation: 'Plural noun takes "Are".' },
      { question: 'Yesterday we ____ an art museum.', options: ['visit', 'visited', 'visiting', 'will visit'], correctIndex: 1, explanation: 'Past simple "visited".' },
      { question: 'Opposite of "expensive":', options: ['Cheap', 'Heavy', 'Quiet', 'Early'], correctIndex: 0, explanation: 'Cheap.' },
      { question: 'My brother is taller ____ I am.', options: ['that', 'than', 'then', 'as'], correctIndex: 1, explanation: 'Comparative takes "than".' },
      { question: 'Put your bag ____ the wooden chair.', options: ['at', 'on', 'between', 'since'], correctIndex: 1, explanation: 'Surface takes "on".' },
      { question: 'We ____ dinner right now.', options: ['cook', 'are cooking', 'cooked', 'cooks'], correctIndex: 1, explanation: 'Present continuous.' },
      { question: 'How ____ water do runners drink?', options: ['many', 'much', 'few', 'several'], correctIndex: 1, explanation: 'Uncountable uses "How much".' },
      { question: 'Can you help ____ carry these books?', options: ['I', 'my', 'me', 'mine'], correctIndex: 2, explanation: 'Object pronoun "me".' },
      { question: 'Look at those clouds! It ____ rain soon.', options: ['is going to', 'rained', 'rains yesterday', 'was'], correctIndex: 0, explanation: 'Evidence prediction: "is going to".' },
      { question: 'Past tense of "buy":', options: ['Buyed', 'Bought', 'Brought', 'Built'], correctIndex: 1, explanation: 'Bought.' },
      { question: 'He speaks Spanish very ____.', options: ['good', 'well', 'bestest', 'nicer'], correctIndex: 1, explanation: 'Adverb "well".' },
      { question: 'We have lived here ____ 2021.', options: ['for', 'since', 'during', 'until'], correctIndex: 1, explanation: 'Starting point uses "since".' },
      { question: 'Which word is a day of the week?', options: ['January', 'Wednesday', 'Autumn', 'Evening'], correctIndex: 1, explanation: 'Wednesday.' },
      { question: `Choose the polite ${level} classroom request:`, options: ['Give pen!', 'Could I borrow your pen, please?', 'Pen me now.', 'Borrowing yesterday.'], correctIndex: 1, explanation: 'Polite request form.' },
    ];

    const rawQuestions: ExamQuestion[] = [
      ...listening10.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
      ...reading10.map((q, i) => ({ ...q, id: 11 + i, sectionIndex: 1 })),
      ...grammar15.map((q, i) => ({ ...q, id: 21 + i, sectionIndex: 2 })),
    ];

    return {
      examType: 'cefr',
      testNumber,
      title: `CEFR ${level} Foundation · Mock Test ${testNumber} (35 Questions)`,
      subtitle: `${level} Set ${testNumber} (Listening 10Q + Reading 10Q + Core Grammar 15Q) · 45m Timer`,
      durationMinutes: 45,
      sections,
      questions: balanceQuestionChoices(rawQuestions, testNumber * 4),
    };
  }

  if (tier === 'mastery') {
    const sections: ExamSection[] = [
      {
        title: `CEFR ${level} Mastery Set ${testNumber} · Part 1: Seminar Listening (Q1–10)`,
        instructions: 'Press Play Audio Track for Part 1, then answer Questions 1 to 10.',
        audioScript:
          testNumber === 1
            ? 'Moderator: Welcome to this C-level colloquium on epistemic humility in algorithmic forecasting. While high-dimensional neural weather ensembles cut seventy-two-hour cyclone track error by thirty-four percent compared with deterministic grids from nineteen-ninety-five, Professor Halima warns against over-interpreting sharp confidence intervals. Notice two constraints: first, reanalysis datasets omit pre-satellite buoy salinity measurements prior to nineteen-seventy-nine; second, rare tail events require heavy-tailed Bayesian priors rather than Gaussian assumptions. Please upload seminar critique memos to Portal Three-B before Thursday at eighteen-hundred hours.'
            : 'Keynote Speaker: Thank you for attending today’s urban economics roundtable on adaptive reuse. Converting vacant 1970s concrete office towers into timber-framed mixed housing reduces embodied carbon by fifty-two percent relative to demolition and new pours. Note that structural engineer Dr. Lin identified core-elevator shafts as critical wind-bracing spines—meaning floorplates wider than eighteen meters typically require lightwell atria to meet daytime glazing codes. Draft policy briefs are due inside Repository Nine before Monday noon.',
      },
      {
        title: `CEFR ${level} Mastery Set ${testNumber} · Part 2: Critical Reading & Rhetoric (Q11–20)`,
        instructions: 'Read the passage carefully and answer Questions 11 to 20.',
        passageText:
          testNumber === 1
            ? 'The historiographical turn toward microhistory in late twentieth-century Europe did not abandon macro-economic questions; rather, it inverted the telescope. By reconstructing tax ledgers, guild disputes, and probate inventories of seemingly unremarkable artisans, scholars demonstrated how grand state edicts were routinely negotiated, deflected, or repurposed on the ground.\n\nSuch granular empiricism complicates tidy deterministic narratives. Institutional change rarely radiates uncontested from capital decrees; instead, it crystallizes through friction between formal codification and tacit local custom—an insight as pertinent to contemporary regulatory policy as to early modern archival scholarship.'
            : 'Contemporary translational linguistics warns against treating machine corpora as frictionless mirrors of cultural nuance. Although billion-token transformers excel at statistical collocation prediction, low-resource idioms anchored in seasonal pastoral calendars frequently vanish during automated tokenization.\n\nPreserving pragmatic fidelity therefore demands deliberate lexicographical curation—pairing computational frequency metrics with native-speaker ethnographic commentary before deploying neural translation engines into civic legal clinics.',
      },
      {
        title: `CEFR ${level} Mastery Set ${testNumber} · Part 3: Advanced Syntax, Cohesion & Lexis (Q21–35)`,
        instructions: `Select the nuanced ${level} expression or grammatical form for Questions 21 to 35.`,
      },
    ];

    const listening10: RawQ[] =
      testNumber === 1
        ? [
            { question: 'What is the overarching theme of the colloquium?', options: ['Hospital finance', 'Epistemic humility in algorithmic forecasting', 'Subway signaling', 'Medieval pottery'], correctIndex: 1, explanation: 'Epistemic humility in forecasting.' },
            { question: 'By how much did ensemble models cut 72-hour cyclone track error vs 1995 grids?', options: ['14%', '24%', '34%', '54%'], correctIndex: 2, explanation: '34 percent.' },
            { question: 'Who cautions against over-interpreting sharp confidence intervals?', options: ['Dr. Chen', 'Professor Halima', 'Dean Malik', 'Captain Reed'], correctIndex: 1, explanation: 'Professor Halima.' },
            { question: 'Which historical data is absent prior to 1979?', options: ['Barometric pressure', 'Pre-satellite buoy salinity measurements', 'Polar ice sheets', 'Solar logs'], correctIndex: 1, explanation: 'Pre-satellite buoy salinity.' },
            { question: 'What statistical approach suits rare extreme tail events?', options: ['Gaussian curves', 'Heavy-tailed Bayesian priors', 'Simple averages', 'Linear stubs'], correctIndex: 1, explanation: 'Heavy-tailed Bayesian priors.' },
            { question: 'Where should delegates upload critique memos?', options: ['Desk Four', 'Portal Three-B', 'Forum A', 'Inbox 9'], correctIndex: 1, explanation: 'Portal Three-B.' },
            { question: 'What is the submission deadline?', options: ['Wednesday noon', 'Thursday at 18:00', 'Friday 09:00', 'Sunday midnight'], correctIndex: 1, explanation: 'Thursday 18:00.' },
            { question: 'What baseline year are neural ensembles compared against?', options: ['1979', '1995', '2005', '2015'], correctIndex: 1, explanation: '1995 deterministic grids.' },
            { question: 'Why can Gaussian priors mislead risk teams?', options: ['Too many buoys', 'They underestimate rare extreme tail probabilities', 'Model only summer', 'Erase 72-hour maps'], correctIndex: 1, explanation: 'Underestimate rare tails.' },
            { question: '"Epistemic humility" refers to:', options: ['Avoiding math', 'Recognizing limits and uncertainty in model claims', 'Whispering in class', 'Deleting datasets'], correctIndex: 1, explanation: 'Healthy skepticism toward overstated certainty.' },
          ]
        : [
            { question: 'What construction topic is addressed in the keynote?', options: ['Submarine tunnels', 'Adaptive reuse of concrete office towers into timber housing', 'Airport runways', 'Bridge tolls'], correctIndex: 1, explanation: 'Converting 1970s concrete offices into mixed timber housing.' },
            { question: 'By how much does adaptive reuse cut embodied carbon vs demolition?', options: ['18%', '32%', '52%', '85%'], correctIndex: 2, explanation: 'Fifty-two percent reduction.' },
            { question: 'Who identified core-elevator shafts as crucial bracing?', options: ['Dr. Lin', 'Professor Halima', 'Mayor Kim', 'Dean Patel'], correctIndex: 0, explanation: 'Structural engineer Dr. Lin.' },
            { question: 'What role do original elevator shafts play?', options: ['Water storage', 'Critical wind-bracing spines', 'Solar storage', 'Trash chutes'], correctIndex: 1, explanation: 'Wind-bracing spines.' },
            { question: 'Above what floorplate width are lightwell atria typically added?', options: ['8 meters', '12 meters', '18 meters', '40 meters'], correctIndex: 2, explanation: 'Wider than eighteen meters.' },
            { question: 'What regulation motivates adding lightwell atria?', options: ['Fire escapes', 'Daytime natural glazing codes', 'Noise ordinances', 'Parking quotas'], correctIndex: 1, explanation: 'Daytime glazing codes.' },
            { question: 'When are draft policy briefs due?', options: ['Monday noon', 'Wednesday 17:00', 'Friday midnight', 'Sunday morning'], correctIndex: 0, explanation: 'Before Monday noon.' },
            { question: 'Where should briefs be deposited?', options: ['Desk Four', 'Repository Nine', 'Portal Three-B', 'Hall A'], correctIndex: 1, explanation: 'Repository Nine.' },
            { question: 'Which decade built the targeted vacant office stock?', options: ['1920s', '1950s', '1970s', '2010s'], correctIndex: 2, explanation: '1970s concrete office towers.' },
            { question: 'What new material complements preserved concrete frames?', options: ['Structural timber framing', 'Lead plating', 'Glass bricks', 'Asbestos tile'], correctIndex: 0, explanation: 'Timber-framed mixed housing.' },
          ];

    const reading10: RawQ[] =
      testNumber === 1
        ? [
            { question: 'How did microhistory treat macro-economic questions?', options: ['Ignored them', 'Inverted the telescope to probe bottom-up realities', 'Turned to poetry', 'Rejected archives'], correctIndex: 1, explanation: 'Inverted the telescope.' },
            { question: 'Which archival sources are listed?', options: ['Novels & letters', 'Tax ledgers, guild disputes, probate inventories', 'Political cartoons', 'Ballads'], correctIndex: 1, explanation: 'Tax ledgers, guild disputes, probate inventories.' },
            { question: 'How did artisans respond to state edicts?', options: ['Blind obedience', 'Negotiated, deflected, or repurposed them locally', 'Fled immediately', 'Burned tax rolls'], correctIndex: 1, explanation: 'Negotiated, deflected, or repurposed.' },
            { question: 'What does "granular empiricism" mean?', options: ['Speculation', 'Detailed bottom-up documentary evidence', 'Grain tariffs', '3D rendering'], correctIndex: 1, explanation: 'Fine-grained concrete evidence.' },
            { question: 'How does institutional change crystallize?', options: ['Uncontested force', 'Friction between formal codification and tacit local custom', 'Capital decrees only', 'Ignoring law'], correctIndex: 1, explanation: 'Friction between rules and local custom.' },
            { question: 'Which modern domain shares this insight?', options: ['Antique auctions', 'Contemporary regulatory policy', 'Astrophysics', 'Athletics'], correctIndex: 1, explanation: 'Contemporary regulatory policy.' },
            { question: '"Tacit" is closest in meaning to:', options: ['Unspoken and implicitly understood', 'Printed in bold', 'Repealed', 'Sold'], correctIndex: 0, explanation: 'Implicit.' },
            { question: 'What flaw of deterministic narratives is exposed?', options: ['Over-simplifying messy human agency', 'Too many charts', 'Latin phrasing', 'Short titles'], correctIndex: 0, explanation: 'Over-simplifies local negotiation.' },
            { question: 'What is the passage’s register?', options: ['Analytical and scholarly', 'Flippant', 'Melodramatic', 'Juvenile'], correctIndex: 0, explanation: 'Academic prose.' },
            { question: 'What metaphor captures focusing intently on local files?', options: ['Inverted the telescope', 'Smashing the hourglass', 'Closing the vault', 'Dropping anchors'], correctIndex: 0, explanation: 'Inverted the telescope.' },
          ]
        : [
            { question: 'What misconception about machine corpora does Paragraph 1 challenge?', options: ['They lack electricity', 'Treating them as frictionless mirrors of cultural nuance', 'They cost too much RAM', 'They omit punctuation'], correctIndex: 1, explanation: 'Warns against treating corpora as frictionless cultural mirrors.' },
            { question: 'Where do billion-token transformers still excel?', options: ['Thermal physics', 'Statistical collocation prediction', 'Field ethnography', 'Oral poetry singing'], correctIndex: 1, explanation: 'Excel at statistical collocation prediction.' },
            { question: 'Which linguistic items risk disappearing during automated tokenization?', options: ['Numeral digits', 'Low-resource idioms tied to seasonal calendars', 'English pronouns', 'Punctuation marks'], correctIndex: 1, explanation: 'Low-resource seasonal idioms.' },
            { question: 'How does Paragraph 2 propose preserving pragmatic fidelity?', options: ['Deleting rare dialects', 'Pairing corpus stats with native-speaker ethnographic notes', 'Lowering model speed', 'Printing paper scrolls'], correctIndex: 1, explanation: 'Pairing metrics with ethnographic commentary.' },
            { question: 'Which high-stakes venue is cited for careful deployment?', options: ['Sports stadiums', 'Civic legal clinics', 'Bakery menus', 'Subway ads'], correctIndex: 1, explanation: 'Civic legal clinics.' },
            { question: '"Pragmatic fidelity" refers to:', options: ['Fast CPU speed', 'Accurately conveying speaker intent in real social context', 'High compression', 'Alphabetical order'], correctIndex: 1, explanation: 'Preserving real contextual meaning.' },
            { question: 'What causes nuanced pastoral expressions to drop out?', options: ['Automated tokenization stripping rare forms', 'Monitor brightness', 'Slow keyboards', 'Overheating GPUs'], correctIndex: 0, explanation: 'Automated tokenization erases low-resource idioms.' },
            { question: 'Who contributes qualitative depth alongside quantitative counts?', options: ['Data center guards', 'Ethnographic lexicographers & native speakers', 'Tax auditors', 'Patent clerks'], correctIndex: 1, explanation: 'Native-speaker ethnographic commentary.' },
            { question: 'What tone characterizes the excerpt?', options: ['Measured and technically discerning', 'Hyperbolic', 'Informal slang', 'Nostalgic'], correctIndex: 0, explanation: 'Scholarly computational linguistics tone.' },
            { question: 'Which title best fits these two paragraphs?', options: ['Why Dictionaries Are Obsolete', 'Balancing Neural Scale with Cultural Curation', 'Inside GPU Cooling', 'Seasonal Weather Logs'], correctIndex: 1, explanation: 'Captures scale vs ethnographic curation.' },
          ];

    const grammar15: RawQ[] = [
      { question: 'Scarcely ____ the treaty been ratified when disputes resurfaced.', options: ['has', 'had', 'was', 'did'], correctIndex: 1, explanation: 'Scarcely had ... when.' },
      { question: 'Were the council ____ stricter zoning today, premiums would drop.', options: ['enforcing', 'to enforce', 'enforced', 'have enforced'], correctIndex: 1, explanation: 'Were + subject + to-infinitive.' },
      { question: 'Critics praised the monograph’s ____—brief yet thorough.', options: ['verbosity', 'economy of expression', 'diffidence', 'ambiguity'], correctIndex: 1, explanation: 'Economy of expression.' },
      { question: 'Far from ____ tensions, the speech inflamed debate.', options: ['quelling', 'quell', 'quelled', 'to quell'], correctIndex: 0, explanation: 'Preposition "Far from" + gerund.' },
      { question: 'Closest antonym to "pernicious":', options: ['Deleterious', 'Salubrious', 'Noxious', 'Insidious'], correctIndex: 1, explanation: 'Salubrious = wholesome/beneficial.' },
      { question: 'So intricate ____ the proof that only three peers checked it.', options: ['it was', 'was', 'had', 'did'], correctIndex: 1, explanation: 'Inverted "So intricate was...".' },
      { question: 'Consensus remained ____, crumbling once figures leaked.', options: ['tenuous', 'monolithic', 'immutable', 'indissoluble'], correctIndex: 0, explanation: 'Tenuous = fragile.' },
      { question: 'Little ____ suspect that the footnote would upend chronology.', options: ['they did', 'did they', 'had they', 'were they'], correctIndex: 1, explanation: 'Little did they suspect.' },
      { question: 'Idiomatic academic collocation:', options: ['A glaring omission', 'A loud forgetfulness', 'A shiny absence', 'A tall silence'], correctIndex: 0, explanation: 'Glaring omission.' },
      { question: 'Much ____ I admire the vision, timelines remain unworkable.', options: ['as', 'so', 'such', 'how'], correctIndex: 0, explanation: 'Much as I admire.' },
      { question: 'The archival evidence is ____; even skeptics concede it.', options: ['unimpeachable', 'apocryphal', 'spurious', 'dubious'], correctIndex: 0, explanation: 'Unimpeachable = beyond doubt.' },
      { question: 'All else ____ equal, decentralized grids rebound swiftly.', options: ['be', 'being', 'is', 'were'], correctIndex: 1, explanation: 'All else being equal.' },
      { question: 'Correct non-defining relative clause:', options: ['The probe which launched in 1997 orbited Saturn.', 'The probe, which launched in 1997, still transmits.', 'The probe that, launched in 1997, failed.', 'The probe, that launched, orbited.'], correctIndex: 1, explanation: 'Pair commas + "which".' },
      { question: 'Synonym for "obfuscate":', options: ['Elucidate', 'Muddy / obscure', 'Corroborate', 'Expedite'], correctIndex: 1, explanation: 'Deliberately render unclear.' },
      { question: `Spot register mismatch for a formal ${level} memo:`, options: ['Pursuant to Section 4', 'Notwithstanding prior caveats', 'The budget numbers look super crazy', 'Empirical telemetry indicates'], correctIndex: 2, explanation: 'Colloquial slang violates formal register.' },
    ];

    const rawQuestions: ExamQuestion[] = [
      ...listening10.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
      ...reading10.map((q, i) => ({ ...q, id: 11 + i, sectionIndex: 1 })),
      ...grammar15.map((q, i) => ({ ...q, id: 21 + i, sectionIndex: 2 })),
    ];

    return {
      examType: 'cefr',
      testNumber,
      title: `CEFR ${level} Mastery · Mock Test ${testNumber} (35 Questions)`,
      subtitle: `${level} Set ${testNumber} (Seminar Audio 10Q + Critical Reading 10Q + Syntax & Lexis 15Q) · 50m Timer`,
      durationMinutes: 50,
      sections,
      questions: balanceQuestionChoices(rawQuestions, testNumber * 7),
    };
  }

  // Independent B1 / B2 tier
  const altB = testNumber === 2;
  const altC = testNumber === 3;
  const sections: ExamSection[] = [
    {
      title: `CEFR ${level} Set ${testNumber} · Part 1: Listening Audio (Q1–10)`,
      instructions: 'Press Play Audio Track for Part 1, then answer Questions 1 to 10.',
      audioScript: altB
        ? `Coordinator: Hello participants at the CEFR ${level} Silk Road Tech Fair in Samarkand. Registration badges open at Pavilion Four from eight-thirty a.m. Our keynote examines how rooftop solar microgrids cut clinic energy bills by forty-two percent across rural districts. Please note Afternoon Robotics Lab moved from Studio B to Glass Hall Seven to hold ninety student teams, and complimentary green tea is served at Courtyard North until three-fifteen.`
        : altC
          ? `Announcer: Attention passengers at Bukhara Heritage Rail Terminal! Evening express train seventy-two to Navoi departs from Track Five at eighteen-twenty sharp. Eco-class window seats cost sixty-five thousand som, while student-pass holders receive a thirty percent discount when scanning their digital ID at Gate Nine before departure. Refreshments are stocked aboard Coach Three.`
          : `Speaker A: Welcome to the CEFR ${level} Civic Mobility Summit in Tashkent. Please ensure your workshop registration badge is scanned at Hall B before ten-fifteen. Today our panel examines how electric tram corridors and shaded pedestrian boulevards cut commute times by twenty-eight percent while lowering peak afternoon asphalt temperatures. Speaker B: Notice also that Afternoon Workshop Three moved from Room Two-Oh-Four to the Main Auditorium to accommodate over one hundred forty university delegates, and lunch vouchers can be exchanged at the East Terrace café until two-thirty.`,
    },
    {
      title: `CEFR ${level} Set ${testNumber} · Part 2: Academic & Workplace Reading (Q11–20)`,
      instructions: 'Read the passage carefully and answer Questions 11 to 20.',
      passageText: altB
        ? `Software ergonomics studies show that calm workspaces depend far less on expensive furniture than on unbroken cognitive rhythm. Teams that batch routine notifications into two scheduled thirty-minute windows daily resolve complex engineering defects 24 percent faster than colleagues interrupted every six minutes by chat chimes.\n\nJust as importantly, keeping concise written decision logs preserves institutional memory when projects expand or teammates take leave, sparing newcomers weeks of repetitive verbal onboarding.`
        : altC
          ? `Urban tree-canopy mapping has transformed from tedious tape-measure surveys into rapid drone-LiDAR modeling. By firing thousands of harmless laser pulses per second through summer foliage, city foresters pinpoint heat-island blocks lacking shade coverage and measure root-zone water stress days before leaves visibly wilt.\n\nDistricts pairing species diversity—mixing plane trees, oaks, and hardy mulberries—resist invasive beetles far better than single-species avenues.`
          : `Modern linguistics defines communicative competence not merely as memorizing abstract grammar tables, but as knowing how to adapt register, cohesion, and vocabulary to genuine social contexts. Whether summarizing research findings for an academic journal at level ${level} or negotiating technical requirements across international teams, effective speakers balance precision with clarity.\n\nStudies of bilingual professionals reveal that regular extensive reading—at least twenty minutes daily of authentic essays, podcasts, and literature—builds automatic collocation intuition far faster than isolated flashcard repetition alone. Equally vital is active production: paraphrasing complex arguments aloud exposes subtle lexical gaps and strengthens long-term syntactic control.`,
    },
    {
      title: `CEFR ${level} Set ${testNumber} · Part 3: Grammar, Syntax & Vocabulary (Q21–35)`,
      instructions: 'Select the grammatically and lexically accurate option for Questions 21 to 35.',
    },
  ];

  const listening10: RawQ[] = altB
    ? [
        { question: 'Which city hosts the Silk Road Tech Fair?', options: ['Tashkent', 'Samarkand', 'Bukhara', 'Khiva'], correctIndex: 1, explanation: 'Samarkand.' },
        { question: 'Where do badges open at 8:30 a.m.?', options: ['Pavilion Four', 'Glass Hall', 'Studio B', 'Gate Two'], correctIndex: 0, explanation: 'Pavilion Four.' },
        { question: 'By how much do solar microgrids cut rural clinic energy bills?', options: ['12%', '24%', '42%', '60%'], correctIndex: 2, explanation: '42 percent.' },
        { question: 'Where did the Afternoon Robotics Lab relocate?', options: ['Room 204', 'Glass Hall Seven', 'Pavilion One', 'Main Lobby'], correctIndex: 1, explanation: 'Glass Hall Seven.' },
        { question: 'How many student robotics teams are accommodated?', options: ['40', '60', '90', '140'], correctIndex: 2, explanation: 'Ninety student teams.' },
        { question: 'Where is complimentary tea served?', options: ['Courtyard North', 'East Terrace', 'Studio B', 'Glass Hall'], correctIndex: 0, explanation: 'Courtyard North.' },
        { question: 'Until what time is green tea available?', options: ['1:30', '2:15', '3:15', '4:45'], correctIndex: 2, explanation: 'Three-fifteen.' },
        { question: 'At what hour does registration open?', options: ['7:30 a.m.', '8:30 a.m.', '9:30 a.m.', '10:15 a.m.'], correctIndex: 1, explanation: '8:30 a.m.' },
        { question: 'What venue previously held the Robotics Lab?', options: ['Studio B', 'Hall B', 'Pavilion Four', 'Courtyard North'], correctIndex: 0, explanation: 'Studio B.' },
        { question: 'Which infrastructure powers rural clinics in the keynote?', options: ['Diesel turbines', 'Rooftop solar microgrids', 'Wind towers', 'Hydro dams'], correctIndex: 1, explanation: 'Rooftop solar microgrids.' },
      ]
    : altC
      ? [
          { question: 'Which train number travels to Navoi?', options: ['Train 42', 'Train 72', 'Train 84', 'Train 15'], correctIndex: 1, explanation: 'Train seventy-two.' },
          { question: 'From which track does the train depart?', options: ['Track Two', 'Track Three', 'Track Five', 'Track Nine'], correctIndex: 2, explanation: 'Track Five.' },
          { question: 'At what time does departure happen?', options: ['17:45', '18:20', '19:10', '20:00'], correctIndex: 1, explanation: '18:20 sharp.' },
          { question: 'What is the full Eco-class ticket price?', options: ['45,000 som', '55,000 som', '65,000 som', '90,000 som'], correctIndex: 2, explanation: '65,000 som.' },
          { question: 'What discount percentage applies for students?', options: ['15%', '20%', '30%', '50%'], correctIndex: 2, explanation: 'Thirty percent discount.' },
          { question: 'Where do students scan digital ID cards?', options: ['Gate Nine', 'Track Two', 'Coach Three', 'Ticket Tent'], correctIndex: 0, explanation: 'Gate Nine.' },
          { question: 'Which rail coach stocks travel refreshments?', options: ['Coach One', 'Coach Two', 'Coach Three', 'Coach Six'], correctIndex: 2, explanation: 'Coach Three.' },
          { question: 'Where is the boarding announcement heard?', options: ['Tashkent Metro', 'Bukhara Heritage Terminal', 'Samarkand Bus Hub', 'Navoi Airport'], correctIndex: 1, explanation: 'Bukhara Heritage Rail Terminal.' },
          { question: 'Which time window does this train operate in?', options: ['Dawn', 'Noon', 'Evening', 'Midnight'], correctIndex: 2, explanation: 'Evening express train.' },
          { question: 'What document qualifies passengers for the 30% cut?', options: ['Paper receipt', 'Digital student ID', 'Utility bill', 'Hotel stamp'], correctIndex: 1, explanation: 'Scanning digital student ID.' },
        ]
      : [
          { question: 'Where is the Civic Mobility Summit held?', options: ['Almaty', 'Tashkent', 'Bishkek', 'Samarkand'], correctIndex: 1, explanation: 'Tashkent.' },
          { question: 'Which hall handles badge scanning?', options: ['Hall A', 'Hall B', 'Hall C', 'Main Lobby'], correctIndex: 1, explanation: 'Hall B.' },
          { question: 'Before what time should badges be scanned?', options: ['9:30', '10:00', '10:15', '11:00'], correctIndex: 2, explanation: 'Before 10:15.' },
          { question: 'By how much do electric trams cut commutes?', options: ['12%', '20%', '28%', '40%'], correctIndex: 2, explanation: '28 percent.' },
          { question: 'What thermal benefit do shaded boulevards give?', options: ['Higher winds', 'Lower peak afternoon asphalt heat', 'More frost', 'Wider parking'], correctIndex: 1, explanation: 'Lower afternoon asphalt heat.' },
          { question: 'Which room originally hosted Workshop Three?', options: ['Room 102', 'Room 204', 'Room 305', 'Library'], correctIndex: 1, explanation: 'Room 204.' },
          { question: 'Where did Workshop Three relocate?', options: ['Main Auditorium', 'East Terrace', 'Hall B', 'Studio 4'], correctIndex: 0, explanation: 'Main Auditorium.' },
          { question: 'Why move to a larger hall?', options: ['Broken projector', 'To seat over 140 university delegates', 'AC repair', 'Fire drill'], correctIndex: 1, explanation: '140+ delegates.' },
          { question: 'Where are lunch vouchers honored?', options: ['Main Auditorium', 'East Terrace café', 'North Garden', 'Hall B'], correctIndex: 1, explanation: 'East Terrace café.' },
          { question: 'Until what time are lunch vouchers valid?', options: ['1:30 p.m.', '2:00 p.m.', '2:30 p.m.', '4:00 p.m.'], correctIndex: 2, explanation: '2:30 p.m.' },
        ];

  const reading10: RawQ[] = altB
    ? [
        { question: 'What matters most for software productivity in Paragraph 1?', options: ['Gold desks', 'Unbroken cognitive focus rhythm', 'Dim purple lights', 'Open noisy lobbies'], correctIndex: 1, explanation: 'Unbroken cognitive rhythm.' },
        { question: 'How much faster do notification-batching teams resolve defects?', options: ['10%', '24%', '45%', '75%'], correctIndex: 1, explanation: '24 percent faster.' },
        { question: 'How often were interrupted engineers distracted?', options: ['Every 6 minutes', 'Every 6 hours', 'Twice weekly', 'Once daily'], correctIndex: 0, explanation: 'Interrupted every six minutes.' },
        { question: 'How many daily notification check windows worked best?', options: ['Two 30-min windows', 'Ten 5-min windows', 'Every 2 minutes', 'Zero'], correctIndex: 0, explanation: 'Two scheduled thirty-minute windows.' },
        { question: 'Why preserve concise written decision logs?', options: ['Boost printer sales', 'Maintain memory when projects grow or staff rotate', 'Slow onboarding', 'Hide mistakes'], correctIndex: 1, explanation: 'Preserves institutional memory.' },
        { question: 'What costly delay do good logs prevent for new hires?', options: ['Salary audits', 'Weeks of repetitive verbal onboarding', 'Extra badge checks', 'Laptop repairs'], correctIndex: 1, explanation: 'Spares weeks of verbal onboarding.' },
        { question: 'What tone does this passage adopt?', options: ['Practical & evidence-oriented', 'Fictional', 'Humorous', 'Poetic'], correctIndex: 0, explanation: 'Measured workplace study tone.' },
        { question: '"Batch routine notifications" means:', options: ['Turn internet off forever', 'Group non-urgent alerts into fixed review windows', 'Delete all email', 'Print every chat'], correctIndex: 1, explanation: 'Scheduled check windows.' },
        { question: 'What triggers fragmented thinking according to Paragraph 1?', options: ['Calm reading', 'Constant six-minute chat interruptions', 'Desk plants', 'Decision logs'], correctIndex: 1, explanation: 'Interruptions every 6 minutes.' },
        { question: 'Best title for this reading:', options: ['Why Offices Need Louder Bells', 'Protecting Deep Work via Batched Alerts and Written Logs', 'Desk Chair Pricing', 'Chat App Fonts'], correctIndex: 1, explanation: 'Covers focus and written logs.' },
      ]
    : altC
      ? [
          { question: 'What replaced slow tape-measure tree surveys?', options: ['Hand sketches', 'Drone-LiDAR 3D laser mapping', 'Satellite radio', 'Soil digging'], correctIndex: 1, explanation: 'Rapid drone-LiDAR modeling.' },
          { question: 'How do LiDAR sensors scan dense summer canopies?', options: ['X-rays', 'Thousands of harmless laser pulses per second', 'Steam jets', 'Compass needles'], correctIndex: 1, explanation: 'Fires thousands of harmless laser pulses/sec.' },
          { question: 'What tree problem can LiDAR spot before visible leaf wilt?', options: ['Root-zone water stress', 'Timber knots', 'Bird nests', 'Flower colors'], correctIndex: 0, explanation: 'Root-zone water stress.' },
          { question: 'Which urban zone do foresters target first with LiDAR maps?', options: ['Subway tracks', 'Heat-island blocks lacking shade', 'Car garages', 'Lakes'], correctIndex: 1, explanation: 'Heat-island blocks lacking shade.' },
          { question: 'Why mix plane trees, oaks, and mulberries along streets?', options: ['Cheaper seeds', 'Greater resistance against invasive beetle outbreaks', 'Faster snow melt', 'Uniform leaf shapes'], correctIndex: 1, explanation: 'Resists invasive beetles far better.' },
          { question: 'What weakness affects single-species avenues?', options: ['Too fragrant', 'Vulnerable to sweeping pest outbreaks', 'Grow upside down', 'Block radio signals'], correctIndex: 1, explanation: 'Low pest resilience.' },
          { question: 'When does LiDAR scanning operate on trees?', options: ['Through dense summer foliage', 'Midnight ice storms only', 'After trees are cut', 'Only underground'], correctIndex: 0, explanation: 'Through summer foliage.' },
          { question: '"Pinpoint" in Paragraph 1 means:', options: ['Locate precisely', 'Measure slowly', 'Remove roots', 'Guess broadly'], correctIndex: 0, explanation: 'Identify exact locations.' },
          { question: 'Which species is NOT listed in Paragraph 2?', options: ['Plane tree', 'Oak', 'Mulberry', 'Eucalyptus'], correctIndex: 3, explanation: 'Plane, oaks, and mulberries are named.' },
          { question: 'Main takeaway of Passage 2:', options: ['Laser drones & species diversity protect urban forests', 'Oaks never lose leaves', 'Drones water roots directly', 'Cities have no heat islands'], correctIndex: 0, explanation: 'LiDAR + diverse planting.' },
        ]
      : [
          { question: 'How does modern linguistics define communicative competence?', options: ['Dictionary memorization', 'Adapting register, cohesion, and vocabulary to context', 'Speaking rapidly', 'Avoiding idioms'], correctIndex: 1, explanation: 'Paragraph 1.' },
          { question: 'What habit builds automatic collocation intuition?', options: ['20m daily extensive reading & authentic media', 'Monthly verb tables', 'Word-by-word translation', 'Zero speaking'], correctIndex: 0, explanation: '20 minutes daily of authentic essays/podcasts.' },
          { question: 'Why paraphrase complex arguments aloud?', options: ['Neater penmanship', 'Exposes lexical gaps & strengthens syntax', 'Replaces listening', 'Lowers pitch'], correctIndex: 1, explanation: 'Active production strengthens syntax.' },
          { question: 'What does "register" mean here?', options: ['Cash desk', 'Tone & formality fit for audience', 'Roster', 'Volume'], correctIndex: 1, explanation: 'Formality adapted to audience.' },
          { question: 'Compared to flashcards, extensive reading works:', options: ['Slower', 'Far faster', 'For kids only', 'Without retention'], correctIndex: 1, explanation: 'Far faster.' },
          { question: 'Effective speakers balance which two qualities?', options: ['Speed & humor', 'Precision & clarity', 'Volume & length', 'Slang & acronyms'], correctIndex: 1, explanation: 'Precision with clarity.' },
          { question: 'Who was studied in Paragraph 2?', options: ['Tourists', 'Bilingual professionals', 'Toddlers', 'Poets'], correctIndex: 1, explanation: 'Bilingual professionals.' },
          { question: 'Which pair summarizes the two learning pillars?', options: ['Cards & silence', 'Extensive input & active production', 'Exams & dictation', 'Copying notes'], correctIndex: 1, explanation: 'Input + active spoken production.' },
          { question: 'Why do isolated grammar tables fall short?', options: ['Too bright', 'They lack living social context', 'Incorrect spelling', 'Too short'], correctIndex: 1, explanation: 'Competence demands context.' },
          { question: 'Best passage title:', options: ['Flashcards Are Useless', 'Building Communicative Competence', 'Dictionary History', 'Memorizing Poems'], correctIndex: 1, explanation: 'Captures the whole reading.' },
        ];

  const grammar15: RawQ[] = [
    { question: 'Had the team checked coordinates earlier, they ____ the delay.', options: ['will avoid', 'would have avoided', 'avoided', 'had avoided'], correctIndex: 1, explanation: 'Third conditional: would have + past participle.' },
    { question: 'Neither the lead engineer nor the analysts ____ ready yet.', options: ['is', 'are', 'was', 'has been'], correctIndex: 1, explanation: 'Agrees with closer plural noun "analysts".' },
    { question: 'Closest synonym to "ubiquitous":', options: ['Scarce', 'Omnipresent', 'Fragile', 'Brief'], correctIndex: 1, explanation: 'Found everywhere.' },
    { question: 'By next autumn, she ____ here for six full years.', options: ['will work', 'will have been working', 'is working', 'worked'], correctIndex: 1, explanation: 'Future perfect continuous.' },
    { question: 'The committee insisted that the draft ____ revised.', options: ['is', 'be', 'was', 'has been'], correctIndex: 1, explanation: 'Mandative subjunctive takes bare "be".' },
    { question: 'Not only ____ the prototype early, they also cut costs.', options: ['they finished', 'did they finish', 'finished they', 'have they'], correctIndex: 1, explanation: 'Inversion after "Not only".' },
    { question: 'Select preposition: "Her thesis draws heavily ____ letters."', options: ['at', 'on', 'into', 'beside'], correctIndex: 1, explanation: 'Draws on.' },
    { question: 'Word meaning "impossible to disprove":', options: ['Ambiguous', 'Irrefutable', 'Ephemeral', 'Tentative'], correctIndex: 1, explanation: 'Irrefutable.' },
    { question: 'The museum, ____ roof was restored in May, reopens.', options: ['which', 'whose', 'whom', 'that'], correctIndex: 1, explanation: 'Possessive "whose".' },
    { question: 'Despite ____ severe turbulence, the crew landed smoothly.', options: ['of', 'encountering', 'encounter', 'that'], correctIndex: 1, explanation: 'Despite + gerund.' },
    { question: 'Natural collocation: "to ____ a compelling argument"', options: ['do', 'make', 'say', 'speak'], correctIndex: 1, explanation: 'Make an argument.' },
    { question: 'Hardly had the talk begun ____ the bell rang.', options: ['than', 'when', 'while', 'as'], correctIndex: 1, explanation: 'Hardly ... when.' },
    { question: 'Sentence with balanced parallel structure:', options: ['She likes hiking, to swim, and bikes.', 'She enjoys hiking, swimming, and cycling.', 'Hiking, to swim, and cycle.', 'To hike, swimming, cycling she likes.'], correctIndex: 1, explanation: 'Uniform gerunds.' },
    { question: 'What does "mitigate" mean?', options: ['Worsen', 'Make less severe', 'Postpone', 'Measure'], correctIndex: 1, explanation: 'Reduce severity.' },
    { question: `Formal CEFR ${level} contrastive connector:`, options: ['Like', 'Nevertheless', 'Plus', 'Anyway'], correctIndex: 1, explanation: 'Nevertheless.' },
  ];

  const rawQuestions: ExamQuestion[] = [
    ...listening10.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
    ...reading10.map((q, i) => ({ ...q, id: 11 + i, sectionIndex: 1 })),
    ...grammar15.map((q, i) => ({ ...q, id: 21 + i, sectionIndex: 2 })),
  ];

  return {
    examType: 'cefr',
    testNumber,
    title: `CEFR ${level} Certification · Mock Test ${testNumber} (35 Questions)`,
    subtitle: `${level} Set ${testNumber} (Listening 10Q + Reading 10Q + Grammar & Vocabulary 15Q) · 45m Timer`,
    durationMinutes: 45,
    sections,
    questions: balanceQuestionChoices(rawQuestions, testNumber * 6),
  };
}

export function buildDtmSatMock30(mode: 'dtm' | 'sat', testNumber: MockTestNumber = 1): FullMockExam {
  if (mode === 'sat') {
    const rwSets: Array<{ passage: string; questions: RawQ[] }> = [
      {
        passage:
          'Economists studying regional rail expansion noticed an unexpected pattern: towns linked by frequent commuter rail saw local retail revenue rise even while residents commuted outward for work, because predictable train schedules lowered car-ownership burdens and freed household income for neighborhood services.',
        questions: [
          { question: 'Why did retail revenue grow in rail-linked towns?', options: ['Lower car costs freed disposable income', 'Trains banned visitors', 'Fares doubled', 'Offices closed'], correctIndex: 0, explanation: 'Saved car money funded local services.' },
          { question: '"The astronomer’s findings were _____; three labs replicated them."', options: ['dubious', 'corroborated', 'trivial', 'obscure'], correctIndex: 1, explanation: 'Corroborated = independently confirmed.' },
          { question: 'Fix comma splice: "Solar peaks at noon ____ batteries store surplus."', options: [',', ';', ':', 'no mark'], correctIndex: 1, explanation: 'Semicolon joins independent clauses.' },
          { question: 'Was the sample ____ enough to cover the watershed?', options: ['comprehensive', 'volatile', 'nominal', 'redundant'], correctIndex: 0, explanation: 'Comprehensive.' },
          { question: 'Transition showing result: "Costs fell 60%. ____, clinics adopted it."', options: ['However', 'Consequently', 'Meanwhile', 'Conversely'], correctIndex: 1, explanation: 'Consequently.' },
          { question: 'Concise academic wording:', options: ['Owing to the fact rain fell', 'Because rain fell', 'Due to rainfall happening', 'On account of rain'], correctIndex: 1, explanation: '"Because rain fell".' },
          { question: 'Agreement: "A collection of manuscripts ____ kept inside."', options: ['are', 'is', 'were', 'have been'], correctIndex: 1, explanation: 'Singular "A collection" takes "is".' },
          { question: 'Timeless physical fact: "Water ____ at 100°C."', options: ['boils', 'boiled', 'had boiled', 'will boil'], correctIndex: 0, explanation: 'Simple present.' },
          { question: '"Mitigated the bottleneck" most nearly means:', options: ['Celebrated delay', 'Eased congestion', 'Closed roads', 'Doubled waits'], correctIndex: 1, explanation: 'Eased congestion.' },
          { question: 'Word introducing a concession:', options: ['Admittedly,', 'Furthermore,', 'Therefore,', 'Similarly,'], correctIndex: 0, explanation: 'Admittedly.' },
          { question: 'Modifier fix: "Walking across the bridge, ____."', options: ['the skyline amazed us', 'we admired the skyline', 'lights shone', 'water sparkled'], correctIndex: 1, explanation: '"We" is the walking subject.' },
          { question: 'Best scientific validation:', options: ['Rumors', 'Controlled randomized replication', 'Single anecdote', 'Blank chart'], correctIndex: 1, explanation: 'Controlled replication.' },
          { question: 'Word meaning "short-lived":', options: ['Perennial', 'Ephemeral', 'Steadfast', 'Eternal'], correctIndex: 1, explanation: 'Ephemeral.' },
          { question: 'Comparing two prototypes: "Model B is the ____."', options: ['faster', 'fastest', 'more fast', 'most fast'], correctIndex: 0, explanation: 'Comparative "-er" for two.' },
          { question: 'Pronoun case: "The jury invited Aria and ____ to speak."', options: ['I', 'me', 'myself', 'we'], correctIndex: 1, explanation: 'Object pronoun "me".' },
        ],
      },
      {
        passage:
          'Marine biologists tagging kelp forests along chilly Pacific headlands observed that thriving sea-otter populations indirectly stabilized underwater carbon sinks: by preying on kelp-grazing sea urchins, otters allowed tall kelp fronds to double canopy density and shelter juvenile rockfish.',
        questions: [
          { question: 'How did sea otters indirectly protect underwater carbon sinks?', options: ['Planting seeds', 'Reducing kelp-grazing sea urchins', 'Warming ocean water', 'Blocking sunlight'], correctIndex: 1, explanation: 'Preyed on kelp-eating urchins.' },
          { question: '"Despite early _____, the bridge sensor array ran five years fault-free."', options: ['skepticism', 'triumph', 'certainty', 'clarity'], correctIndex: 0, explanation: 'Early skepticism contrasted by success.' },
          { question: 'Punctuation: "The sensor logs humidity _____ temperature, and barometric pressure."', options: [',', ';', '—', 'no punctuation'], correctIndex: 0, explanation: 'Standard list comma.' },
          { question: 'Verb tense: "Since 2018, the observatory _____ twelve exoplanets."', options: ['confirms', 'has confirmed', 'confirming', 'will confirm'], correctIndex: 1, explanation: 'Present perfect with "Since 2018".' },
          { question: 'Most precise synonym for "lucid":', options: ['Murky', 'Clear and intelligible', 'Verbose', 'Ancient'], correctIndex: 1, explanation: 'Lucid = crystal clear.' },
          { question: 'Transition showing contrast: "Lithium weighs less. ____, sodium stays abundant."', options: ['On the other hand', 'Therefore', 'Similarly', 'For instance'], correctIndex: 0, explanation: 'On the other hand.' },
          { question: 'Concise phrasing:', options: ['At this present point in time', 'Currently', 'During the current period', 'As of now today'], correctIndex: 1, explanation: 'Currently.' },
          { question: 'Subject-verb: "Neither the batteries nor the solar panel _____ damaged."', options: ['was', 'were', 'are', 'have been'], correctIndex: 0, explanation: 'Agrees with closer singular "panel".' },
          { question: 'Antonym of "scarce":', options: ['Rare', 'Abundant', 'Minimal', 'Fleeting'], correctIndex: 1, explanation: 'Abundant.' },
          { question: '"Abolished archaic rules" means:', options: ['Kept', 'Formally ended outdated rules', 'Translated', 'Measured'], correctIndex: 1, explanation: 'Formally repealed.' },
          { question: 'Who benefits inside denser kelp canopies?', options: ['Desert lizards', 'Juvenile rockfish', 'Sea urchins', 'Seagulls only'], correctIndex: 1, explanation: 'Shelters juvenile rockfish.' },
          { question: 'Colon usage: "Pack three essentials ____ compass, headlamp, and flask."', options: [':', ';', '.', ','], correctIndex: 0, explanation: 'Colon introduces an explicit list.' },
          { question: 'Which claim relies on causal chain in the passage?', options: ['Otters eat rockfish', 'Fewer urchins allow thicker kelp growth', 'Urchins plant kelp', 'Cold water kills otters'], correctIndex: 1, explanation: 'Otters eat urchins -> denser kelp.' },
          { question: '"Catalyze innovation" means:', options: ['Block progress', 'Spark or accelerate change', 'Slowly delay', 'Ignore'], correctIndex: 1, explanation: 'Accelerate/spark.' },
          { question: 'Possessive apostrophe: "Both ____ habitats recovered." (plural)', options: ['otters’', 'otter’s', 'otters', 'otter'], correctIndex: 0, explanation: 'Plural possessive "otters’".' },
        ],
      },
      {
        passage:
          'Psycholinguists comparing handwritten lecture summaries with verbatim laptop transcripts discovered that students who paraphrased concepts by hand retained conceptual connections noticeably longer, even though typists captured higher raw word counts.',
        questions: [
          { question: 'Why did handwriting summaries aid long-term conceptual recall?', options: ['Captured fewer words faster', 'Forced active paraphrasing instead of verbatim copying', 'Used brighter ink', 'Required less sleep'], correctIndex: 1, explanation: 'Paraphrasing requires conceptual synthesis.' },
          { question: 'What advantage did laptop typists retain?', options: ['Higher raw word counts captured', 'Higher conceptual scores', 'No screens', 'Better posture'], correctIndex: 0, explanation: 'Captured more raw words.' },
          { question: '"Verbatim" means:', options: ['Word for word', 'Metaphorical', 'Abbreviated', 'Silent'], correctIndex: 0, explanation: 'Exact word-for-word.' },
          { question: 'Agreement: "Each of the research participants _____ an ID badge."', options: ['wear', 'wears', 'are wearing', 'have worn'], correctIndex: 1, explanation: 'Singular "Each" takes "wears".' },
          { question: 'Transition for example: "Several crops tolerate salt. ____, quinoa thrives."', options: ['For example', 'Conversely', 'Instead', 'Regardless'], correctIndex: 0, explanation: 'For example.' },
          { question: 'Synonym for "resilient":', options: ['Brittle', 'Adaptable & quick to recover', 'Fragile', 'Reluctant'], correctIndex: 1, explanation: 'Quick to recover.' },
          { question: 'Eliminate redundancy: "The final outcome result was clear."', options: ['The outcome was clear.', 'The final outcome result', 'Clear final outcome', 'Resulting outcome finally'], correctIndex: 0, explanation: 'Outcome already implies final result.' },
          { question: 'Correct parallel list:', options: ['Analyzing, modeling, and to test', 'Analyzing, modeling, and testing', 'Analyze, modeling, testing', 'To analyze, model, and testing'], correctIndex: 1, explanation: 'Matching -ing verbs.' },
          { question: '"Mitigated noise" means:', options: ['Increased', 'Diminished', 'Recorded', 'Broadcast'], correctIndex: 1, explanation: 'Reduced.' },
          { question: 'Relative pronoun for things:', options: ['Who', 'Whom', 'Which', 'Whose person'], correctIndex: 2, explanation: 'Which.' },
          { question: 'Who studies how language shapes mental memory?', options: ['Geologists', 'Psycholinguists', 'Chemists', 'Botanists'], correctIndex: 1, explanation: 'Psycholinguists.' },
          { question: 'Correct dash/comma pair: "The data _____ gathered over five winters _____ showed warming."', options: ['— / —', '; / ,', ': / .', ', / ;'], correctIndex: 0, explanation: 'Matched parenthetical em-dashes.' },
          { question: 'Word meaning "unbiased and neutral":', options: ['Biased', 'Impartial', 'Hostile', 'Hasty'], correctIndex: 1, explanation: 'Impartial.' },
          { question: 'Pronoun agreement: "When a lab updates its protocol, ____ staff trains."', options: ['its', 'their', 'they', 'his'], correctIndex: 0, explanation: 'Singular noun "a lab" pairs with "its".' },
          { question: 'Best concise summary:', options: ['Handwritten paraphrasing boosts conceptual memory over fast typing', 'Laptops should be banned everywhere', 'Word counts decide grades', 'Pens are slower'], correctIndex: 0, explanation: 'Core finding.' },
        ],
      },
    ];

    const mathSets: RawQ[][] = [
      [
        { question: 'If 3x + 7 = 22, find 6x - 5.', options: ['20', '25', '30', '35'], correctIndex: 1, explanation: 'x = 5 -> 6(5) - 5 = 25.' },
        { question: 'Sum of roots of x² - 9x + 20 = 0:', options: ['-9', '5', '9', '20'], correctIndex: 2, explanation: '9.' },
        { question: 'Slope through (2, 5) and (6, 17):', options: ['2', '3', '4', '6'], correctIndex: 1, explanation: '12/4 = 3.' },
        { question: 'If 20% of x = 45, find x.', options: ['180', '200', '225', '250'], correctIndex: 2, explanation: '225.' },
        { question: 'Area of circle with circumference 12π:', options: ['12π', '24π', '36π', '144π'], correctIndex: 2, explanation: 'r = 6 -> 36π.' },
        { question: 'If f(x) = 2x² - 3, find f(-4).', options: ['25', '29', '31', '-35'], correctIndex: 1, explanation: '29.' },
        { question: 'Right triangle legs 9 and 12. Hypotenuse =', options: ['13', '15', '18', '21'], correctIndex: 1, explanation: '15.' },
        { question: 'If 2^(x+1) = 32, find x.', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: 'x = 4.' },
        { question: 'Mean of 5 scores is 84 (four are 80, 82, 88, 90). Fifth score?', options: ['76', '80', '84', '86'], correctIndex: 1, explanation: '80.' },
        { question: 'Acute sin(θ) = 3/5. Find cos(θ).', options: ['2/5', '4/5', '3/4', '5/4'], correctIndex: 1, explanation: '4/5.' },
        { question: 'Vertex of y = (x - 4)² + 7:', options: ['(-4, 7)', '(4, 7)', '(4, -7)', '(7, 4)'], correctIndex: 1, explanation: '(4, 7).' },
        { question: '30% off $120 gives sale price:', options: ['$36', '$84', '$90', '$96'], correctIndex: 1, explanation: '$84.' },
        { question: 'System: x + y = 14, x - y = 4. Find xy.', options: ['36', '40', '45', '48'], correctIndex: 2, explanation: '9*5 = 45.' },
        { question: 'Perpendicular slope to y = -1/3 x + 8:', options: ['-3', '1/3', '3', '-1/3'], correctIndex: 2, explanation: '3.' },
        { question: 'Interior angle sum of a pentagon:', options: ['360°', '540°', '720°', '900°'], correctIndex: 1, explanation: '540°.' },
      ],
      [
        { question: 'If 5x - 8 = 17, find 2x + 3.', options: ['11', '13', '15', '17'], correctIndex: 1, explanation: 'x = 5 -> 2(5) + 3 = 13.' },
        { question: 'Product of roots of x² - 8x + 15 = 0:', options: ['-8', '8', '15', '-15'], correctIndex: 2, explanation: 'c/a = 15.' },
        { question: 'Y-intercept of 3x - 2y = 12:', options: ['(0, -6)', '(0, 6)', '(-4, 0)', '(4, 0)'], correctIndex: 0, explanation: 'x = 0 -> -2y = 12 -> y = -6.' },
        { question: '25% increase on $80 equals:', options: ['$95', '$100', '$105', '$120'], correctIndex: 1, explanation: '$100.' },
        { question: 'Volume of cube with edge length 4:', options: ['16', '32', '64', '96'], correctIndex: 2, explanation: '4³ = 64.' },
        { question: 'If g(x) = 3x + 1, find g(g(2)).', options: ['7', '15', '22', '25'], correctIndex: 2, explanation: 'g(2)=7, g(7)=22.' },
        { question: 'Rectangle sides 6 and 8. Diagonal length =', options: ['10', '12', '14', '16'], correctIndex: 0, explanation: '√(36+64) = 10.' },
        { question: 'Solve 3^(2x) = 81.', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: '81 = 3^4 -> x = 2.' },
        { question: 'Median of {3, 7, 9, 14, 22}:', options: ['7', '9', '11', '14'], correctIndex: 1, explanation: 'Middle value is 9.' },
        { question: 'Interior angle sum of a hexagon:', options: ['540°', '720°', '900°', '1080°'], correctIndex: 1, explanation: '4 * 180 = 720°.' },
        { question: 'Midpoint between (2, 4) and (10, 12):', options: ['(5, 7)', '(6, 8)', '(8, 8)', '(12, 16)'], correctIndex: 1, explanation: '(6, 8).' },
        { question: 'Remainder when x² + 5 is divided by (x - 2):', options: ['7', '9', '11', '13'], correctIndex: 1, explanation: '2² + 5 = 9.' },
        { question: 'Ratio boys:girls is 3:5 with 40 total students. Girls =', options: ['15', '20', '25', '30'], correctIndex: 2, explanation: '5/8 * 40 = 25.' },
        { question: 'Parallel line slope to 4x - 2y = 9:', options: ['-2', '0.5', '2', '4'], correctIndex: 2, explanation: 'y = 2x - 4.5 -> slope 2.' },
        { question: 'If x² = 49 and x < 0, find x + 10.', options: ['3', '17', '-3', '-17'], correctIndex: 0, explanation: 'x = -7 -> -7 + 10 = 3.' },
      ],
      [
        { question: 'If 4(x - 2) = 20, find x.', options: ['5', '7', '9', '11'], correctIndex: 1, explanation: 'x - 2 = 5 -> x = 7.' },
        { question: 'Distance between (1, 1) and (4, 5):', options: ['4', '5', '6', '7'], correctIndex: 1, explanation: '√(3²+4²) = 5.' },
        { question: 'Value of (2x³y²)²:', options: ['2x⁶y⁴', '4x⁶y⁴', '4x⁵y⁴', '2x⁵y⁴'], correctIndex: 1, explanation: '4x⁶y⁴.' },
        { question: '15 is what percent of 60?', options: ['15%', '20%', '25%', '30%'], correctIndex: 2, explanation: '15/60 = 25%.' },
        { question: 'Sector of 90° in circle radius 8 has area:', options: ['8π', '16π', '32π', '64π'], correctIndex: 1, explanation: '1/4 * π(64) = 16π.' },
        { question: 'Solve |x - 3| = 7 (positive root):', options: ['4', '10', '11', '14'], correctIndex: 1, explanation: 'x = 10.' },
        { question: 'Equilateral triangle perimeter 27 -> side length:', options: ['6', '9', '12', '13.5'], correctIndex: 1, explanation: '27 / 3 = 9.' },
        { question: 'Zero of linear function f(x) = 2x - 14:', options: ['2', '7', '-7', '14'], correctIndex: 1, explanation: 'x = 7.' },
        { question: 'Probability of rolling > 4 on a 6-sided die:', options: ['1/6', '1/3', '1/2', '2/3'], correctIndex: 1, explanation: '{5, 6} -> 2/6 = 1/3.' },
        { question: 'Simplify √(75) / √(3):', options: ['3', '5', '15', '25'], correctIndex: 1, explanation: '√25 = 5.' },
        { question: 'If a car averages 50 mph for 3.5 hours, distance =', options: ['150 mi', '175 mi', '185 mi', '200 mi'], correctIndex: 1, explanation: '50 * 3.5 = 175.' },
        { question: 'Discriminant of x² + 4x + 4 = 0:', options: ['-4', '0', '4', '16'], correctIndex: 1, explanation: '16 - 16 = 0.' },
        { question: 'Degrees in 1/3 of a full rotation:', options: ['90°', '120°', '150°', '180°'], correctIndex: 1, explanation: '120°.' },
        { question: 'If xy = 12 and x = 1.5, find 2y.', options: ['8', '12', '16', '24'], correctIndex: 2, explanation: 'y = 8 -> 2y = 16.' },
        { question: 'Greatest prime factor of 42:', options: ['2', '3', '7', '11'], correctIndex: 2, explanation: '42 = 2*3*7.' },
      ],
    ];

    const setIdx = (testNumber - 1) % 3;
    const rw = rwSets[setIdx];
    const m = mathSets[setIdx];

    const sections: ExamSection[] = [
      {
        title: `Digital SAT Set ${testNumber} · Module 1: Reading & Writing (Q1–15)`,
        instructions: 'Read carefully and answer Questions 1 to 15.',
        passageText: rw.passage,
      },
      {
        title: `Digital SAT Set ${testNumber} · Module 2: Mathematics (Q16–30)`,
        instructions: 'Solve algebra, geometry, functions, and data questions (16–30).',
      },
    ];

    const rawQuestions: ExamQuestion[] = [
      ...rw.questions.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
      ...m.map((q, i) => ({ ...q, id: 16 + i, sectionIndex: 1 })),
    ];

    return {
      examType: 'sat',
      testNumber,
      title: `Digital SAT · Mock Test ${testNumber} (30 Questions)`,
      subtitle: `Set ${testNumber} · Reading & Writing (15Q) + Math (15Q) · 45m Timer · Score Revealed at End`,
      durationMinutes: 45,
      sections,
      questions: balanceQuestionChoices(rawQuestions, testNumber * 5),
    };
  }

  // UZ DTM State Test Simulator (Tests 1, 2, 3)
  const dtmBanks: Array<{ b1: RawQ[]; b2: RawQ[]; b3: RawQ[] }> = [
    {
      b1: [
        { question: 'Alisher Navoiyning “Xamsa” asari nechta dostondan iborat?', options: ['3 ta', '4 ta', '5 ta', '7 ta'], correctIndex: 2, explanation: '“Xamsa” beshta dostondan tashkil topgan.' },
        { question: 'Samarqand Registonidagi eng qadimiy madrasa qaysi?', options: ['Sherdor', 'Tillakori', 'Ulug‘bek madrasasi', 'Bibixonim'], correctIndex: 2, explanation: 'Ulug‘bek madrasasi 1417–1420-yillarda qurilgan.' },
        { question: '2024 − 1991 ayirmasini toping:', options: ['31', '32', '33', '35'], correctIndex: 2, explanation: '33.' },
        { question: 'O‘zbekiston Respublikasi Davlat bayrog‘i qabul qilingan sana?', options: ['1991-yil 1-sentabr', '1991-yil 18-noyabr', '1992-yil 8-dekabr', '1992-yil 10-dekabr'], correctIndex: 1, explanation: '1991-yil 18-noyabr.' },
        { question: 'Qaysi so‘zda imlo xatosi yo‘q?', options: ['Maqsad', 'Maxsad', 'Maqsat', 'Maqzat'], correctIndex: 0, explanation: 'Maqsad.' },
        { question: 'Amir Temur saltanatining poytaxti qaysi shahar bo‘lgan?', options: ['Buxoro', 'Samarqand', 'Xiva', 'Toshkent'], correctIndex: 1, explanation: 'Samarqand.' },
        { question: '15% ning 200 dan qiymati nechaga teng?', options: ['20', '25', '30', '35'], correctIndex: 2, explanation: '30.' },
        { question: '“Ziji jadidi Ko‘ragoniy” muallifi kim?', options: ['Beruniy', 'Mirzo Ulug‘bek', 'Al-Farg‘oniy', 'Ibn Sino'], correctIndex: 1, explanation: 'Mirzo Ulug‘bek.' },
        { question: 'Bir kun necha daqiqadan iborat?', options: ['1200', '1440', '1600', '3600'], correctIndex: 1, explanation: '1440 daqiqa.' },
        { question: 'O‘zbek tilida nechta unli tovush mavjud?', options: ['5 ta', '6 ta', '8 ta', '10 ta'], correctIndex: 1, explanation: '6 ta unli tovush.' },
      ],
      b2: [
        { question: 'log₂(64) − log₃(27) ning qiymatini toping:', options: ['2', '3', '4', '5'], correctIndex: 1, explanation: '6 - 3 = 3.' },
        { question: 'Arifmetik progressiyada a₁ = 4, d = 5. a₁₀ ni toping:', options: ['45', '49', '50', '54'], correctIndex: 1, explanation: '49.' },
        { question: 'f(x) = x³ − 4x bo‘lsa, f′(2) hosilasi nechaga teng?', options: ['4', '6', '8', '12'], correctIndex: 2, explanation: '12 - 4 = 8.' },
        { question: 'sin²(35°) + cos²(35°) yig‘indisi:', options: ['0', '0.5', '1', '2'], correctIndex: 2, explanation: '1.' },
        { question: 'Perimetri 48 sm kvadrat yuzi nechaga teng?', options: ['96 sm²', '120 sm²', '144 sm²', '196 sm²'], correctIndex: 2, explanation: '144 sm².' },
        { question: 'x² − 7x + 12 < 0 tengsizlikda nechta butun yechim bor?', options: ['0', '1', '2', '3'], correctIndex: 0, explanation: '(3; 4) oraliqda 0 ta butun son.' },
        { question: '72 km/soat tezlik m/s da necha bo‘ladi?', options: ['15 m/s', '20 m/s', '25 m/s', '36 m/s'], correctIndex: 1, explanation: '20 m/s.' },
        { question: '20 kg jism 3 m/s² tezlanishda kuch (F):', options: ['40 N', '50 N', '60 N', '80 N'], correctIndex: 2, explanation: '60 N.' },
        { question: 'Geometrik progressiya b₁ = 3, q = 2. S₄ yig‘indi:', options: ['36', '42', '45', '48'], correctIndex: 2, explanation: '45.' },
        { question: 'Kosinusning eng katta qiymati:', options: ['0', '1', '2', 'π'], correctIndex: 1, explanation: '1.' },
      ],
      b3: [
        { question: '"By the time we arrived, the train ____ already ____."', options: ['has / left', 'had / left', 'was / leaving', 'will / leave'], correctIndex: 1, explanation: 'had left.' },
        { question: 'If I ____ enough time yesterday, I would have helped.', options: ['have', 'had', 'had had', 'would have'], correctIndex: 2, explanation: 'had had.' },
        { question: 'Right article: "____ Silk Road linked East and West."', options: ['A', 'An', 'The', '—'], correctIndex: 2, explanation: 'The.' },
        { question: 'Synonym of "reluctant":', options: ['Eager', 'Unwilling', 'Rapid', 'Generous'], correctIndex: 1, explanation: 'Unwilling.' },
        { question: 'She is interested ____ astrophysics.', options: ['on', 'at', 'in', 'with'], correctIndex: 2, explanation: 'interested in.' },
        { question: 'Passive: "This bridge ____ in 2010."', options: ['built', 'was built', 'has built', 'were built'], correctIndex: 1, explanation: 'was built.' },
        { question: 'Plural noun unchanged in form:', options: ['Shelf', 'Sheep', 'Leaf', 'Child'], correctIndex: 1, explanation: 'Sheep.' },
        { question: 'Find the odd word out:', options: ['Microscope', 'Telescope', 'Compass', 'Photograph'], correctIndex: 3, explanation: 'Photograph is not an optical/nav instrument.' },
        { question: '"I am tired," she said. → She said she ____ tired.', options: ['is', 'was', 'has been', 'will be'], correctIndex: 1, explanation: 'was.' },
        { question: 'I look forward to ____ from you soon.', options: ['hear', 'hearing', 'heard', 'be heard'], correctIndex: 1, explanation: 'hearing.' },
      ],
    },
    {
      b1: [
        { question: 'O‘zbekiston Konstitutsiyasi qabul qilingan sana?', options: ['1991-yil 1-sentabr', '1992-yil 8-dekabr', '1992-yil 2-iyul', '1994-yil 1-iyul'], correctIndex: 1, explanation: '1992-yil 8-dekabrda qabul qilingan.' },
        { question: '“Tib qonunlari” asari muallifi kim?', options: ['Al-Xorazmiy', 'Abu Ali ibn Sino', 'Al-Beruniy', 'Bobur'], correctIndex: 1, explanation: 'Abu Ali ibn Sino.' },
        { question: '3/4 + 5/8 yig‘indisini hisoblang:', options: ['8/12', '11/8', '9/8', '15/8'], correctIndex: 1, explanation: '6/8 + 5/8 = 11/8.' },
        { question: 'Qaysi shahar Xorazm vohasining qadimiy poytaxti?', options: ['Qo‘qon', 'Xiva', 'Termiz', 'Andijon'], correctIndex: 1, explanation: 'Xiva.' },
        { question: 'To‘g‘ri yozilgan so‘zni toping:', options: ['Muvaffaqiyat', 'Muvofaqiyat', 'Muvaffaqqiyat', 'Muvaffaqyat'], correctIndex: 0, explanation: 'Muvaffaqiyat.' },
        { question: 'Bir soat necha soniyaga teng?', options: ['600', '1800', '3600', '7200'], correctIndex: 2, explanation: '60 × 60 = 3600.' },
        { question: 'Algebra atamasi qaysi buyuk olim asaridan kelib chiqqan?', options: ['Muhammad al-Xorazmiy', 'Ulug‘bek', 'Pifagor', 'Nyuton'], correctIndex: 0, explanation: 'Al-Xorazmiyning "Al-jabr" asaridan.' },
        { question: 'O‘zbekiston milliy valyutasi “so‘m” muomalaga kiritilgan yil:', options: ['1991', '1992', '1994', '1996'], correctIndex: 2, explanation: '1994-yil 1-iyul.' },
        { question: '12 × 15 − 80 ifoda qiymati:', options: ['90', '100', '110', '120'], correctIndex: 1, explanation: '180 - 80 = 100.' },
        { question: '“Boburnoma” asari qaysi janrda yozilgan?', options: ['Doston', 'Memuar-tarixiy nasr', 'Dramatik', 'Ertak'], correctIndex: 1, explanation: 'Tarixiy memuar.' },
      ],
      b2: [
        { question: '√144 + √81 yig‘indisi nechaga teng?', options: ['19', '21', '23', '25'], correctIndex: 1, explanation: '12 + 9 = 21.' },
        { question: 'x² − 16 = 0 tenglama ildizlari ko‘paytmasi:', options: ['-16', '-4', '4', '16'], correctIndex: 0, explanation: '4 × (-4) = -16.' },
        { question: 'Uchburchakning ikki burchagi 45° va 65°. Uchinchi burchagi?', options: ['60°', '70°', '80°', '90°'], correctIndex: 1, explanation: '180 - 110 = 70°.' },
        { question: 'log₁₀(1000) + log₅(25) qiymatini toping:', options: ['4', '5', '6', '7'], correctIndex: 1, explanation: '3 + 2 = 5.' },
        { question: 'Doira radiusi 2 marta orttirilsa, yuzi necha marta ortadi?', options: ['2 marta', '4 marta', '6 marta', '8 marta'], correctIndex: 1, explanation: 'S = πr², shuning uchun 4 marta.' },
        { question: 'Om qonuni formulasi qaysi?', options: ['F = ma', 'I = U / R', 'E = mc²', 'P = mg'], correctIndex: 1, explanation: 'I = U / R.' },
        { question: '4! + 3! qiymatini hisoblang:', options: ['24', '28', '30', '36'], correctIndex: 2, explanation: '24 + 6 = 30.' },
        { question: 'f(x) = e^(2x) funksiyaning hosilasi:', options: ['e^(2x)', '2e^(2x)', '2xe', 'e^x'], correctIndex: 1, explanation: '2e^(2x).' },
        { question: 'Tezlanishning SI tizimidagi o‘lchov birligi:', options: ['m/s', 'm/s²', 'N·m', 'kg/m³'], correctIndex: 1, explanation: 'm/s².' },
        { question: 'cos(60°) + sin(30°) qiymatini toping:', options: ['0.5', '1', '1.5', '2'], correctIndex: 1, explanation: '0.5 + 0.5 = 1.' },
      ],
      b3: [
        { question: 'He apologized ____ arriving twenty minutes late.', options: ['to', 'for', 'at', 'about'], correctIndex: 1, explanation: 'apologize for.' },
        { question: 'Unless it ____, the outdoor match starts at five.', options: ['rains', 'rained', 'will rain', 'had rained'], correctIndex: 0, explanation: 'First conditional: present simple after Unless.' },
        { question: 'Comparative form of "far" (distance):', options: ['farer', 'farther', 'more far', 'farthest'], correctIndex: 1, explanation: 'farther.' },
        { question: 'Choose the countable noun:', options: ['Advice', 'Information', 'Luggage', 'Suggestion'], correctIndex: 3, explanation: 'Suggestion.' },
        { question: '"Rarely ____ such dedication in a first-year student."', options: ['I have seen', 'have I seen', 'I saw', 'seen I have'], correctIndex: 1, explanation: 'Inversion after Rarely.' },
        { question: 'Synonym of "efficient":', options: ['Wasteful', 'Productive', 'Clumsy', 'Delayed'], correctIndex: 1, explanation: 'Productive.' },
        { question: 'My sister suggested ____ the Botanical Garden.', options: ['to visit', 'visiting', 'visit', 'visited'], correctIndex: 1, explanation: 'suggest + gerund.' },
        { question: 'By noon tomorrow, we ____ the bridge inspection.', options: ['complete', 'will have completed', 'completed', 'completing'], correctIndex: 1, explanation: 'will have completed.' },
        { question: 'Neither Ali nor his friends ____ free tonight.', options: ['is', 'are', 'was', 'has'], correctIndex: 1, explanation: 'Plural closer noun -> are.' },
        { question: 'Preposition: "Responsible ____ quality control"', options: ['of', 'for', 'to', 'in'], correctIndex: 1, explanation: 'responsible for.' },
      ],
    },
    {
      b1: [
        { question: 'O‘zbekiston Respublikasi Mustaqillik kuni qachon nishonlanadi?', options: ['31-avgust', '1-sentabr', '8-dekabr', '21-mart'], correctIndex: 1, explanation: '1-sentabr.' },
        { question: '“O‘tkan kunlar” romani muallifi kim?', options: ['Cho‘lpon', 'Abdulla Qodiriy', 'Oybek', 'G‘afur G‘ulom'], correctIndex: 1, explanation: 'Abdulla Qodiriy.' },
        { question: '450 ning 20% i nechaga teng?', options: ['45', '75', '90', '110'], correctIndex: 2, explanation: '90.' },
        { question: 'Itchan-Qal’a yodgorligi qaysi shaharda joylashgan?', options: ['Buxoro', 'Xiva', 'Termiz', 'Marg‘ilon'], correctIndex: 1, explanation: 'Xiva.' },
        { question: 'Sinonim juftlikni toping:', options: ['Katta – kichik', 'Baland – yuksak', 'Oq – qora', 'Issiq – sovuq'], correctIndex: 1, explanation: 'Baland – yuksak.' },
        { question: '7³ qiymatini toping:', options: ['49', '243', '343', '512'], correctIndex: 2, explanation: '343.' },
        { question: 'O‘zbekiston eng uzun chegaraga ega qo‘shni davlat qaysi?', options: ['Tojikiston', 'Qozog‘iston', 'Turkmaniston', 'Qirg‘iziston'], correctIndex: 1, explanation: 'Qozog‘iston.' },
        { question: '3 km 450 m metrda qancha?', options: ['345 m', '3450 m', '30450 m', '34500 m'], correctIndex: 1, explanation: '3450 m.' },
        { question: '“Qutadg‘u bilig” asari muallifi kim?', options: ['Yusuf Xos Hojib', 'Ahmad Yassaviy', 'Navoiy', 'Mashrab'], correctIndex: 0, explanation: 'Yusuf Xos Hojib.' },
        { question: 'Tub sonni toping:', options: ['21', '27', '29', '39'], correctIndex: 2, explanation: '29 tub son.' },
      ],
      b2: [
        { question: '5x − 3 = 2x + 12 tenglamaning ildizi:', options: ['3', '4', '5', '6'], correctIndex: 2, explanation: '3x = 15 -> x = 5.' },
        { question: 'Diametri 14 sm aylana uzunligi (π ≈ 22/7):', options: ['22 sm', '44 sm', '66 sm', '88 sm'], correctIndex: 1, explanation: '22/7 × 14 = 44 sm.' },
        { question: '2⁶ + 3³ yig‘indisi:', options: ['64', '81', '91', '99'], correctIndex: 2, explanation: '64 + 27 = 91.' },
        { question: 'Kuch momenti birligi nima?', options: ['Joul', 'N·m', 'Vatt', 'Paskal'], correctIndex: 1, explanation: 'N·m.' },
        { question: 'A(1, 2) va B(7, 10) nuqtalar orasidagi masofa:', options: ['8', '10', '12', '14'], correctIndex: 1, explanation: '√(6²+8²) = 10.' },
        { question: 'sin(90°) − cos(0°) ayirmasi:', options: ['-1', '0', '1', '2'], correctIndex: 1, explanation: '1 - 1 = 0.' },
        { question: 'To‘g‘ri to‘rtburchak tomonlari 5 va 12. Diagonali?', options: ['13', '15', '17', '19'], correctIndex: 0, explanation: '13.' },
        { question: '100°C harorat Kelvinda (K ≈ °C + 273) necha bo‘ladi?', options: ['273 K', '373 K', '473 K', '173 K'], correctIndex: 1, explanation: '373 K.' },
        { question: '3/5 kasr necha foizga teng?', options: ['40%', '50%', '60%', '75%'], correctIndex: 2, explanation: '60%.' },
        { question: 'Kubning nechta qirrasi (edge) bor?', options: ['6', '8', '12', '24'], correctIndex: 2, explanation: '12 ta qirra.' },
      ],
      b3: [
        { question: 'Hardly had she spoken ____ everyone applauded.', options: ['than', 'when', 'while', 'as'], correctIndex: 1, explanation: 'Hardly ... when.' },
        { question: 'The bridge ____ repaired right now.', options: ['is being', 'has', 'was', 'had'], correctIndex: 0, explanation: 'Present continuous passive.' },
        { question: 'Antonym of "generous":', options: ['Kind', 'Stingy', 'Wealthy', 'Brave'], correctIndex: 1, explanation: 'Stingy.' },
        { question: 'It is high time we ____ home.', options: ['go', 'went', 'will go', 'gone'], correctIndex: 1, explanation: 'It is high time + past tense.' },
        { question: 'She prefers tea ____ coffee.', options: ['than', 'to', 'over', 'from'], correctIndex: 1, explanation: 'prefer X to Y.' },
        { question: 'Modal deduction: "His lights are off. He ____ asleep."', options: ['must be', 'can’t', 'ought', 'would'], correctIndex: 0, explanation: 'must be.' },
        { question: 'Correct spelling:', options: ['Accommodate', 'Acomodate', 'Accomodate', 'Acommodate'], correctIndex: 0, explanation: 'Double c, double m.' },
        { question: 'How ____ luggage did they bring?', options: ['many', 'much', 'few', 'several'], correctIndex: 1, explanation: 'Uncountable "luggage".' },
        { question: 'Conditional: "If water reaches 0°C, it ____."', options: ['freezes', 'froze', 'would freeze', 'freezing'], correctIndex: 0, explanation: 'Zero conditional.' },
        { question: 'Word meaning "extremely urgent":', options: ['Trivial', 'Imperative', 'Optional', 'Gradual'], correctIndex: 1, explanation: 'Imperative.' },
      ],
    },
  ];

  const pickedDtm = dtmBanks[(testNumber - 1) % 3];
  const sections: ExamSection[] = [
    {
      title: `DTM Variant ${testNumber} · Blok 1: Majburiy fanlar (Q1–10)`,
      instructions: 'Ona tili, Tarix va Matematika majburiy blok savollari (1–10).',
    },
    {
      title: `DTM Variant ${testNumber} · Blok 2: Matematika & Fizika (Q11–20)`,
      instructions: 'Asosiy fan yo‘nalishi savollari (11–20).',
    },
    {
      title: `DTM Variant ${testNumber} · Blok 3: Ingliz tili (Q21–30)`,
      instructions: 'Ingliz tili DTM blok savollari (21–30).',
    },
  ];

  const rawQuestions: ExamQuestion[] = [
    ...pickedDtm.b1.map((q, i) => ({ ...q, id: i + 1, sectionIndex: 0 })),
    ...pickedDtm.b2.map((q, i) => ({ ...q, id: 11 + i, sectionIndex: 1 })),
    ...pickedDtm.b3.map((q, i) => ({ ...q, id: 21 + i, sectionIndex: 2 })),
  ];

  return {
    examType: 'dtm',
    testNumber,
    title: `O‘zbekiston DTM · Variant ${testNumber} (30 Savol)`,
    subtitle: `Variant ${testNumber} · Majburiy (10Q) + Matematika/Fizika (10Q) + Ingliz tili (10Q) · 45 Daqiqa`,
    durationMinutes: 45,
    sections,
    questions: balanceQuestionChoices(rawQuestions, testNumber * 3),
  };
}
