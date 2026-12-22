export type EventIconName =
  | "paper"
  | "champ"
  | "expo"
  | "mind"
  | "innovation"
  | "pitch"
  | "quiz"
  | "poster"
  | "design"
  | "ai"
  | "data"
  | "cyber";

export type EventMetric = {
  label: string;
  value: string;
  description: string;
};

export type EventInfoIconName =
  | "calendar"
  | "document"
  | "presentation"
  | "code"
  | "debug"
  | "terminal"
  | "trophy"
  | "brain"
  | "timer"
  | "shield"
  | "target"
  | "idea"
  | "checklist"
  | "info"
  | "people";

export type EventInfoSection = {
  icon: EventInfoIconName;
  label: string;
  title: string;
  description?: string;
  items: string[];
};

export type EventContent = {
  overviewTitle: string;
  overview: string;
  metrics: EventMetric[];
  sections: EventInfoSection[];
};

export type EventDisplayDetails = {
  focus: string;
  bring: string;
  overviewTitle: string;
  overview: string;
  sections: EventInfoSection[];
};

export type EventRegistration = {
  teamFormat: "individual" | "up-to-two" | "exactly-two" | "two-or-three" | "demo-team";
  fee: string;
  teamSize: string;
  paymentAmount?: number;
  registrationDeadline?: string;
  registrationsRemaining?: number;
  upiId?: string;
  payee?: string;
};

export type FestEvent = {
  slug: string;
  number: string;
  category: string;
  department: string;
  title: string;
  description: string;
  icon: EventIconName;
  format: string;
  focus: string;
  bring: string;
  heroImage?: string;
  content?: EventContent;
  registration?: EventRegistration;
  registrationOpen?: boolean;
  isDemo?: boolean;
};

