import { createShapeElement, createTextElement, type StudioElement } from "./document"

export type StudioTemplate = {
  id: string
  name: string
  category: string
  width: number
  height: number
  background: string
  accent: string
  build: () => StudioElement[]
}

const heading = (text: string, fill: string, y: number) =>
  createTextElement({ text, x: 64, y, width: 660, height: 72, fontSize: 42, fontStyle: "bold", fill, fontFamily: "Inter" })

const body = (text: string, y: number, height = 80) =>
  createTextElement({ text, x: 64, y, width: 660, height, fontSize: 18, fontStyle: "normal", fill: "#1f2937", fontFamily: "Source Sans 3" })

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: "newsletter",
    name: "Weekly newsletter",
    category: "Newsletters",
    width: 794,
    height: 1123,
    background: "#f8fafc",
    accent: "#1d4ed8",
    build: () => [
      createShapeElement("rect", { x: 0, y: 0, width: 794, height: 140, fill: "#1d4ed8", strokeWidth: 0, cornerRadius: 0 }),
      heading("This week at school", "#ffffff", 36),
      body("Assembly, clubs and the dates families need this week.", 170),
      createShapeElement("rect", { x: 64, y: 270, width: 300, height: 180, fill: "#dbeafe", strokeWidth: 0, cornerRadius: 12 }),
      createShapeElement("rect", { x: 388, y: 270, width: 340, height: 180, fill: "#ffffff", stroke: "#cbd5e1", strokeWidth: 1, cornerRadius: 12 }),
      body("Add the story on the left and the key dates on the right.", 480, 120),
    ],
  },
  {
    id: "notice",
    name: "School notice",
    category: "School notices",
    width: 794,
    height: 1123,
    background: "#fffbeb",
    accent: "#b45309",
    build: () => [
      heading("School notice", "#9a3412", 72),
      createShapeElement("rect", { x: 64, y: 160, width: 180, height: 8, fill: "#d97706", strokeWidth: 0, cornerRadius: 4 }),
      body("Friday assembly starts at 9:00 in the main hall. Please arrive five minutes early.", 200, 120),
    ],
  },
  {
    id: "announcement",
    name: "Term announcement",
    category: "Educational announcements",
    width: 794,
    height: 1123,
    background: "#f0fdf4",
    accent: "#047857",
    build: () => [
      createShapeElement("rect", { x: 48, y: 48, width: 698, height: 1020, fill: "#ffffff", stroke: "#86efac", strokeWidth: 2, cornerRadius: 16 }),
      heading("Term dates", "#065f46", 100),
      body("Term opens on Monday. Add the holiday dates and the return day below.", 200, 140),
    ],
  },
  {
    id: "flyer",
    name: "Event flyer",
    category: "Flyers and posters",
    width: 794,
    height: 1123,
    background: "#0f172a",
    accent: "#f59e0b",
    build: () => [
      heading("Summer fair", "#f8fafc", 180),
      createTextElement({ text: "Saturday 14 June", x: 64, y: 270, width: 660, height: 48, fontSize: 24, fontStyle: "bold", fill: "#f59e0b", fontFamily: "Inter" }),
      body("Stalls, games and refreshments on the school field. Gates open at 11:00.", 360, 100),
      createShapeElement("rect", { x: 64, y: 500, width: 220, height: 56, fill: "#f59e0b", strokeWidth: 0, cornerRadius: 28 }),
    ],
  },
  {
    id: "certificate",
    name: "Achievement certificate",
    category: "Certificates",
    width: 1123,
    height: 794,
    background: "#fffdf8",
    accent: "#92400e",
    build: () => [
      createShapeElement("rect", { x: 36, y: 36, width: 1051, height: 722, fill: "transparent", stroke: "#d6b48a", strokeWidth: 3, cornerRadius: 0 }),
      createTextElement({ text: "Certificate", x: 120, y: 150, width: 880, height: 80, fontSize: 54, fontStyle: "bold", fill: "#78350f", align: "center", fontFamily: "Playfair Display" }),
      createTextElement({ text: "Awarded to", x: 120, y: 280, width: 880, height: 40, fontSize: 18, fontStyle: "normal", fill: "#57534e", align: "center", fontFamily: "Source Sans 3" }),
      createTextElement({ text: "Learner name", x: 220, y: 340, width: 680, height: 64, fontSize: 36, fontStyle: "bold", fill: "#1c1917", align: "center", fontFamily: "Playfair Display" }),
    ],
  },
  {
    id: "report",
    name: "Progress report",
    category: "Reports",
    width: 794,
    height: 1123,
    background: "#ffffff",
    accent: "#334155",
    build: () => [
      createShapeElement("rect", { x: 0, y: 0, width: 18, height: 1123, fill: "#1e293b", strokeWidth: 0, cornerRadius: 0 }),
      heading("Progress report", "#0f172a", 64),
      body("Subject notes, attendance and the next steps for this learner.", 160, 100),
      createShapeElement("line", { x: 64, y: 280, width: 660, height: 8, stroke: "#cbd5e1", strokeWidth: 2, fill: "#cbd5e1" }),
      body("Add a short comment under each heading.", 310, 80),
    ],
  },
  {
    id: "invitation",
    name: "Parents evening",
    category: "Invitations",
    width: 794,
    height: 1123,
    background: "#fdf2f8",
    accent: "#9d174d",
    build: () => [
      heading("You are invited", "#9d174d", 220),
      body("Parents evening, 4:00 to 7:00. Add the room and how to book a time.", 320, 120),
      createShapeElement("ellipse", { x: 300, y: 80, width: 180, height: 80, fill: "#fbcfe8", strokeWidth: 0 }),
    ],
  },
  {
    id: "blank",
    name: "Blank page",
    category: "Blank pages",
    width: 794,
    height: 1123,
    background: "#ffffff",
    accent: "#e5e7eb",
    build: () => [],
  },
]

export const TEMPLATE_CATEGORIES = [...new Set(STUDIO_TEMPLATES.map((item) => item.category))]
