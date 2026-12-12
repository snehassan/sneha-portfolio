/**
 * The resume. Replace the PDF in public/resumes/ (and public/Resume.pdf,
 * kept for old links) to update it.
 */
export type Resume = {
  role: string;
  file: string;
  blurb: string;
  updated: string;
  primary?: boolean;
};

export const resumes: Resume[] = [
  {
    role: "Software Engineering",
    file: "/resumes/sneha-hassan-resume.pdf",
    blurb: "Production ML and full-stack work at Ather Energy and Telvue, GenAI research at Carnegie Mellon, and projects from LLM tutors to VR rehab.",
    updated: "DEC 2026",
    primary: true,
  },
];

export const primaryResume = resumes.find((r) => r.primary) ?? resumes[0];