export const events: FestEvent[] = [
  {
    slug: "paper-presentation",
    number: "01",
    category: "RESEARCH",
    department: "CSE",
    title: "Paper Presentation",
    description:
      "Present your research, share your perspective, and put your ideas in front of a panel.",
    icon: "paper",
    format: "Research presentation",
    focus: "CSE-related research, clear writing, and a confident oral presentation.",
    bring: "An IEEE-formatted paper and a concise presentation of your work.",
    heroImage: "/event-heroes/paper-presentation.jpeg",
    registration: {
      teamFormat: "up-to-two",
      fee: "INR 400 per team",
      teamSize: "Up to 2 participants",
    },
    content: {
      overviewTitle: "Ideas that move technology forward.",
      overview:
        "Present research on a CSE-related topic. Teams of up to two are welcome, including participants from different colleges.",
      metrics: [
        {
          label: "TEAM FORMAT",
          value: "Max. 2",
          description: "Participants per paper",
        },
        {
          label: "REGISTRATION FEE",
          value: "INR 400",
          description: "Per team of two",
        },
        {
          label: "PRESENTATION",
          value: "8 + 2",
          description: "Minutes to present, then Q&A",
        },
      ],
      sections: [
        {
          icon: "calendar",
          label: "PLAN AHEAD",
          title: "Important deadlines",
          items: [
            "Full paper submission: 18 January 2027",
            "Registration payment: 22 January 2027",
            "Oral presentation file: 29 January 2027",
            "Event day: 29 January 2027 · NNRG College Seminar Hall",
          ],
        },
        {
          icon: "document",
          label: "SUBMISSION SPECIFICATIONS",
          title: "Paper structure & IEEE format",
          items: [
            "Use IEEE format; papers must be no longer than 15 pages.",
            "Submit a .docx soft copy. Abstracts must be at most 250 words.",
            "Include an abstract, introduction, results, conclusion, and references, along with the required indexes and lists of figures and tables.",
            "Email the abstract and full paper to nnrgcsepaperpresentation@gmail.com.",
          ],
        },
        {
          icon: "presentation",
          label: "PRESENTATION",
          title: "Prepare for the panel",
          items: [
            "Selected teams have 8 minutes to present and 2 minutes for questions.",
            "Bring a hard copy of the paper. Any video must fit within the allotted time.",
            "Use clear slides with diagrams and results rather than dense paragraphs.",
          ],
        },
        {
          icon: "checklist",
          label: "SUGGESTED PREPARATION",
          title: "Make the research easy to follow",
          items: [
            "State the research question and contribution early in the presentation.",
            "Use figures and results to explain the method instead of filling slides with text.",
            "Practice the 8-minute presentation and leave room for the 2-minute Q&A.",
          ],
        },
      ],
    },
  },
  {
    slug: "pro-champs",
    number: "02",
    category: "PROGRAMMING",
    department: "CSE",
    title: "Pro Champs",
    description:
      "Three rounds test your C knowledge, debugging instincts, and ability to build a working program.",
    icon: "champ",
    format: "Solo C programming contest",
    focus: "C fundamentals, debugging, correctness, and coding standards.",
    bring: "Your C skills, a sharp eye for bugs, and a problem-solving mindset.",
    registration: {
      teamFormat: "individual",
      fee: "INR 100 per participant",
      teamSize: "Individual entry",
    },
    content: {
      overviewTitle: "Where your C skills get tested.",
      overview:
        "Compete individually in a C programming contest covering what you know, how you debug, and how you build.",
      metrics: [
        {
          label: "FORMAT",
          value: "Solo",
          description: "Individual participation",
        },
        {
          label: "PARTICIPATION FEE",
          value: "INR 100",
          description: "Per participant",
        },
        {
          label: "ROUNDS",
          value: "03",
          description: "Quiz, debug, then build",
        },
      ],
      sections: [
        {
          icon: "checklist",
          label: "ROUND 01",
          title: "C quiz",
          items: [
            "Answer objective questions on C programming.",
            "Top performers qualify for the next round.",
          ],
        },
        {
          icon: "debug",
          label: "ROUND 02",
          title: "Debug the program",
          items: [
            "Find and fix errors in a given program.",
            "Scoring considers the errors fixed and the final output.",
          ],
        },
        {
          icon: "terminal",
          label: "ROUND 03",
          title: "Build and test",
          items: [
            "Develop a program that passes the supplied test cases.",
            "Scoring considers correctness, efficiency, and coding standards.",
          ],
        },
        {
          icon: "trophy",
          label: "RECOGNITION",
          title: "Celebrate outstanding work",
          items: [
            "The top two participants receive appreciation certificates.",
            "Every participant receives a participation certificate.",
            "The event date and slot are to be announced.",
          ],
        },
        {
          icon: "code",
          label: "SUGGESTED PRACTICE",
          title: "Warm up your problem-solving",
          items: [
            "Review core C syntax and trace small programs by hand.",
            "Practice locating compile-time, runtime, and logic errors.",
            "Treat these as general preparation tips; the official syllabus is not specified here.",
          ],
        },
      ],
    },
  },
  {
    slug: "app-expo",
    number: "03",
    category: "INNOVATION",
    department: "CSE",
    title: "App Expo",
    description:
      "Present an application or innovative idea in one focused round.",
    icon: "expo",
    format: "Two-person team presentation",
    focus: "An application or original idea, explained clearly and creatively.",
    bring: "Your app, prototype, or a well-developed idea to present.",
    heroImage: "/event-heroes/app-expo.jpeg",
    registration: {
      teamFormat: "exactly-two",
      fee: "INR 200 per team",
      teamSize: "Exactly 2 participants",
    },
    content: {
      overviewTitle: "Show the world your idea.",
      overview:
        "App Expo celebrates student innovation. Teams present an application or an original idea in a single round.",
      metrics: [
        {
          label: "TEAM FORMAT",
          value: "02",
          description: "Members per team",
        },
        {
          label: "REGISTRATION FEE",
          value: "INR 200",
          description: "Per team",
        },
        {
          label: "PRESENTATION",
          value: "8 + 2",
          description: "Minutes to present, then Q&A",
        },
      ],
      sections: [
        {
          icon: "checklist",
          label: "EVENT RULES",
          title: "One round. One idea.",
          items: [
            "Each team must have exactly two members.",
            "Teams present an application or an innovative idea.",
            "The presentation lasts 8 minutes, followed by 2 minutes for questions and discussion.",
          ],
        },
        {
          icon: "trophy",
          label: "RECOGNITION",
          title: "Celebrate outstanding work",
          items: [
            "The top two teams receive appreciation certificates.",
            "Every participant receives a participation certificate.",
          ],
        },
        {
          icon: "calendar",
          label: "PLAN AHEAD",
          title: "Event schedule",
          items: [
            "The date and presentation slot are to be announced.",
            "Registration is open; payment details are verified by the organizers.",
          ],
        },
        {
          icon: "presentation",
          label: "DEMO PREPARATION",
          title: "Make the prototype easy to explore",
          items: [
            "Prepare a short walkthrough that shows the app's key user journey.",
            "Keep a backup recording or screenshots in case a live demo is unavailable.",
            "Clearly identify which parts are working and which are still a concept.",
          ],
        },
      ],
    },
  },
  {
    slug: "mind-freak",
    number: "04",
    category: "QUIZ",
    department: "CSE",
    title: "Mind Freak",
    description:
      "Fifty questions on core subjects lead into a rapid-fire showdown for the top 15 teams.",
    icon: "mind",
    format: "Two-round team quiz",
    focus: "Core-subject knowledge, speed, and accurate answers under pressure.",
    bring: "A team of two or three, quick thinking, and a fair-play mindset.",
    heroImage: "/event-heroes/quiz.jpeg",
    registration: {
      teamFormat: "two-or-three",
      fee: "INR 300 per team",
      teamSize: "2–3 participants",
    },
    content: {
      overviewTitle: "Test how fast you think.",
      overview:
        "Mind Freak is a two-round quiz on core subjects: a 50-question MCQ round followed by a rapid-fire finale.",
      metrics: [
        {
          label: "TEAM FORMAT",
          value: "2–3",
          description: "Members per team",
        },
        {
          label: "REGISTRATION FEE",
          value: "INR 300",
          description: "Per team",
        },
        {
          label: "ROUND 01",
          value: "50",
          description: "Core-subject MCQs",
        },
      ],
      sections: [
        {
          icon: "brain",
          label: "ROUND 01",
          title: "The 50-question quiz",
          items: [
            "Answer multiple-choice questions from core subjects.",
            "The top 15 teams advance to the rapid-fire round.",
            "Questions are typically timed at 60 seconds each.",
          ],
        },
        {
          icon: "timer",
          label: "ROUND 02",
          title: "Rapid fire",
          items: [
            "Answer each question in approximately 10–30 seconds.",
            "Speed and accuracy both count; there are no long pauses between questions.",
            "Ties may be settled with a bonus question or a fastest-finger-first round.",
          ],
        },
        {
          icon: "shield",
          label: "FAIR PLAY",
          title: "Play it straight",
          items: [
            "No search engines, books, or outside help during the quiz.",
            "Incorrect answers earn no marks.",
            "The schedule is to be announced; join on time and follow organizer instructions.",
          ],
        },
        {
          icon: "trophy",
          label: "RECOGNITION",
          title: "Celebrate outstanding work",
          items: [
            "The top two teams receive appreciation certificates.",
            "Every participant receives a participation certificate.",
          ],
        },
        {
          icon: "people",
          label: "SUGGESTED PREPARATION",
          title: "Coordinate as a team",
          items: [
            "Agree on a simple way to confer and submit each answer.",
            "Practice concise responses so the team can move quickly in a rapid-fire round.",
            "These are preparation tips, not additional official rules.",
          ],
        },
      ],
    },
  },
  {
    slug: "future-lab",
    number: "05",
    category: "AI & INNOVATION",
    department: "AIML",
    title: "Future lab",
    description: "Explore new tools and shape an idea into a working prototype.",
    icon: "innovation",
    format: "Emerging technology showcase",
    focus: "Experiment with new tools and think about how they can solve useful problems.",
    bring: "Questions, ideas, and an open mind for trying something new.",
    heroImage: "/event-heroes/future-lab.jpeg",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Prototype a more useful tomorrow.",
      overview:
        "Future Lab is a sample event concept for exploring emerging technology through a small, practical prototype. Its format and logistics are placeholders for this demo site and must be confirmed by the organizers.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Demo",
          description: "Sample technology showcase",
        },
        {
          label: "FOCUS",
          value: "Build",
          description: "Turn a problem into a testable idea",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "target",
          label: "START WITH A PROBLEM",
          title: "Pick a useful challenge",
          items: [
            "Choose a real problem in education, accessibility, sustainability, or campus life.",
            "Describe who experiences the problem and why current solutions fall short.",
            "Keep the scope small enough to explain and demonstrate clearly.",
          ],
        },
        {
          icon: "code",
          label: "MAKE A PROTOTYPE",
          title: "Show how your idea works",
          items: [
            "A clickable mock-up, model, or working proof of concept is suitable for this sample format.",
            "Explain which technology you used and what you learned while building.",
            "Label assumptions and unfinished features rather than presenting them as complete.",
          ],
        },
        {
          icon: "presentation",
          label: "SAMPLE PRESENTATION",
          title: "Tell the story behind the build",
          items: [
            "Introduce the problem, intended users, proposed solution, and a short demonstration.",
            "Mention limitations, privacy considerations, and what you would improve next.",
            "Presentation timing and judging criteria are placeholders and must be confirmed.",
          ],
        },
        {
          icon: "info",
          label: "BEFORE YOU REGISTER",
          title: "Demo details are not official",
          items: [
            "The event date, team size, fee, eligibility, and final format have not been provided.",
            "Contact the organizers before making travel or payment plans.",
            "This page is demonstration content, not an official event notice.",
          ],
        },
        {
          icon: "shield",
          label: "RESPONSIBLE BUILDING",
          title: "Design with people in mind",
          items: [
            "Collect only the information your prototype truly needs.",
            "Explain limitations and avoid presenting untested results as facts.",
            "Get permission before using other people's data, images, or work.",
          ],
        },
      ],
    },
  },
  {
    slug: "startup-pitch",
    number: "06",
    category: "IDEAS",
    department: "CSE",
    title: "Startup pitch",
    description: "Share a big idea, tell its story, and make your case.",
    icon: "pitch",
    format: "Idea presentation",
    focus: "Explain the problem, the people it affects, and your proposed solution.",
    bring: "A clear idea, a little research, and the confidence to tell its story.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Pitch the change you want to make.",
      overview:
        "Startup Pitch is a sample page for presenting a product or service concept. The sample guidance below can help teams prepare, but the official rules and schedule still need organizer confirmation.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Pitch",
          description: "Sample idea presentation",
        },
        {
          label: "CORE STORY",
          value: "Problem → solution",
          description: "Explain the value to a clear audience",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "target",
          label: "THE OPPORTUNITY",
          title: "Start with the customer",
          items: [
            "Describe the problem and the people who face it.",
            "Share what you learned from research, interviews, or observation.",
            "Be specific about why existing alternatives are not enough.",
          ],
        },
        {
          icon: "idea",
          label: "THE PROPOSAL",
          title: "Explain your solution",
          items: [
            "Show the product or service and the main benefit it delivers.",
            "Describe how a user would discover and use the solution.",
            "Call out the riskiest assumption and how you would test it.",
          ],
        },
        {
          icon: "presentation",
          label: "SAMPLE PITCH FLOW",
          title: "Make each slide count",
          items: [
            "Problem and audience → solution → evidence → delivery model → next step.",
            "Use a simple visual or prototype instead of dense paragraphs.",
            "The time limit, judging rubric, and team format on this demo page are not official.",
          ],
        },
        {
          icon: "info",
          label: "BEFORE YOU REGISTER",
          title: "Confirm the real event details",
          items: [
            "The date, team size, fee, eligibility, and registration deadline are to be announced.",
            "Ask organizers whether prototypes, slides, or supporting material are required.",
            "This page is demonstration content, not an official event notice.",
          ],
        },
        {
          icon: "checklist",
          label: "SAMPLE VALIDATION",
          title: "Bring evidence, not just assumptions",
          items: [
            "Talk to a few people in the intended audience and capture what you learned.",
            "Show a small test or prototype that supports your proposed solution.",
            "Separate observed evidence from future plans in your pitch.",
          ],
        },
      ],
    },
  },
  {
    slug: "tech-quiz",
    number: "07",
    category: "KNOWLEDGE",
    department: "DS",
    title: "Tech quiz",
    description: "Put your tech knowledge and quick thinking to the test.",
    icon: "quiz",
    format: "Technology quiz",
    focus: "Connect what you know across computing, technology, and digital culture.",
    bring: "A curious mind, quick thinking, and a willingness to take a guess.",
    heroImage: "/event-heroes/quiz.jpeg",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "A fast-paced test of tech curiosity.",
      overview:
        "Tech Quiz is a sample event concept spanning computing, digital culture, and technology. The rounds below are illustrative only; confirm the official format with the organizers.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Quiz",
          description: "Sample knowledge challenge",
        },
        {
          label: "TOPICS",
          value: "Technology",
          description: "Computing, products, and digital culture",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "checklist",
          label: "SAMPLE ROUND 01",
          title: "Quick-fire fundamentals",
          items: [
            "Try short questions about programming concepts and computer systems.",
            "Read each question carefully before committing to an answer.",
            "The sample round structure and scoring are not official rules.",
          ],
        },
        {
          icon: "code",
          label: "SAMPLE ROUND 02",
          title: "Spot the output",
          items: [
            "Reason through a short code snippet or a technology scenario.",
            "Explain the key clue that led to your answer.",
            "The official round count and topics will be announced by organizers.",
          ],
        },
        {
          icon: "timer",
          label: "SAMPLE FINAL",
          title: "Think under pressure",
          items: [
            "A sample rapid-fire round can reward both accuracy and composure.",
            "If a question is unfamiliar, make a considered guess and move on.",
            "No timing, tie-break, or prize details are confirmed on this demo page.",
          ],
        },
        {
          icon: "info",
          label: "BEFORE YOU REGISTER",
          title: "Demo details are not official",
          items: [
            "The event date, team size, fee, eligibility, and final rules have not been provided.",
            "Check with organizers for allowed devices and participant requirements.",
            "This page is demonstration content, not an official event notice.",
          ],
        },
        {
          icon: "people",
          label: "SAMPLE TEAM STRATEGY",
          title: "Think together, answer clearly",
          items: [
            "If teams are allowed, agree on who will communicate the final response.",
            "Use elimination to narrow options before making a guess.",
            "Team size and participation rules remain unconfirmed for this demo event.",
          ],
        },
      ],
    },
  },
  {
    slug: "poster-presentation",
    number: "08",
    category: "RESEARCH & COMMUNICATION",
    department: "AIML · DS",
    title: "Poster Presentation",
    description:
      "Turn a technical idea into a clear visual story that people can understand at a glance.",
    icon: "poster",
    format: "Research poster showcase",
    focus: "Explain one question, one approach, and one key takeaway.",
    bring: "A readable poster and a concise explanation of your work.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Make your idea easy to explore.",
      overview:
        "Poster Presentation is a sample event concept for sharing a technical project or research idea visually. All requirements below are illustrative and must be confirmed by the organizers.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Poster",
          description: "Sample research showcase",
        },
        {
          label: "FOCUS",
          value: "Clarity",
          description: "One idea, explained visually",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "target",
          label: "THE STORY",
          title: "Start with one clear question",
          items: [
            "Describe the problem and why it matters to a specific audience.",
            "State the main question or goal near the top of the poster.",
            "Keep the conclusion connected to the evidence you can show.",
          ],
        },
        {
          icon: "document",
          label: "POSTER STRUCTURE",
          title: "Guide the reader through your work",
          items: [
            "Use a simple flow such as problem, approach, result, and takeaway.",
            "Prefer short captions, diagrams, and readable labels over dense paragraphs.",
            "Identify sources and acknowledge collaborators where applicable.",
          ],
        },
        {
          icon: "presentation",
          label: "PRESENT YOUR POSTER",
          title: "Prepare a short explanation",
          items: [
            "Practice a brief overview, then invite questions about the details.",
            "Point to the relevant visual as you explain each step.",
            "Presentation time and judging criteria are not confirmed for this demo.",
          ],
        },
        {
          icon: "info",
          label: "DEMO DETAILS",
          title: "Confirm the official requirements",
          items: [
            "Poster dimensions, file format, team size, venue, and schedule are to be announced.",
            "This sample event has no confirmed fee, award, or eligibility criteria.",
            "Check with organizers before printing materials or making plans.",
          ],
        },
      ],
    },
  },
  {
    slug: "ai-prototype-sprint",
    number: "09",
    category: "AI & INNOVATION",
    department: "AIML",
    title: "AI Prototype Sprint",
    description:
      "Explore a practical problem and build a small, responsible AI-assisted prototype.",
    icon: "ai",
    format: "Sample AI prototype sprint",
    focus: "Useful problem framing, a testable idea, and responsible AI use.",
    bring: "A problem worth solving and a simple way to demonstrate your idea.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Build a small idea with a real purpose.",
      overview:
        "AI Prototype Sprint is a sample AIML event concept. Its sample workflow can help teams think through an idea, but the official tools, rules, schedule, and judging criteria must be confirmed.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Prototype",
          description: "Illustrative build challenge",
        },
        {
          label: "FOCUS",
          value: "Responsible AI",
          description: "Useful, transparent, human-centered ideas",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "target",
          label: "CHOOSE A PROBLEM",
          title: "Begin with a real user need",
          items: [
            "Describe who experiences the problem and how you know it exists.",
            "Define a small outcome that a prototype can demonstrate.",
            "Avoid collecting personal information unless it is essential and authorized.",
          ],
        },
        {
          icon: "code",
          label: "BUILD A PROTOTYPE",
          title: "Show the idea in action",
          items: [
            "A mock-up or small proof of concept is enough to explain the approach.",
            "Use sample data where possible and label assumptions clearly.",
            "Explain what the system can and cannot do.",
          ],
        },
        {
          icon: "shield",
          label: "RESPONSIBLE AI",
          title: "Make limitations visible",
          items: [
            "Check for unreliable outputs and describe how a person can review them.",
            "Do not present generated or unverified claims as established facts.",
            "Use only data, models, and media you have permission to work with.",
          ],
        },
        {
          icon: "info",
          label: "DEMO DETAILS",
          title: "Official sprint information is pending",
          items: [
            "Team size, approved tools, event duration, fee, and prizes are not confirmed.",
            "The sample guidance is not an official competition rulebook.",
            "Contact organizers before relying on any event logistics.",
          ],
        },
      ],
    },
  },
  {
    slug: "data-storytelling",
    number: "10",
    category: "DATA SCIENCE",
    department: "DS",
    title: "Data Storytelling",
    description:
      "Find a useful insight in a dataset and communicate it with thoughtful visuals.",
    icon: "data",
    format: "Data analysis and visualization showcase",
    focus: "Sound reasoning, readable charts, and clear communication.",
    bring: "A question, a suitable dataset, and a way to explain your findings.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Turn a dataset into a clear story.",
      overview:
        "Data Storytelling is a sample DS event concept about communicating evidence through analysis and visual design. The suggested process is illustrative; confirm the official rules with organizers.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Data story",
          description: "Sample analysis showcase",
        },
        {
          label: "FOCUS",
          value: "Evidence",
          description: "Explain how each conclusion follows from data",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "target",
          label: "ASK A QUESTION",
          title: "Give the analysis a purpose",
          items: [
            "Choose a focused question that a dataset can reasonably address.",
            "Explain the source, collection context, and limits of the data.",
            "Separate observed patterns from guesses about why they occurred.",
          ],
        },
        {
          icon: "document",
          label: "WORK WITH DATA",
          title: "Check quality before drawing conclusions",
          items: [
            "Look for missing values, duplicates, and inconsistent categories.",
            "Use data that is public or that you are authorized to share.",
            "Do not include personal or identifying information in a demo.",
          ],
        },
        {
          icon: "presentation",
          label: "SHARE THE INSIGHT",
          title: "Make the visual easy to read",
          items: [
            "Choose a chart type that matches the comparison or trend.",
            "Label units and axes, and use color with a clear meaning.",
            "State the key takeaway and one important limitation.",
          ],
        },
        {
          icon: "info",
          label: "DEMO DETAILS",
          title: "Confirm the official challenge format",
          items: [
            "Datasets, software, team format, event dates, and awards are to be announced.",
            "No dataset or personal information is collected by this sample page.",
            "Check the final requirements with organizers before participating.",
          ],
        },
      ],
    },
  },
  {
    slug: "interface-design-sprint",
    number: "11",
    category: "DESIGN & EXPERIENCE",
    department: "AIML · DS",
    title: "Interface Design Sprint",
    description:
      "Shape a simple, accessible interface around a real user need and a clear task.",
    icon: "design",
    format: "Sample interface design challenge",
    focus: "User-centered flows, accessible choices, and clear visual hierarchy.",
    bring: "A user scenario and a way to sketch or prototype your solution.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Design a smoother way to get things done.",
      overview:
        "Interface Design Sprint is a sample event concept for designing a clear digital experience. The workflow below is a starting point, not an official brief or judging rubric.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Design sprint",
          description: "Illustrative interface challenge",
        },
        {
          label: "FOCUS",
          value: "Usability",
          description: "Help people complete a task with confidence",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "people",
          label: "KNOW THE USER",
          title: "Design for a specific situation",
          items: [
            "Describe the user, their goal, and the context in which they will use the interface.",
            "Use observations or feedback rather than assumptions alone.",
            "Keep the experience focused on one important task.",
          ],
        },
        {
          icon: "target",
          label: "MAP THE FLOW",
          title: "Make the next step obvious",
          items: [
            "Sketch the steps from entry point to successful completion.",
            "Show clear feedback for loading, success, and error states.",
            "Remove unnecessary choices that distract from the task.",
          ],
        },
        {
          icon: "idea",
          label: "PROTOTYPE & TEST",
          title: "Learn from a quick walkthrough",
          items: [
            "Create a low-fidelity sketch or clickable prototype.",
            "Ask someone to try a task and notice where they hesitate.",
            "Use the feedback to make one visible improvement.",
          ],
        },
        {
          icon: "info",
          label: "DEMO DETAILS",
          title: "The brief and judging criteria are pending",
          items: [
            "Team size, tools, schedule, and submission format have not been confirmed.",
            "Accessibility checks are useful preparation, not official scoring rules.",
            "This page contains sample guidance only; verify event information with organizers.",
          ],
        },
      ],
    },
  },
  {
    slug: "cyber-awareness-challenge",
    number: "12",
    category: "CYBERSECURITY",
    department: "CSE",
    title: "Cyber Awareness Challenge",
    description:
      "Practice spotting common digital risks and choosing safer responses in everyday scenarios.",
    icon: "cyber",
    format: "Sample cybersecurity awareness challenge",
    focus: "Security habits, critical thinking, and responsible digital behavior.",
    bring: "Curiosity and a willingness to explain how you reached an answer.",
    isDemo: true,
    registration: {
      teamFormat: "demo-team",
      fee: "To be announced",
      teamSize: "Format to be confirmed",
    },
    content: {
      overviewTitle: "Build safer habits through practical thinking.",
      overview:
        "Cyber Awareness Challenge is a sample learning event about recognizing everyday security risks. It does not involve real targets, live systems, or offensive exercises; all activities should remain authorized and defensive.",
      metrics: [
        {
          label: "EVENT FORMAT",
          value: "Awareness",
          description: "Sample defensive scenarios",
        },
        {
          label: "FOCUS",
          value: "Safer choices",
          description: "Recognize risks and respond responsibly",
        },
        {
          label: "SCHEDULE",
          value: "TBA",
          description: "Confirm with the organizers",
        },
      ],
      sections: [
        {
          icon: "shield",
          label: "EVERYDAY SECURITY",
          title: "Pause before you trust a message",
          items: [
            "Check unexpected requests through a separate trusted channel.",
            "Use unique passwords and enable multi-factor authentication where available.",
            "Keep devices and applications updated through official sources.",
          ],
        },
        {
          icon: "checklist",
          label: "SCENARIO PRACTICE",
          title: "Choose a safe next step",
          items: [
            "Use fictional examples to discuss suspicious links and requests.",
            "Explain how to report a concern to the appropriate support team.",
            "Do not test accounts, networks, or systems without explicit permission.",
          ],
        },
        {
          icon: "people",
          label: "RESPONSIBLE REPORTING",
          title: "Help others respond with confidence",
          items: [
            "Share clear, factual steps without exposing private information.",
            "Preserve relevant evidence and contact the responsible administrator.",
            "Avoid forwarding suspicious material beyond what is needed to report it.",
          ],
        },
        {
          icon: "info",
          label: "DEMO DETAILS",
          title: "Confirm the official challenge format",
          items: [
            "Round structure, eligibility, team size, dates, and awards are not confirmed.",
            "This sample event is awareness-focused and does not authorize security testing.",
            "Ask organizers for the official rules before participating.",
          ],
        },
      ],
    },
  },
];

export function getEventBySlug(slug: string) {
  return events.find((event) => event.slug === slug);
}
