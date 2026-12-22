import type { EventContent, EventIconName, FestEvent } from "./data";

type StarterEventDefinition = {
  slug: string;
  title: string;
  category: string;
  description: string;
  icon: EventIconName;
  format: string;
  focus: string;
  heroImage: string;
};

const definitions: StarterEventDefinition[] = [
  {
    slug: "71000000-0000-4000-8000-000000000001",
    title: "Tech Fest",
    category: "College Fest",
    description: "A campus celebration of technology, creativity, and student innovation.",
    icon: "innovation",
    format: "Fest showcase",
    focus: "Explore technology, creativity, and student-led ideas.",
    heroImage: "/nnrg-campus-banner.png",
  },
  {
    slug: "71000000-0000-4000-8000-000000000002",
    title: "Code Mania",
    category: "Programming",
    description: "Solve programming challenges and demonstrate clear, efficient problem-solving.",
    icon: "champ",
    format: "Programming challenge",
    focus: "Logical thinking, algorithms, and clear implementation.",
    heroImage: "/event-heroes/future-lab.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000003",
    title: "Quiz",
    category: "Technical Quiz",
    description: "Compete in a team quiz covering technology, computing, and general knowledge.",
    icon: "quiz",
    format: "Technical quiz",
    focus: "Technology, computing, and general knowledge.",
    heroImage: "/event-heroes/quiz.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000004",
    title: "Python Champs",
    category: "Programming",
    description: "Build Python solutions to practical programming problems.",
    icon: "champ",
    format: "Python coding challenge",
    focus: "Python fundamentals and practical problem-solving.",
    heroImage: "/event-heroes/future-lab.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000005",
    title: "C King",
    category: "Programming",
    description: "Test your C programming fundamentals through timed coding challenges.",
    icon: "champ",
    format: "C programming challenge",
    focus: "C fundamentals, logic, and timed problem-solving.",
    heroImage: "/event-heroes/future-lab.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000006",
    title: "Web Wizard",
    category: "Web Development",
    description: "Design and build a web experience that solves a clearly defined problem.",
    icon: "design",
    format: "Web development challenge",
    focus: "Useful interactions, thoughtful design, and a clear idea.",
    heroImage: "/event-heroes/app-expo.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000007",
    title: "App Expo",
    category: "Innovation",
    description: "Present an application prototype and explain its value to users.",
    icon: "expo",
    format: "Prototype showcase",
    focus: "The user problem, the app idea, and how the prototype helps.",
    heroImage: "/event-heroes/app-expo.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000008",
    title: "Paper Presentation",
    category: "Research",
    description: "Present technical research and answer questions from the judging panel.",
    icon: "paper",
    format: "Research presentation",
    focus: "A clear research question, method, findings, and presentation.",
    heroImage: "/event-heroes/paper-presentation.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000009",
    title: "Cyber Hunt",
    category: "Cybersecurity",
    description: "Work through cybersecurity puzzles and explain your approach.",
    icon: "cyber",
    format: "Cybersecurity challenge",
    focus: "Careful reasoning and cybersecurity-themed puzzles.",
    heroImage: "/event-heroes/quiz.jpeg",
  },
  {
    slug: "71000000-0000-4000-8000-000000000010",
    title: "Tech Treasure Hunt",
    category: "Problem Solving",
    description: "Follow technical clues and solve challenges with your team.",
    icon: "mind",
    format: "Team clue challenge",
    focus: "Technical clues, problem-solving, and teamwork.",
    heroImage: "/event-heroes/quiz.jpeg",
  },
];

function createEventContent(event: StarterEventDefinition): EventContent {
  return {
    overviewTitle: `About ${event.title}`,
    overview: `${event.description} Official rules, schedule, venue, and registration details will be announced by the organizers.`,
    metrics: [
      {
        label: "EVENT FORMAT",
        value: event.format,
        description: "Participation rules will be confirmed by the organizers.",
      },
      {
        label: "REGISTRATION FEE",
        value: "To be announced",
        description: "The fee will be published before registration opens.",
      },
      {
        label: "SCHEDULE",
        value: "To be announced",
        description: "The event date and venue will be confirmed by the organizers.",
      },
    ],
    sections: [
      {
        icon: "info",
        label: "OFFICIAL DETAILS",
        title: "Event information is being finalized",
        description: "These previews introduce the event themes; final participation details are pending.",
        items: [
          "Event date and venue: To be announced.",
          "Registration fee and participation rules: To be announced.",
        ],
      },
    ],
  };
}

export const starterEventCatalog: FestEvent[] = definitions.map((event, index) => ({
  ...event,
  number: String(index + 1).padStart(2, "0"),
  department: "CSE",
  bring: "Official schedule and venue to be announced.",
  content: createEventContent(event),
  registrationOpen: false,
}));

export function getStarterEventBySlug(slug: string) {
  return starterEventCatalog.find((event) => event.slug === slug) ?? null;
}
