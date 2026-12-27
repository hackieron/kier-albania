import { projects } from "../data.js";

// The sample app and its seeded screenshots are separate from the NCMH system.
const hris = {
  id: "hris",
  title: "HRIS",
  kind: "Web + Android",
  status: "Version 1.0",
  description: "An HR system with a Laravel API, a React workspace for employees and managers, a public careers site and an Android app. All the people and records shown here are fictional.",
  highlights: [
    "Employees file leave requests, managers approve them and the team calendar shows who’s away.",
    "Applicants browse openings and submit applications from a phone or computer.",
    "Payroll covers loans, payslips and remittances. The demo uses sample rates.",
    "An HR assistant answers common questions, with an optional AI integration.",
  ],
  tech: ["Laravel", "React", "PostgreSQL", "Expo", "TypeScript", "Reverb", "Docker"],
  chapters: [
    { title: "Workspace", shots: [
      ["01-home", "Manager dashboard"], ["02-file-leave", "Filing leave"],
      ["03-approval", "Leave approval"], ["04-payslip", "Employee payslip"],
      ["05-hr-assistant", "HR assistant"], ["06-payroll", "Payroll"],
      ["07-team-calendar", "Team leave calendar"],
    ] },
    { title: "Careers", shots: [["08-careers-job", "Job listing on the applicant site"]] },
    { title: "Mobile web", shots: [
      ["09-careers-apply-360", "Application form on mobile"], ["10-my-leave-360", "My leave on mobile"],
    ] },
  ],
};

export const work = [
  { ...hris, summary: "A human resources system for employees, managers and applicants. From a first application to a monthly payslip." },
  { ...projects.find(p => p.id === "datemate"), summary: "Plan a day out in the Philippines with a partner or a group. Pick real places, compare costs and share a route as plans change." },
  { ...projects.find(p => p.id === "inventory"), summary: "Photograph what you own, pin it on a map and lend it to a friend. Keep a record of every change and when each item is due back." },
].map(project => ({
  ...project,
  shots: project.chapters.flatMap(group => group.shots.map(([name, caption]) => ({
    src: `/src/assets/shots/${project.id}/${name}.${project.id === "hris" ? "png" : "webp"}`,
    alt: `${project.title} · ${group.title} — ${caption}`,
  }))),
}));
