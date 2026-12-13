// Short editorial readings in the Rider–Waite–Smith tradition. These are
// symbolic references, not predictions. Artwork notes refer to Oracle's deck.
const majorMeanings = [
  "A first step into the unknown; openness can help, but enthusiasm can outrun preparation.",
  "Making deliberate use of the tools and skills already at hand.",
  "Quiet attention and intuition; notice what is not obvious before acting.",
  "Nurturing something so it can grow; creativity, care and room to develop.",
  "Structure, boundaries and taking responsibility for a decision.",
  "Learning through a tradition, a teacher or a shared set of rules.",
  "Choosing in line with one's values; mutual commitment rather than attraction alone.",
  "Making progress by giving competing impulses a single direction.",
  "Patience and self-command; gentle persistence rather than force.",
  "Stepping away from noise to reflect and find one's own direction.",
  "Changing circumstances; a turning point not wholly within one's control.",
  "A fair choice that takes facts, responsibility and consequences into account.",
  "A pause can reveal another point of view; pushing harder may not help.",
  "An ending that makes room for change; not a prediction of physical death.",
  "Finding a workable balance by making measured adjustments.",
  "Noticing an attachment, habit or bargain that limits one's freedom.",
  "A sudden disruption exposes what was already unstable.",
  "Renewed hope and perspective after a difficult spell.",
  "Uncertainty and misleading impressions; distinguish fear from what is known.",
  "Clarity, vitality and the freedom to enjoy what is working.",
  "Taking stock honestly and deciding what to do differently.",
  "Completion and integration; bringing a whole cycle to a satisfying close.",
] as const;

const minorMeanings = {
  cups: [
    "An opening for affection, creativity or a fresh emotional response.",
    "Mutual recognition, reciprocity or a partnership finding common ground.",
    "Celebrating with others and drawing strength from friendship.",
    "Disengagement or dissatisfaction that can make an offer easy to overlook.",
    "Grieving what is lost while noticing what still remains.",
    "Memory, familiarity and kindness; the past can comfort or colour the present.",
    "Many imagined possibilities; check which choices are real and workable.",
    "Leaving something familiar in search of something more meaningful.",
    "Enjoying satisfaction without assuming every wish will be fulfilled.",
    "Shared contentment, belonging and emotional support.",
    "A tender or imaginative impulse worth taking seriously.",
    "Following a feeling or an ideal; notice where hope runs ahead of reality.",
    "Emotional awareness and compassionate attention.",
    "Staying steady with strong feelings rather than suppressing them or being swept away.",
  ],
  pentacles: [
    "A tangible opportunity that needs practical follow-through.",
    "Juggling demands flexibly while accepting limits on time or resources.",
    "Learning and building through skilled collaboration and feedback.",
    "Protecting resources; holding on too tightly can also block progress.",
    "Material strain or isolation; look for practical support rather than enduring alone.",
    "Giving or receiving support and noticing who controls its terms.",
    "Pausing to see whether sustained effort is bearing fruit.",
    "Apprenticeship and mastery earned by patient, repeated practice.",
    "Enjoying the independence and stability built through one's own effort.",
    "Long-term security, continuity and resources shared across generations.",
    "Taking a practical opportunity as a chance to learn.",
    "Slow, dependable progress supported by routine and follow-through.",
    "Practical care that makes daily life more sustainable.",
    "Responsible stewardship and the ability to make something durable.",
  ],
  swords: [
    "A clear idea, decisive distinction or honest conversation.",
    "A stalemate; more clarity or a deliberate choice is needed.",
    "A painful truth, disappointment or grief that should be acknowledged.",
    "Rest and recovery before returning to a demanding problem.",
    "A victory that may cost more than it is worth.",
    "Moving away from strain, even if the transition is unfinished.",
    "Discretion or an indirect approach; ask whether secrecy is helping or undermining trust.",
    "Feeling trapped; distinguish actual limits from assumptions.",
    "Worry that can amplify a problem beyond what is known.",
    "An exhausting ending; recognise what can no longer be sustained.",
    "Curiosity, questions and the need to verify information.",
    "Fast, direct action that risks missing nuance.",
    "Clear judgment, candid speech and well-defined boundaries.",
    "Fair, reasoned decisions grounded in evidence.",
  ],
  wands: [
    "An initial spark of energy or enthusiasm worth exploring.",
    "Planning a direction before committing to the next move.",
    "Looking ahead after the first steps and preparing for wider opportunities.",
    "A milestone or a welcome moment of stability and celebration.",
    "Friction and rival approaches; disagreement can sharpen a plan.",
    "Recognition for progress or a win worth acknowledging.",
    "Holding one's position under pressure and choosing which challenges to take on.",
    "Rapid movement and messages once a situation opens up.",
    "Persistence tempered by fatigue; protect the energy still available.",
    "Carrying too much; decide what can be handed off or put down.",
    "Curiosity and willingness to try an unfamiliar direction.",
    "Bold momentum that benefits from enough focus to follow through.",
    "Warm, confident initiative that can bring others along.",
    "Leading a direction with conviction and a sense of the larger goal.",
  ],
} as const;

const verifiedArtwork: Partial<Record<string, string>> = {
  "major-0": "A black cat in travelling clothes steps near the edge of a cliff.",
  "minor-pentacles-8": "A black cat works at a bench surrounded by patterned coins.",
  "major-21": "A black cat stands inside an oval wreath.",
  "major-9": "A hooded cat holds a lantern.",
  "major-12": "A cat hangs upside down by one leg.",
  "major-14": "A winged cat pours liquid from one cup into another.",
};

export function getTarotCardContext(card: {
  id: string;
  arcana: "major" | "minor";
  suit?: keyof typeof minorMeanings;
  number?: number;
}): { meaning?: string; artwork?: string } {
  const meaning = card.number === undefined
    ? undefined
    : card.arcana === "major"
      ? majorMeanings[card.number]
      : card.suit ? minorMeanings[card.suit][card.number - 1] : undefined;
  return { meaning, artwork: verifiedArtwork[card.id] };
}
