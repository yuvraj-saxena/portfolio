import type { ContactLink } from "./types";

export const contact = {
  headline: "Have something worth building?",
  copy: "I'm interested in engineering challenges, interesting collaborations and opportunities to build useful things.",
  email: "yuvraj100706@gmail.com",
};

export const contactLinks: ContactLink[] = [
  { id: "email", label: "Email", href: "mailto:yuvraj100706@gmail.com", display: "yuvraj100706@gmail.com" },
  { id: "github", label: "GitHub", href: "https://github.com/yuvraj-saxena", display: "github.com/yuvraj-saxena" },
  { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com/in/yuvraj-saxena-507252317", display: "linkedin.com/in/yuvraj-saxena-507252317" },
];
